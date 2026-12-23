# Changelog

## 2026-12-23 — Share split fixes and simplified split options

### Fixed

- Fixed "By shares" calculations dropping untouched participants to 0 shares instead of defaulting them to 1 share, both on form submission and when calculating balances for existing expenses with partial `splitValues`.
- Excluded unchecked participants from split validation, totals, and saved `splitValues` across share, percentage, and exact-amount modes.
- Added validation for negative share values and zero-total share splits, while preserving explicit `0` shares for covered participants.
- Prevented clicks on the share input or its unit label from toggling the participant checkbox off, and widened split inputs so unit labels do not overlap numbers.

### Changed

- Pre-filled selected participants with `1` share when switching to "By shares" or adding participants, with live per-person VND previews and split totals in the expense form.
- Removed the duplicate "Unequally" (`weight`) split option from the expense form; existing expenses saved with `splitType: "unequal"` continue to calculate identically and open under "By shares" when edited.

## 2026-12-16 — Voluntary MoMo support and onboarding refinements

### Added

- Optional floating "Buy me a coffee" support through personal MoMo QR codes; donations do not alter access, expenses, balances, settlements, groups, or members.
- Supplied MoMo QR images for light and dark themes, with the donation action hidden if the active image cannot load.
- English and Vietnamese translations for the donation action and dialog.

### Changed

- The donation dialog supports keyboard dismissal, focus restoration, responsive QR sizing, and theme-aware QR presentation.
- Unified the empty Groups, Friends, and Activity views around the first-group onboarding flow and removed redundant empty-state actions and decorative elements.
- Updated empty-state copy and page metadata to use "Split bill and stay chill."
- Reserved scrollbar space to reduce tab-switch layout shifts.

## 2026-07-31 — Nearby device sync

- Replaced manual WebRTC offer and answer exchange with a QR code and six-digit pairing room.
- Added a 60-second expiry for pairing codes and Cloudflare Durable Object signaling rooms.
- Kept group transfer peer-to-peer over WebRTC; the Worker exchanges connection signals only.
- Added clear waiting, connecting, transferring, merging, success, and failure states.
- Pairing dialogs now show completion briefly, then close automatically on both devices.
- Connection and configuration errors remain visible with retry or fallback actions.
