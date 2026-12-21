---
name: code-style
description: AirMouse mobile code style – feature-based folders, where test files go, and when to comment. Use when writing code, tests or fixtures in mobile/, or when asked about /code-style.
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
- Don't export in advance. Export a function, type or constant only when another file imports it.
- Don't add code that nothing in the branch uses, even if it is planned for later. Add it in the PR where it is first used.
  Exception: the shared layer of `parallel-implement` (types, stubs) that the parallel parts use.

## Tests

- Test files are named `*.test.ts` / `*.test.tsx` (not `.spec`).
- They live only in `<feature>/__tests__/`, never next to the code. ESLint fails on a test file anywhere else.
- Inside `__tests__/` mirror the feature's subfolders:
  `features/gestures/sequences/matcher.ts` → `features/gestures/__tests__/sequences/matcher.test.ts`.
- Test data (recordings, JSON) goes in `__tests__/` too, e.g. `__tests__/recordings/`.

## Comments

- Don't add comments by default. Make the code explain itself through structure and function or variable names.
- Comment only when something is unusual: a non-obvious reason, a workaround, a platform quirk, a unit or sign convention.

## Checks

Run `npm run check` in `mobile/` (lint, format, typecheck, tests).
