# AirMouse

Phone as air mouse. Monorepo:

- `mobile/` – Expo / React Native app (TypeScript). See `mobile/AGENTS.md`.
- `desktop/` – macOS app (Go). See `desktop/AGENTS.md`.
- `docs/` – team docs (`Ticket Rules.md`, `Testing on Devices.md`).

## Rules

- Code, comments, commits and docs in English.
- Keep it simple. Short docs, no bloat.
- Most logic lives in mobile (sensors, cursor math, gestures, action mapping). Desktop only executes ready commands (move, click, scroll, system action).
- Phone and desktop talk over UDP on local Wi-Fi.
- Tool versions in `.tool-versions`.
- Commits: use the `commit` skill (`.agents/skills/commit`).
