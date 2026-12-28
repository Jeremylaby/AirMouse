import { StyleSheet } from 'react-native';

export const colors = {
  background: '#FFFFFF',
  surface: '#F2F2F7',
  text: '#111111',
  textMuted: '#6B6B70',
  accent: '#0A84FF',
  onAccent: '#FFFFFF',
  success: '#1F9D55',
  warning: '#B26A00',
  danger: '#D93025',
  disabled: '#C7C7CC',
  black: '#000000',
  white: '#FFFFFF',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 4,
  md: 8,
  lg: 16,
  full: 9999,
} as const;

export const fontSize = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
} as const;

export const fontWeight = {
  semibold: '600',
  bold: '700',
} as const;

export const typography = StyleSheet.create({
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text,
  },
  text: { fontSize: fontSize.md, color: colors.text },
  hint: { fontSize: fontSize.sm, color: colors.textMuted },
  mono: {
    fontSize: fontSize.sm,
    fontVariant: ['tabular-nums'],
    color: colors.text,
  },
});

export const theme = {
  colors,
  spacing,
  radius,
  fontSize,
  fontWeight,
  typography,
} as const;

export type Theme = typeof theme;
