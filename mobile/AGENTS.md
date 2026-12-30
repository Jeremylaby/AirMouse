# Mobile

Expo / React Native app in TypeScript. Uses a development build, not Expo Go.

Expo changes every SDK. Check the `expo` version in `package.json` and read the matching docs (https://docs.expo.dev/llms.txt). Do not trust memory.

## Structure

Feature based:

- `src/features/<feature>/` – everything for one feature (components, hooks, logic).
- `src/features/<feature>/native/` – Kotlin [inline modules](https://docs.expo.dev/modules/inline-modules-reference.md). Changes need a native rebuild (`npm run android`).
- `src/shared/` – code used by many features (theme, utils, common components).
- `src/app/` – Expo Router routes. Thin: each route only default-exports a screen from `features/`.

No barrel files (`index.ts` that re-exports). Import directly from the source file. ESLint enforces this.

Tests go in `<feature>/__tests__/` only (ESLint enforces it). See the `code-style` skill (`mobile/.agents/skills/code-style`).

Navigation uses Expo Router. Keep the number of screens minimal. Prefer adding to an existing screen over a new one.

## Commands

```bash
npx expo install <package>  # always use instead of npm install
npm start
npm run check               # lint + format check + typecheck
npm run format
```

Run `npm run check` before declaring a task done.

## Rules

- Never edit `ios/` or `android/` by hand. They are generated. Configure native stuff in `app.json` and config plugins.
- Prefer Expo modules over third-party libraries.
- Android test builds go to testers via Firebase App Distribution (CI, `.github/workflows/android-distribution.yml`).
