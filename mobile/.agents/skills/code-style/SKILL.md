---
name: code-style
description: AirMouse mobile code style – feature-based folders, kebab-case file names, classes and modules, component files, styling, import rules, where code and tests go, exports, and when to comment. Use when writing code, tests or fixtures in mobile/, or when asked about /code-style.
---

# AirMouse code style (mobile)

## Feature-based structure

```
mobile/src/
  features/<feature>/
    <code>.ts                 # feature code, subfolders allowed
    __tests__/
      <code>.test.ts          # mirrors the feature's folders
      <subfolder>/<code>.test.ts
  shared/                     # code used by many features
```

- Everything for one feature lives in `features/<feature>/`.
- A feature may group its parts in subfolders (`features/<feature>/<part>/`). Code shared by the parts goes in the feature root.
- Components go in `components/`, hooks in `hooks/`, next to the code that uses them.
- No barrel files (`index.ts` that re-exports). Import from the source file via `@/`.
- Don't export in advance. Export a function, type or constant only when another file imports it.
- Don't add code that nothing in the branch uses, even if it is planned for later. Add it in the PR where it is first used.
  Exception: the shared layer of `parallel-implement` (types, stubs) that the parallel parts use.

## Naming

- File and folder names are kebab-case. Only `__tests__` is an exception.
- Names in code keep their usual case: PascalCase for components, types and classes, camelCase for functions, hooks and variables.
- 0-based positions are named `…Index`, 1-based values for display `…Number`.

ESLint enforces the file and folder names.

## Imports

- No import cycles.
- `shared/` never imports from `features/`.
- No feature imports from `features/test-screens/`.
- `gestures/` never imports from `cursor/`.

ESLint enforces these.

## Where code lives

Put a function, hook or component as close as possible to where it is used:

- Used by one file only → keep it inside that file, not exported.
  Exception: a class with its own state may have its own file even with one user.
- Used by several files in one feature → its own file in `features/<feature>/`.
- Used by several features → its own file in the matching `shared/` folder (`components/`, `hooks/`, or a file named after what it does). No `utils/` catch-all.

`types.ts` contains only types. Functions and constants go in their own files.

Move it up a level only when a second user appears. Create `shared/` folders only when something goes in them.

## Classes and modules

- Group what belongs together, like objects in OOP. Its exports are the public API; helpers stay unexported.
- State and the operations on it → a class with methods named after what they do. Other code uses the methods, never the fields.
- Operations on a data type without state → one file of functions around that type, not a class.
- One class or file, one job. A part that does two things becomes two, and the code that used it composes them. No inheritance.
- A function that runs several steps in a row reads as a list of named steps.
- No chained ternaries (`a ? b : c ? d : e`). Use `if` with early returns, each returning its concrete value. Handle special cases first the same way, not with sentinel values like `NaN`. ESLint warns on chained ternaries (`no-nested-ternary`).

## Components

- One component per file, exported, named like the file. Route files in `src/app/` are the exception (see "Routes").
- Small helper components may stay in the same file only when they render markup. They are not exported, use no hooks (no state, no effects) and have no logic.
- A helper that grows past 25 lines, needs state or logic, or is used by another file goes to its own file.
- Non-component logic (I/O, calculations) does not live in a component file. It goes in a hook or its own file.
- No nested `return` inside the returned JSX, such as a block body in a `map` callback. Extract that markup into a helper component.
- Event handlers that do more than forward one call are named functions defined at the top of the component, not inline arrows in JSX.
- Destructure what a hook returns instead of reading fields through a short alias.
- A hook returns only what its users need. When they call one method of an object, return that method, not the object.
- Props carry only what the component reads. Pass the fields it needs, not a whole object it uses a small part of, so it re-renders only when those fields change.

## Routes

- Files in `src/app/` are Expo Router routes. Their names follow Expo Router (`_layout`, `[param]`, `(group)`), not the component name.
- A route only default-exports a screen from `features/`: no logic, no styles. Layouts (`_layout.tsx`) only configure the navigator.

## Styling

- Style that depends on state or a result uses a named variant. The variant is computed outside the component (hook or logic file), the component maps it to a style.
- Map variants to styles with an object keyed by variant whose values reference styles by name, so lint sees them as used.
- No nested ternaries in `style`. A single condition between two styles is fine.

## Tests

- Test files are named `*.test.ts` / `*.test.tsx` (not `.spec`).
- They live only in `<feature>/__tests__/`, never next to the code. ESLint fails on a test file anywhere else.
- Inside `__tests__/` mirror the feature's subfolders.
- Test data goes in `__tests__/` too.

## Comments

- Don't add comments by default. Make the code explain itself through structure and function or variable names.
- Comment only when something is unusual: a non-obvious reason, a workaround, a platform quirk, a unit or sign convention.

## Checks

Run `npm run check` in `mobile/` (lint, format, typecheck, tests).
