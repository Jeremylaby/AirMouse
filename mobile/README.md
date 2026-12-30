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

Native rebuild (`npm run android` / `npm run ios`) is only needed after adding a native library, changing Kotlin files in `src/` or changing `app.json`; otherwise `npm start` is enough.

## App version

Firebase builds show `x.y.z (n)`. `x.y.z` is the latest `mobile-v*` tag, `n` is the build number: it grows by one with every build released to Firebase. Do not delete old workflow runs, they are what it counts. Local builds use the version from `app.json`.

Merging a PR that changes the app to `main` creates the next tag, based on the label of the PR:

- `version:minor` – `1.5.1` → `1.6.0`
- `version:patch` – `1.5.1` → `1.5.2`
- `version:none` or no label – no change

New tickets get `version:minor`, change it on the ticket if needed. A PR to `main` from an `AM-<ticket>` branch copies the label from its ticket, also when it changes later. Other PRs need the label added by hand. Set it before merging.

To set the version by hand, push a tag: `git tag mobile-v2.0.0 && git push origin mobile-v2.0.0`.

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
