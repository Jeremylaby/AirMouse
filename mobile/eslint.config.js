// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintConfigPrettier = require('eslint-config-prettier/flat');
const checkFile = require('eslint-plugin-check-file');
const reactNative = require('eslint-plugin-react-native');

const kebab = '+([a-z0-9])*(-+([a-z0-9]))';

const noParentImports = {
  group: ['../*'],
  message: 'Use the @/ alias instead of relative parent imports.',
};

module.exports = defineConfig([
  expoConfig,
  eslintConfigPrettier,
  {
    plugins: {
      'react-native': reactNative,
    },
    rules: {
      // React Native
      'react-native/no-unused-styles': 'error',
      'react-native/no-single-element-style-arrays': 'error',
      'react-native/no-inline-styles': 'warn',
      'react-native/no-color-literals': 'warn',

      // React Hooks
      'react-hooks/rules-of-hooks': 'error',

      // General
      'no-console': 'warn',
      'prefer-const': 'error',
      'no-nested-ternary': 'warn',
      'no-var': 'error',

      'no-restricted-imports': [
        'error',
        {
          patterns: [
            noParentImports,
            {
              group: ['**/__tests__/**'],
              message: 'App code must not import from __tests__/.',
            },
          ],
        },
      ],

      'import/no-cycle': 'error',
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/shared',
              from: './src/features',
              message: 'shared/ must not import from features/.',
            },
            {
              target: './src/features/!(test-screens)/**',
              from: './src/features/test-screens',
              message: 'Features must not import from test-screens/.',
            },
            {
              target: './src/features/gestures',
              from: './src/features/cursor',
              message: 'gestures/ must not import from cursor/.',
            },
          ],
        },
      ],

      // No barrel files
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ExportAllDeclaration',
          message: 'No barrel files. Import directly from the source file.',
        },
        {
          selector: 'ExportNamedDeclaration[source]',
          message: 'No barrel files. Import directly from the source file.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'check-file': checkFile },
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        { '**/*.{ts,tsx}': 'KEBAB_CASE' },
        { ignoreMiddleExtensions: true },
      ],
      'check-file/folder-naming-convention': [
        'error',
        { 'src/**/': 'KEBAB_CASE' },
        { ignoreWords: ['__tests__'] },
      ],
    },
  },
  // Expo Router route names: _layout, +not-found, [param], (group)
  {
    files: ['src/app/**/*.{ts,tsx}'],
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        {
          '**/*.{ts,tsx}': `@(_layout|\\+${kebab}|\\[?(...)${kebab}\\]|${kebab})`,
        },
        { ignoreMiddleExtensions: true },
      ],
      'check-file/folder-naming-convention': [
        'error',
        { 'src/**/': `@(\\(${kebab}\\)|\\[${kebab}\\]|${kebab})` },
      ],
    },
  },
  // Tests only in <feature>/__tests__/
  {
    files: ['**/*.{test,spec}.{ts,tsx}'],
    ignores: ['**/__tests__/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Program',
          message: 'Put test files in <feature>/__tests__/.',
        },
      ],
    },
  },
  // Tests may import their own helpers from __tests__/
  {
    files: ['**/__tests__/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noParentImports] }],
    },
  },
  {
    ignores: ['dist/*'],
  },
]);
