import type { Balance, Expense, Group } from "../types/index.js";
import { parseVndAmount } from "./money.js";

export type SplitValidationError =
  | "exactAmountError"
  | "exactTotalError"
  | "percentageTotalError"
  | "splitValueError"
  | "splitTotalError";

export function isWeightedSplitType(splitType?: Expense["splitType"]): boolean {
  return splitType === "shares" || splitType === "unequal";
}

export function resolveSplitValues(
  splitType: Expense["splitType"],
  participantIds: string[],
  rawValues: Record<string, string>,
  expectedAmount: number | null = null,
): { values?: Record<string, number>; error?: SplitValidationError } {
  const mode = splitType || "equal";
  if (mode === "equal") return {};

  if (mode === "exact") {
    const values: Record<string, number> = {};
    let total = 0;
    for (const memberId of participantIds) {
      const parsed = parseVndAmount(rawValues[memberId]);
      if (parsed === null) return { error: "exactAmountError" };
      values[memberId] = parsed;
      total += parsed;
    }
    if (participantIds.length > 0 && expectedAmount !== null && total !== expectedAmount) {
      return { values, error: "exactTotalError" };
    }
    return { values };
  }

  if (mode === "percentage") {
    const values: Record<string, number> = {};
    let total = 0;
    for (const memberId of participantIds) {
      const raw = (rawValues[memberId] ?? "").trim();
      const parsed = raw === "" ? 0 : Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0) return { error: "splitValueError" };
      values[memberId] = parsed;
      total += parsed;
    }
    if (participantIds.length > 0 && Math.abs(total - 100) > 0.1) {
      return { values, error: "percentageTotalError" };
    }
    return { values };
  }

  const values: Record<string, number> = {};
  let totalWeight = 0;
  for (const memberId of participantIds) {
    const raw = (rawValues[memberId] ?? "").trim();
    const parsed = raw === "" ? 1 : Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) return { error: "splitValueError" };
    values[memberId] = parsed;
    totalWeight += parsed;
  }
  if (participantIds.length > 0 && totalWeight <= 0) {
    return { values, error: "splitTotalError" };
  }
  return { values };
}

export function allocateWholeVnd(expense: Expense): Array<{ memberId: string; amount: number }> {
  const participants = expense.participants;
  if (!participants.length) return [];
  const values = expense.splitValues || {};
  const splitType = expense.splitType || "equal";

  if (splitType === "exact") {
    return participants.map(memberId => {
      const value = values[memberId];
      return { memberId, amount: typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.round(value) : 0 };
    });
  }

  const defaultWeight = isWeightedSplitType(splitType) ? 1 : 0;
  const weights = splitType === "equal"
    ? participants.map(() => 1)
    : participants.map(memberId => {
        const value = values[memberId];
        if (value === undefined) return defaultWeight;
        return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
      });
  const totalWeight = weights.reduce((total, weight) => total + weight, 0);
  if (totalWeight <= 0) return participants.map(memberId => ({ memberId, amount: 0 }));

  const allocations = weights.map((weight, index) => {
    const numerator = expense.amount * weight;
    const amount = Math.floor(numerator / totalWeight);
    return {
      memberId: participants[index],
      weight,
      amount,
      remainder: numerator - amount * totalWeight,
      index,
    };
  });
  let remaining = expense.amount - allocations.reduce((total, allocation) => total + allocation.amount, 0);
  allocations.sort((left, right) => right.remainder - left.remainder || left.index - right.index);
  for (const allocation of allocations) {
    if (remaining <= 0) break;
    if (allocation.weight <= 0) continue;
    allocation.amount += 1;
    remaining -= 1;
  }
  return allocations.sort((left, right) => left.index - right.index).map(({ memberId, amount }) => ({ memberId, amount }));
}

/** Returns minimal, whole-VND settlement suggestions after every payment. */
export function calculateSettlementBalances(group: Group): Balance[] {
  const netByMember = new Map(group.members.map(member => [member.id, 0]));

  for (const expense of group.expenses) {
    if (!netByMember.has(expense.paidBy)) continue;
    netByMember.set(expense.paidBy, (netByMember.get(expense.paidBy) || 0) + expense.amount);
    for (const { memberId, amount } of allocateWholeVnd(expense)) {
      if (netByMember.has(memberId)) netByMember.set(memberId, (netByMember.get(memberId) || 0) - amount);
    }
  }

  for (const transaction of group.transactions) {
    if (!netByMember.has(transaction.from) || !netByMember.has(transaction.to)) continue;
    netByMember.set(transaction.from, (netByMember.get(transaction.from) || 0) + transaction.amount);
    netByMember.set(transaction.to, (netByMember.get(transaction.to) || 0) - transaction.amount);
  }

  const debtors = group.members.map(member => ({ id: member.id, amount: netByMember.get(member.id) || 0 })).filter(member => member.amount < 0);
  const creditors = group.members.map(member => ({ id: member.id, amount: netByMember.get(member.id) || 0 })).filter(member => member.amount > 0);
  const balances: Balance[] = [];

  for (const debtor of debtors) {
    let remainingDebt = -debtor.amount;
    for (const creditor of creditors) {
      if (creditor.amount <= 0 || remainingDebt <= 0) continue;
      const amount = Math.min(remainingDebt, creditor.amount);
      balances.push({ id: `settlement-${debtor.id}-${creditor.id}`, from: debtor.id, to: creditor.id, amount });
      remainingDebt -= amount;
      creditor.amount -= amount;
    }
  }

  return balances;
}
