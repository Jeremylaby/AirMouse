---
name: code-style
description: AirMouse mobile code style – feature-based folders, kebab-case file names, component files, import rules, where code and tests go, exports, and when to comment. Use when writing code, tests or fixtures in mobile/, or when asked about /code-style.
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

## Naming

- File and folder names are kebab-case: `test-panel.tsx`, `use-gesture-test.ts`, `pose-tracker.ts`. Only `__tests__` is an exception.
- Names in code keep their usual case: `TestPanel`, `useGestureTest`, `PoseTracker`.

ESLint enforces this.

## Imports

- No import cycles.
- `shared/` never imports from `features/`.

ESLint enforces both.

## Where code lives

Put a function, hook or component as close as possible to where it is used:

- Used by one file only → keep it inside that file, not exported.
- Used by several files in one feature → its own file in `features/<feature>/`.
- Used by several features → its own file in the matching `shared/` folder:
  `shared/components/`, `shared/hooks/`, or a file named after what it does. No `utils/` catch-all.

`types.ts` contains only types. Functions and constants go in their own files.

Move it up a level only when a second user appears. Create `shared/` folders only when something goes in them.

## Components

- One component per file, exported, named like the file (`test-panel.tsx` → `TestPanel`).
- Small helper components may stay in the same file when they only render markup, e.g. a label row whose styling repeats with different text. They are not exported, use no hooks (no state, no effects) and have no logic.
- A helper that grows (over 25 lines), needs state or logic, or is used by another file goes to its own file.
- Non-component logic (I/O, calculations) does not live in a component file: put it in a hook or its own file.

ESLint cannot check this (`react/no-multi-comp` either forbids all helpers or none), so keep to it in code and review.

## Tests

- Test files are named `*.test.ts` / `*.test.tsx` (not `.spec`).
- They live only in `<feature>/__tests__/`, never next to the code. ESLint fails on a test file anywhere else.
- Inside `__tests__/` mirror the feature's subfolders:
  `features/gestures/sequences/definitions.ts` → `features/gestures/__tests__/sequences/definitions.test.ts`.
- Test data (recordings, JSON) goes in `__tests__/` too, e.g. `__tests__/recordings/`.

## Comments

- Don't add comments by default. Make the code explain itself through structure and function or variable names.
- Comment only when something is unusual: a non-obvious reason, a workaround, a platform quirk, a unit or sign convention.

## Checks

Run `npm run check` in `mobile/` (lint, format, typecheck, tests).
