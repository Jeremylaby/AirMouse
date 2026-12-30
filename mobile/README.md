# AirMouse – mobile

## Setting up for the first time

Requires Node.js `24.13.1` and Java `17` (pinned in [`.tool-versions`](../.tool-versions); with asdf just run `asdf install`), plus Android Studio (Android) and Xcode with CocoaPods (iOS).

```sh
cd mobile
npm install
```

## Running

```sh
npm run android   # build & run debug app on Android emulator/device
npm run ios       # build & run debug app on iOS simulator
npm start         # start Metro only (app already installed)
```

Native rebuild (`npm run android` / `npm run ios`) is only needed after adding a native library or changing `app.json`; otherwise `npm start` is enough.

## App version

CI sets the version of Firebase builds, do not change it by hand. In `1.x.y (n)`:

- `x` – merged `version:minor` PRs,
- `y` – `version:patch` PRs merged since the last minor one,
- `n` – number of the workflow run.

The label of the PR decides: `version:minor`, `version:patch`, or `version:none` / no label for no bump. New tickets get `version:minor`, change it on the ticket if needed. A PR from an `AM-<ticket>` branch copies the label from its ticket, also when it changes later. Other PRs need the label added by hand. Set it before merging.

Only PRs to `main` that change `mobile/` count. Builds from other branches show the version of `main`. Local builds use the version from `app.json`.

## Linting and formatting

The project uses [ESLint](https://eslint.org) (`eslint.config.js`, based on `eslint-config-expo`) and [Prettier](https://prettier.io) (`.prettierrc`).

```sh
npm run check         # lint + format check + typecheck (run before committing)
npm run fix           # auto-fix lint issues and format all files

npm run lint          # lint only
npm run lint:fix      # lint and auto-fix
npm run format        # format all files
npm run format:check  # check formatting without writing
npm run typecheck     # TypeScript type check
```

Import from `src/` using the `@/` alias (e.g. `import App from '@/App'`). Relative parent imports (`../`) are blocked by ESLint.

## Custom npm registry

If your global `~/.npmrc` points to a company registry, you can use [direnv](https://direnv.net) to switch to the public npm registry only inside your study directory:

```sh
brew install direnv
echo 'eval "$(direnv hook zsh)"' >> ~/.zshrc
echo 'export NPM_CONFIG_REGISTRY=https://registry.npmjs.org/' > ~/path/to/Studies/.envrc
direnv allow ~/path/to/Studies
```

To check it: `npm config get registry` should print `https://registry.npmjs.org/`.

## Testing on mobile devices

See [Testing on Devices](../docs/Testing%20on%20Devices.md) for step-by-step instructions for Android and iOS.
