# Changelog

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
