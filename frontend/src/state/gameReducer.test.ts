import { describe, it, expect, beforeEach } from 'vitest';
import { gameReducer, initialGameState, type GameState } from '../state/gameReducer';
import type {
    GameCreatedPayload,
    PlayerJoinedPayload,
    MatchStartedPayload,
    NextQuestionPayload
} from '../types';

describe('gameReducer', () => {
    let state: GameState;

    beforeEach(() => {
        state = { ...initialGameState };
    });

    describe('SET_PLAYER_ID', () => {
        it('should set the player ID', () => {
            const result = gameReducer(state, {
                type: 'SET_PLAYER_ID',
                payload: 'player-123'
            });
            expect(result.playerId).toBe('player-123');
        });
    });

    describe('GAME_CREATED', () => {
        it('should initialize game state correctly', () => {
            const payload: GameCreatedPayload = {
                gameId: 'ABC123',
                game: {
                    gameId: 'ABC123',
                    status: 'LOBBY',
                    players: [],
                    currentQuestionIndex: 0,
                    endTime: null,
                    totalQuestions: 5,
                },
            };

            const result = gameReducer(state, { type: 'GAME_CREATED', payload });

            expect(result.gameId).toBe('ABC123');
            expect(result.gameStatus).toBe('LOBBY');
            expect(result.totalQuestions).toBe(5);
            expect(result.isGM).toBe(true);
            expect(result.error).toBeNull();
        });
    });

    describe('PLAYER_JOINED', () => {
        it('should update players list and set status to LOBBY', () => {
            const payload: PlayerJoinedPayload = {
                player: { id: 'p1', name: 'Alice', score: 0, ready: false },
                players: [
                    { id: 'p1', name: 'Alice', score: 0, ready: false },
                    { id: 'p2', name: 'Bob', score: 0, ready: false },
                ],
            };

            const result = gameReducer(state, { type: 'PLAYER_JOINED', payload });

            expect(result.players).toHaveLength(2);
            expect(result.gameStatus).toBe('LOBBY');
            expect(result.players[0].name).toBe('Alice');
            expect(result.players[1].name).toBe('Bob');
        });
    });

    describe('PLAYER_READY_CHANGED', () => {
        it('should update player ready status', () => {
            state.players = [
                { id: 'p1', name: 'Alice', score: 0, ready: false },
                { id: 'p2', name: 'Bob', score: 0, ready: false },
            ];

            const result = gameReducer(state, {
                type: 'PLAYER_READY_CHANGED',
                payload: { playerId: 'p1', ready: true }
            });

            expect(result.players[0].ready).toBe(true);
            expect(result.players[1].ready).toBe(false);
        });
    });

    describe('MATCH_STARTED', () => {
        it('should transition to IN_PROGRESS and load question', () => {
            state.gameStatus = 'LOBBY';

            const payload: MatchStartedPayload = {
                question: {
                    id: 'Q1',
                    text: 'Test question?',
                    options: [
                        { id: 'A', text: 'Option A' },
                        { id: 'B', text: 'Option B' },
                    ],
                    correctAnswerId: 'A',
                    timeLimitMs: 30000,
                },
                questionIndex: 0,
                totalQuestions: 5,
                endTime: Date.now() + 30000,
            };

            const result = gameReducer(state, { type: 'MATCH_STARTED', payload });

            expect(result.gameStatus).toBe('IN_PROGRESS');
            expect(result.currentQuestion?.id).toBe('Q1');
            expect(result.questionIndex).toBe(0);
            expect(result.totalQuestions).toBe(5);
            expect(result.hasVoted).toBe(false);
            expect(result.showingResults).toBe(false);
        });
    });

    describe('NEXT_QUESTION', () => {
        it('should update scores and load next question', () => {
            state.gameStatus = 'IN_PROGRESS';
            state.players = [
                { id: 'p1', name: 'Alice', score: 0, ready: true },
                { id: 'p2', name: 'Bob', score: 0, ready: true },
            ];

            const payload: NextQuestionPayload = {
                question: {
                    id: 'Q2',
                    text: 'Second question?',
                    options: [
                        { id: 'A', text: 'Option A' },
                        { id: 'B', text: 'Option B' },
                    ],
                    correctAnswerId: 'B',
                    timeLimitMs: 30000,
                },
                questionIndex: 1,
                totalQuestions: 5,
                endTime: Date.now() + 30000,
                scores: [
                    { playerId: 'p1', score: 10 },
                    { playerId: 'p2', score: 0 },
                ],
            };

            const result = gameReducer(state, { type: 'NEXT_QUESTION', payload });

            expect(result.currentQuestion?.id).toBe('Q2');
            expect(result.questionIndex).toBe(1);
            expect(result.players[0].score).toBe(10);
            expect(result.players[1].score).toBe(0);
            expect(result.hasVoted).toBe(false);
            expect(result.showingResults).toBe(false);
            expect(result.votedPlayerIds).toEqual([]);
        });
    });

    describe('MATCH_FINISHED', () => {
        it('should set status to FINISHED and store final scores', () => {
            state.gameStatus = 'IN_PROGRESS';

            const result = gameReducer(state, {
                type: 'MATCH_FINISHED',
                payload: {
                    finalScores: [
                        { playerId: 'p1', name: 'Alice', score: 30 },
                        { playerId: 'p2', name: 'Bob', score: 20 },
                    ],
                    winner: { playerId: 'p1', name: 'Alice', score: 30 },
                },
            });

            expect(result.gameStatus).toBe('FINISHED');
            expect(result.finalScores).toHaveLength(2);
            expect(result.winner?.name).toBe('Alice');
            expect(result.currentQuestion).toBeNull();
        });
    });

    describe('State machine resilience', () => {
        it('should not change state for unknown actions', () => {
            const result = gameReducer(state, {
                type: 'UNKNOWN_ACTION' as any,
                payload: undefined
            });
            expect(result).toEqual(state);
        });
    });

    describe('RESET_GAME', () => {
        it('should reset to initial state but keep playerId', () => {
            state.gameId = 'ABC123';
            state.gameStatus = 'FINISHED';
            state.playerId = 'player-123';
            state.players = [{ id: 'p1', name: 'Alice', score: 30, ready: true }];

            const result = gameReducer(state, { type: 'RESET_GAME' });

            expect(result.gameId).toBeNull();
            expect(result.gameStatus).toBe('IDLE');
            expect(result.playerId).toBe('player-123');
            expect(result.players).toEqual([]);
        });
    });
});
