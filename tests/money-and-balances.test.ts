import assert from "node:assert/strict";
import test from "node:test";
import { allocateWholeVnd, calculateSettlementBalances, resolveSplitValues } from "../src/lib/balances.js";
import { isCalendarDate } from "../src/lib/calendar-date.js";
import { parseVndAmount } from "../src/lib/money.js";
import { groupToDocument, validateLegacyGroup } from "../src/sync/schema.js";

test("expense amount shorthand expands only values below one thousand", () => {
  assert.equal(parseVndAmount("30"), 30_000);
  assert.equal(parseVndAmount("30000"), 30_000);
  assert.equal(parseVndAmount("30.5"), null);
});

test("a recorded payment offsets historical debt before later expenses", () => {
  const balances = calculateSettlementBalances({
    id: "group",
    name: "Dinner",
    members: [{ id: "a", name: "A" }, { id: "b", name: "B" }],
    expenses: [
      { id: "first", description: "First", amount: 100_000, paidBy: "b", participants: ["a"] },
      { id: "later", description: "Later", amount: 20_000, paidBy: "b", participants: ["a"] },
    ],
    transactions: [{ id: "paid", from: "a", to: "b", amount: 100_000, paidAt: "2026-08-01T00:00:00.000Z", originalBalanceId: "old" }],
  });

  assert.deepEqual(balances.map(({ from, to, amount }) => ({ from, to, amount })), [{ from: "a", to: "b", amount: 20_000 }]);
});

test("settlements preserve exact VND rather than rounding to thousands", () => {
  const balances = calculateSettlementBalances({
    id: "group",
    name: "Small debt",
    members: [{ id: "a", name: "A" }, { id: "b", name: "B" }],
    expenses: [{ id: "expense", description: "Small", amount: 500, paidBy: "b", participants: ["a"] }],
    transactions: [],
  });

  assert.equal(balances[0]?.amount, 500);
});

test("equal splits assign deterministic whole-VND remainders", () => {
  const balances = calculateSettlementBalances({
    id: "group",
    name: "Remainder",
    members: [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C" }, { id: "payer", name: "Payer" }],
    expenses: [{ id: "expense", description: "One hundred", amount: 100, paidBy: "payer", participants: ["a", "b", "c"] }],
    transactions: [],
  });

  assert.deepEqual(balances.map(balance => balance.amount), [34, 33, 33]);
  assert.equal(balances.reduce((sum, balance) => sum + balance.amount, 0), 100);
});

test("share split with 9 people, 900k total, and 3 covering their spouses totals 9 shares (200k and 100k)", () => {
  const members = Array.from({ length: 9 }, (_, index) => ({ id: `p${index + 1}`, name: `P${index + 1}` }));
  // p1..p3 cover their spouses p7..p9 (2 shares each), p4..p6 take 1 share each -> 3*2 + 3*1 = 9 shares.
  const activeParticipantIds = ["p1", "p2", "p3", "p4", "p5", "p6"];

  // Way 1: covered spouses (p7..p9) are unchecked; only the 3 double-share entries were typed.
  const resolvedUnchecked = resolveSplitValues("shares", activeParticipantIds, { p1: "2", p2: "2", p3: "2" }, 900_000);
  assert.equal(resolvedUnchecked.error, undefined);
  assert.deepEqual(resolvedUnchecked.values, {
    p1: 2, p2: 2, p3: 2,
    p4: 1, p5: 1, p6: 1,
  });

  const allocationsUnchecked = allocateWholeVnd({
    id: "dinner-unchecked",
    description: "Dinner",
    amount: 900_000,
    paidBy: "p1",
    participants: activeParticipantIds,
    splitType: "shares",
    splitValues: resolvedUnchecked.values,
  });
  assert.deepEqual(
    allocationsUnchecked.map(item => item.amount),
    [200_000, 200_000, 200_000, 100_000, 100_000, 100_000],
  );
  assert.equal(allocationsUnchecked.reduce((sum, item) => sum + item.amount, 0), 900_000);

  // Way 2: all 9 remain checked, covered spouses (p7..p9) have 0 shares, partners have 2, singles default to 1.
  const allParticipantIds = members.map(member => member.id);
  const resolvedZeroed = resolveSplitValues(
    "shares",
    allParticipantIds,
    { p1: "2", p2: "2", p3: "2", p7: "0", p8: "0", p9: "0" },
    900_000,
  );
  assert.equal(resolvedZeroed.error, undefined);
  assert.deepEqual(resolvedZeroed.values, {
    p1: 2, p2: 2, p3: 2,
    p4: 1, p5: 1, p6: 1,
    p7: 0, p8: 0, p9: 0,
  });
  assert.deepEqual(
    allocateWholeVnd({
      id: "dinner-zeroed",
      description: "Dinner",
      amount: 900_000,
      paidBy: "p1",
      participants: allParticipantIds,
      splitType: "shares",
      splitValues: resolvedZeroed.values,
    }).map(item => item.amount),
    [200_000, 200_000, 200_000, 100_000, 100_000, 100_000, 0, 0, 0],
  );

  // Existing expenses saved with partial splitValues (only the 3 spouse-covering entries) default the remaining active participants to 1 share.
  const balancesWhenPartnerPays = calculateSettlementBalances({
    id: "group",
    name: "Trip",
    members,
    expenses: [{
      id: "dinner",
      description: "Dinner",
      amount: 900_000,
      paidBy: "p1",
      participants: activeParticipantIds,
      splitType: "shares",
      splitValues: { p1: 2, p2: 2, p3: 2 },
    }],
    transactions: [],
  });
  assert.deepEqual(
    balancesWhenPartnerPays.map(({ from, to, amount }) => ({ from, to, amount })),
    [
      { from: "p2", to: "p1", amount: 200_000 },
      { from: "p3", to: "p1", amount: 200_000 },
      { from: "p4", to: "p1", amount: 100_000 },
      { from: "p5", to: "p1", amount: 100_000 },
      { from: "p6", to: "p1", amount: 100_000 },
    ],
  );
  assert.equal(balancesWhenPartnerPays.reduce((sum, balance) => sum + balance.amount, 0), 700_000);

  const balancesWhenSinglePays = calculateSettlementBalances({
    id: "group",
    name: "Trip",
    members,
    expenses: [{
      id: "dinner",
      description: "Dinner",
      amount: 900_000,
      paidBy: "p4",
      participants: allParticipantIds,
      splitType: "shares",
      splitValues: resolvedZeroed.values,
    }],
    transactions: [],
  });
  assert.equal(balancesWhenSinglePays.reduce((sum, balance) => sum + balance.amount, 0), 800_000);
  assert.deepEqual(
    balancesWhenSinglePays.map(({ from, to, amount }) => ({ from, to, amount })),
    [
      { from: "p1", to: "p4", amount: 200_000 },
      { from: "p2", to: "p4", amount: 200_000 },
      { from: "p3", to: "p4", amount: 200_000 },
      { from: "p5", to: "p4", amount: 100_000 },
      { from: "p6", to: "p4", amount: 100_000 },
    ],
  );
});

test("split resolution ignores unselected members, preserves explicit zero shares, and validates invalid inputs", () => {
  const exact = resolveSplitValues("exact", ["a", "b"], { a: "60", b: "40", unselected: "999" }, 100_000);
  assert.equal(exact.error, undefined);
  assert.deepEqual(exact.values, { a: 60_000, b: 40_000 });

  const pct = resolveSplitValues("percentage", ["a", "b"], { a: "60", b: "40", unselected: "50" }, 100_000);
  assert.equal(pct.error, undefined);
  assert.deepEqual(pct.values, { a: 60, b: 40 });

  const withZero = resolveSplitValues("shares", ["a", "b", "c"], { a: "1", b: "1", c: "0" }, 101);
  assert.equal(withZero.error, undefined);
  assert.deepEqual(withZero.values, { a: 1, b: 1, c: 0 });
  assert.deepEqual(
    allocateWholeVnd({
      id: "zero-share",
      description: "Zero share",
      amount: 101,
      paidBy: "a",
      participants: ["a", "b", "c"],
      splitType: "shares",
      splitValues: withZero.values,
    }).map(item => item.amount),
    [51, 50, 0],
  );

  assert.equal(resolveSplitValues("shares", ["a", "b"], { a: "0", b: "0" }).error, "splitTotalError");
  assert.equal(resolveSplitValues("shares", ["a", "b"], { a: "-1", b: "2" }).error, "splitValueError");

  // Legacy expenses saved with splitType "unequal" still allocate identically to "shares".
  assert.deepEqual(
    allocateWholeVnd({
      id: "legacy-unequal",
      description: "Legacy",
      amount: 900_000,
      paidBy: "a",
      participants: ["a", "b", "c"],
      splitType: "unequal",
      splitValues: { a: 2 },
    }).map(item => item.amount),
    [450_000, 225_000, 225_000],
  );
});

test("expense dates are timezone-free calendar dates", () => {
  assert.equal(isCalendarDate("2026-02-29"), false);
  assert.equal(isCalendarDate("2028-02-29"), true);
  assert.equal(isCalendarDate("2026-08-01T12:00:00.000Z"), false);
});

test("legacy timestamps migrate to date-only records and decimal VND is rejected", () => {
  const legacyGroup = {
    id: "group",
    name: "Legacy",
    members: [{ id: "a", name: "A" }, { id: "b", name: "B" }],
    expenses: [{ id: "expense", description: "Lunch", amount: 30_000, paidBy: "a", participants: ["a", "b"], date: "2026-08-01T12:00:00.000Z" }],
    transactions: [],
  };
  validateLegacyGroup(legacyGroup);
  assert.equal(groupToDocument(legacyGroup, "device").expensesById.expense.date, "2026-08-01");

  assert.throws(() => validateLegacyGroup({ ...legacyGroup, expenses: [{ ...legacyGroup.expenses[0], amount: 30_000.5 }] }));
});
