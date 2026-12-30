import type { HostAction } from '@/features/actions/types';
import type { HostOs, KeyCombo } from '@/shared/host/types';

export const shortcutConfig: Record<HostOs, Record<HostAction, KeyCombo>> = {
  macos: {
    overview: { modifiers: ['ctrl'], key: 'up' },
    showDesktop: { modifiers: [], key: 'f11' },
    nextDesktop: { modifiers: ['ctrl'], key: 'right' },
    previousDesktop: { modifiers: ['ctrl'], key: 'left' },
    switchApp: { modifiers: ['meta'], key: 'tab' },
    back: { modifiers: ['meta'], key: 'leftBracket' },
    forward: { modifiers: ['meta'], key: 'rightBracket' },
    copy: { modifiers: ['meta'], key: 'c' },
    paste: { modifiers: ['meta'], key: 'v' },
    screenshot: { modifiers: ['meta', 'shift'], key: '3' },
    arrowLeft: { modifiers: [], key: 'left' },
    arrowRight: { modifiers: [], key: 'right' },
  },
  windows: {
    overview: { modifiers: ['meta'], key: 'tab' },
    showDesktop: { modifiers: ['meta'], key: 'd' },
    nextDesktop: { modifiers: ['ctrl', 'meta'], key: 'right' },
    previousDesktop: { modifiers: ['ctrl', 'meta'], key: 'left' },
    switchApp: { modifiers: ['alt'], key: 'tab' },
    back: { modifiers: ['alt'], key: 'left' },
    forward: { modifiers: ['alt'], key: 'right' },
    copy: { modifiers: ['ctrl'], key: 'c' },
    paste: { modifiers: ['ctrl'], key: 'v' },
    screenshot: { modifiers: ['meta'], key: 'printScreen' },
    arrowLeft: { modifiers: [], key: 'left' },
    arrowRight: { modifiers: [], key: 'right' },
  },
};
