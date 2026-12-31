export type HostOs = 'macos' | 'windows';

export type MouseButton = 'left' | 'right';

// dx, dy: px, x right, y down
export type MouseCommand =
  | { type: 'move'; dx: number; dy: number }
  | { type: 'press' | 'release' | 'click'; button: MouseButton };

export type KeyModifier = 'ctrl' | 'shift' | 'alt' | 'meta';

export type Key =
  | 'tab'
  | 'left'
  | 'right'
  | 'up'
  | 'd'
  | 'f11'
  | 'leftBracket'
  | 'rightBracket'
  | 'c'
  | 'v'
  | '3'
  | 'printScreen';

export type KeyCombo = { modifiers: KeyModifier[]; key: Key };

export interface HostOutput {
  sendMouse(command: MouseCommand): void;
  sendKeys(keys: KeyCombo): void;
}
