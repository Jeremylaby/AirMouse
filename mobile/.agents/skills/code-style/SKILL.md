---
name: code-style
description: AirMouse mobile code style – feature-based folders and where test files go. Use when adding files, tests or fixtures in mobile/, or when asked about /code-style.
---

# AirMouse code style (mobile)

## Feature-based structure

```
mobile/src/
  features/<feature>/
    <code>.ts                 # feature code, subfolders allowed (e.g. recognizers/)
    __tests__/
      <code>.test.ts          # mirrors the feature's folders
      <subfolder>/<code>.test.ts
      recordings/             # test data used only by tests
  shared/                     # code used by many features
```

- Everything for one feature lives in `features/<feature>/`.
- No barrel files (`index.ts` that re-exports). Import from the source file via `@/`.

## Tests

- Test files are named `*.test.ts` / `*.test.tsx` (not `.spec`).
- They live only in `<feature>/__tests__/`, never next to the code. ESLint fails on a test file anywhere else.
- Inside `__tests__/` mirror the feature's subfolders:
  `features/gestures/sequences/matcher.ts` → `features/gestures/__tests__/sequences/matcher.test.ts`.
- Test data (recordings, JSON) goes in `__tests__/` too, e.g. `__tests__/recordings/`.
- App code never imports from `__tests__/`.
- Prefer real device recordings over hand-made synthetic sensor data.

## Checks

Run `npm run check` in `mobile/` (lint, format, typecheck, tests).
