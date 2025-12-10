import type { Socket } from 'socket.io-client';
import type { Question } from '../types';
import type { GameAction } from '../state/gameReducer';

/**
 * GameClient - Socket event emitters and listeners
 * 
 * This module handles all socket.io communication with the backend.
 */

// ============ Emitter Functions ============

/**
 * Create a new game (GM action)
 */
export function createGame(socket: Socket, questions: Question[]): void {
    socket.emit('CREATE_GAME', { questions });
}

/**
 * Join an existing game
 */
export function joinGame(socket: Socket, gameId: string, playerName: string): void {
    socket.emit('JOIN_GAME', { gameId, playerName });
}

/**
 * Leave the current game
 */
export function leaveGame(socket: Socket, gameId: string): void {
    socket.emit('LEAVE_GAME', { gameId });
}

/**
 * Toggle ready status
 */
export function setReady(socket: Socket, gameId: string, ready: boolean): void {
    socket.emit('PLAYER_READY', { gameId, ready });
}

/**
 * Submit vote for current question
 */
export function submitVote(socket: Socket, gameId: string, answerId: string): void {
    socket.emit('SUBMIT_VOTE', { gameId, answerId });
}

/**
 * GM joins their game room for updates
 */
export function gmJoinGame(socket: Socket, gameId: string): void {
    socket.emit('GM_JOIN_GAME', { gameId });
}

/**
 * Start the match (GM action)
 */
export function startMatch(socket: Socket, gameId: string): void {
    socket.emit('START_MATCH', { gameId });
}

/**
 * Advance to next question (GM action)
 */
export function advanceQuestion(socket: Socket, gameId: string): void {
    socket.emit('ADVANCE_QUESTION', { gameId });
}

/**
 * Request current game state
 */
export function getGameState(socket: Socket, gameId: string): void {
    socket.emit('GET_GAME_STATE', { gameId });
}

// ============ Listener Registration ============

/**
 * Register all server event listeners that dispatch to the game reducer
 */
export function setupEventListeners(
    socket: Socket,
    dispatch: (action: GameAction) => void
): () => void {
    const eventMap: Array<[string, GameAction['type']]> = [
        ['GAME_CREATED', 'GAME_CREATED'],
        ['GAME_ERROR', 'GAME_ERROR'],
        ['PLAYER_JOINED', 'PLAYER_JOINED'],
        ['PLAYER_LEFT', 'PLAYER_LEFT'],
        ['PLAYER_READY_CHANGED', 'PLAYER_READY_CHANGED'],
        ['MATCH_STARTED', 'MATCH_STARTED'],
        ['VOTE_RECORDED', 'VOTE_RECORDED'],
        ['GM_UPDATE', 'GM_UPDATE'],
        ['QUESTION_TIMEOUT', 'QUESTION_TIMEOUT'],
        ['NEXT_QUESTION', 'NEXT_QUESTION'],
        ['MATCH_FINISHED', 'MATCH_FINISHED'],
        ['GAME_STATE', 'GAME_STATE'],
    ];

    // Register all event handlers
    eventMap.forEach(([event, actionType]) => {
        socket.on(event, (payload: unknown) => {
            console.log(`📩 Received ${event}:`, payload);
            // Type assertion needed: socket payloads arrive as unknown, 
            // but we trust the backend sends correctly typed data
            dispatch({ type: actionType, payload } as GameAction);
        });
    });

    // Return cleanup function
    return () => {
        eventMap.forEach(([event]) => {
            socket.off(event);
        });
    };
}

// ============ Export all functions as an object for easier mocking ============
export const GameClient = {
    createGame,
    joinGame,
    leaveGame,
    setReady,
    submitVote,
    gmJoinGame,
    startMatch,
    advanceQuestion,
    getGameState,
    setupEventListeners,
};

export default GameClient;
