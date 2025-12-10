/**
 * GameEngine Unit Tests
 * 
 * Tests for the game flow logic (section 2.3 of tasks.md)
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GameEngine } from '../../src/engine/GameEngine.js';
import type { Game, Question, Player } from '../../src/types/index.js';

// Helper to create a test game
function createTestGame(overrides: Partial<Game> = {}): Game {
    const defaultPlayers = new Map<string, Player>([
        ['socket-1', { id: 'player-1', socketId: 'socket-1', name: 'Alice', score: 0, ready: true }],
        ['socket-2', { id: 'player-2', socketId: 'socket-2', name: 'Bob', score: 0, ready: true }],
    ]);

    const defaultQuestions: Question[] = [
        {
            id: 'q1',
            text: 'What is 2 + 2?',
            options: [
                { id: 'a', text: '3' },
                { id: 'b', text: '4' },
                { id: 'c', text: '5' },
            ],
            correctAnswerId: 'b',
            timeLimitMs: 30000,
        },
        {
            id: 'q2',
            text: 'What is 3 + 3?',
            options: [
                { id: 'a', text: '5' },
                { id: 'b', text: '6' },
                { id: 'c', text: '7' },
            ],
            correctAnswerId: 'b',
            timeLimitMs: 30000,
        },
    ];

    return {
        gameId: 'test-game-id',
        status: 'LOBBY',
        players: defaultPlayers,
        gmSocketId: 'gm-socket',
        currentQuestionIndex: 0,
        questions: defaultQuestions,
        votes: new Map(),
        endTime: null,
        timeLimitMs: 30000,
        createdAt: Date.now(),
        ...overrides,
    };
}

describe('GameEngine', () => {
    describe('canStartMatch', () => {
        it('should return true when all conditions are met', () => {
            const game = createTestGame();

            const result = GameEngine.canStartMatch(game);

            expect(result.canStart).toBe(true);
            expect(result.reason).toBeUndefined();
        });

        it('should return false when game is not in LOBBY status', () => {
            const game = createTestGame({ status: 'IN_PROGRESS' });

            const result = GameEngine.canStartMatch(game);

            expect(result.canStart).toBe(false);
            expect(result.reason).toBe('Game is not in LOBBY status');
        });

        it('should return false when there are less than 2 players', () => {
            const game = createTestGame({
                players: new Map([
                    ['socket-1', { id: 'player-1', socketId: 'socket-1', name: 'Alice', score: 0, ready: true }],
                ]),
            });

            const result = GameEngine.canStartMatch(game);

            expect(result.canStart).toBe(false);
            expect(result.reason).toBe('At least 2 players are required');
        });

        it('should return false when not all players are ready', () => {
            const game = createTestGame({
                players: new Map([
                    ['socket-1', { id: 'player-1', socketId: 'socket-1', name: 'Alice', score: 0, ready: true }],
                    ['socket-2', { id: 'player-2', socketId: 'socket-2', name: 'Bob', score: 0, ready: false }],
                ]),
            });

            const result = GameEngine.canStartMatch(game);

            expect(result.canStart).toBe(false);
            expect(result.reason).toBe('Not all players are ready');
        });

        it('should return false when there are no questions', () => {
            const game = createTestGame({ questions: [] });

            const result = GameEngine.canStartMatch(game);

            expect(result.canStart).toBe(false);
            expect(result.reason).toBe('No questions available');
        });
    });

    describe('startMatch', () => {
        it('should set status to IN_PROGRESS and calculate endTime', () => {
            const game = createTestGame();
            const beforeTime = Date.now();

            const result = GameEngine.startMatch(game);

            expect(result.success).toBe(true);
            expect(game.status).toBe('IN_PROGRESS');
            expect(game.currentQuestionIndex).toBe(0);
            expect(result.endTime).toBeDefined();
            expect(result.endTime).toBeGreaterThanOrEqual(beforeTime + 30000);
        });

        it('should clear any existing votes', () => {
            const game = createTestGame();
            game.votes.set(0, [{ playerId: 'old', answerId: 'a', timestamp: 0 }]);

            GameEngine.startMatch(game);

            expect(game.votes.size).toBe(0);
        });

        it('should fail if canStartMatch returns false', () => {
            const game = createTestGame({ status: 'IN_PROGRESS' });

            const result = GameEngine.startMatch(game);

            expect(result.success).toBe(false);
            expect(result.error).toBe('Game is not in LOBBY status');
        });
    });

    describe('recordVote', () => {
        it('should record a vote successfully', () => {
            const game = createTestGame({ status: 'IN_PROGRESS', endTime: Date.now() + 30000 });

            const result = GameEngine.recordVote(game, 'player-1', 'b');

            expect(result.success).toBe(true);
            expect(game.votes.get(0)).toHaveLength(1);
            expect(game.votes.get(0)?.[0].playerId).toBe('player-1');
            expect(game.votes.get(0)?.[0].answerId).toBe('b');
        });

        it('should fail if game is not IN_PROGRESS', () => {
            const game = createTestGame({ status: 'LOBBY' });

            const result = GameEngine.recordVote(game, 'player-1', 'b');

            expect(result.success).toBe(false);
            expect(result.error).toBe('Game is not in progress');
        });

        it('should fail if time has expired', () => {
            const game = createTestGame({
                status: 'IN_PROGRESS',
                endTime: Date.now() - 1000, // 1 second ago
            });

            const result = GameEngine.recordVote(game, 'player-1', 'b');

            expect(result.success).toBe(false);
            expect(result.error).toBe('Time has expired for this question');
        });

        it('should fail if player has already voted', () => {
            const game = createTestGame({ status: 'IN_PROGRESS', endTime: Date.now() + 30000 });

            // First vote
            GameEngine.recordVote(game, 'player-1', 'a');

            // Second vote attempt
            const result = GameEngine.recordVote(game, 'player-1', 'b');

            expect(result.success).toBe(false);
            expect(result.error).toBe('Player has already voted');
        });

        it('should allow multiple different players to vote', () => {
            const game = createTestGame({ status: 'IN_PROGRESS', endTime: Date.now() + 30000 });

            GameEngine.recordVote(game, 'player-1', 'a');
            GameEngine.recordVote(game, 'player-2', 'b');

            expect(game.votes.get(0)).toHaveLength(2);
        });
    });

    describe('transitionToNextQuestion', () => {
        it('should transition to next question and update scores', () => {
            const game = createTestGame({
                status: 'IN_PROGRESS',
                endTime: Date.now() + 30000,
            });

            // Record correct votes
            game.votes.set(0, [
                { playerId: 'player-1', answerId: 'b', timestamp: Date.now() },
                { playerId: 'player-2', answerId: 'a', timestamp: Date.now() }, // Wrong
            ]);

            const result = GameEngine.transitionToNextQuestion(game);

            expect(result.success).toBe(true);
            expect(result.isGameOver).toBe(false);
            expect(result.nextQuestionIndex).toBe(1);
            expect(game.currentQuestionIndex).toBe(1);
            expect(result.endTime).toBeDefined();

            // Check scores were updated
            const player1 = game.players.get('socket-1');
            const player2 = game.players.get('socket-2');
            expect(player1?.score).toBe(10);  // Correct answer
            expect(player2?.score).toBe(0);   // Wrong answer
        });

        it('should set game to FINISHED on last question', () => {
            const game = createTestGame({
                status: 'IN_PROGRESS',
                currentQuestionIndex: 1, // Last question
            });

            game.votes.set(1, [
                { playerId: 'player-1', answerId: 'b', timestamp: Date.now() },
            ]);

            const result = GameEngine.transitionToNextQuestion(game);

            expect(result.success).toBe(true);
            expect(result.isGameOver).toBe(true);
            expect(game.status).toBe('FINISHED');
            expect(game.endTime).toBeNull();
        });

        it('should fail if game is not IN_PROGRESS', () => {
            const game = createTestGame({ status: 'LOBBY' });

            const result = GameEngine.transitionToNextQuestion(game);

            expect(result.success).toBe(false);
            expect(result.error).toBe('Game is not in progress');
        });
    });

    describe('getCurrentQuestion', () => {
        it('should return current question when game is IN_PROGRESS', () => {
            const game = createTestGame({ status: 'IN_PROGRESS' });

            const question = GameEngine.getCurrentQuestion(game);

            expect(question).toBeDefined();
            expect(question?.id).toBe('q1');
        });

        it('should return null when game is not IN_PROGRESS', () => {
            const game = createTestGame({ status: 'LOBBY' });

            const question = GameEngine.getCurrentQuestion(game);

            expect(question).toBeNull();
        });
    });

    describe('allPlayersVoted', () => {
        it('should return true when all players have voted', () => {
            const game = createTestGame({ status: 'IN_PROGRESS' });
            game.votes.set(0, [
                { playerId: 'player-1', answerId: 'a', timestamp: Date.now() },
                { playerId: 'player-2', answerId: 'b', timestamp: Date.now() },
            ]);

            const result = GameEngine.allPlayersVoted(game);

            expect(result).toBe(true);
        });

        it('should return false when not all players have voted', () => {
            const game = createTestGame({ status: 'IN_PROGRESS' });
            game.votes.set(0, [
                { playerId: 'player-1', answerId: 'a', timestamp: Date.now() },
                // player-2 hasn't voted
            ]);

            const result = GameEngine.allPlayersVoted(game);

            expect(result).toBe(false);
        });

        it('should return false when no votes recorded', () => {
            const game = createTestGame({ status: 'IN_PROGRESS' });

            const result = GameEngine.allPlayersVoted(game);

            expect(result).toBe(false);
        });
    });
});
