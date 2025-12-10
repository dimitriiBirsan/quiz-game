// Zustand store (primary)
export { useGameStore, useGameState, useGameDispatch, initialGameState } from './gameStore';
export type { GameState, GameAction, GameActions } from './gameStore';

// Legacy reducer (for testing)
export { gameReducer } from './gameReducer';
