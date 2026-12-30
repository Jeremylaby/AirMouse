export type SwipeDirection = 'up' | 'down' | 'left' | 'right';

export type SwipeEvent = { type: 'swipe'; direction: SwipeDirection };

export type TouchPoint = { id: string; x: number; y: number }; // dp
