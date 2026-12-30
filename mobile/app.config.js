// Extends app.json. CI sets both variables, local builds use the defaults.
const { APP_VERSION, ANDROID_VERSION_CODE } = process.env;

module.exports = ({ config }) => ({
  ...config,
  version: APP_VERSION ?? config.version,
  android: {
    ...config.android,
    versionCode: Number(ANDROID_VERSION_CODE ?? 1),
  },
});
