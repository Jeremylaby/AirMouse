// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintConfigPrettier = require('eslint-config-prettier/flat');
const reactNative = require('eslint-plugin-react-native');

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
