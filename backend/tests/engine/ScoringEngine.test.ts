/**
 * ScoringEngine Unit Tests
 * 
 * Tests for the scoring calculations (section 2.3 of tasks.md)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ScoringEngine } from '../../src/engine/ScoringEngine.js';
import type { Game, Question, Player, Vote } from '../../src/types/index.js';

// Helper to create a test game
function createTestGame(overrides: Partial<Game> = {}): Game {
    const defaultPlayers = new Map<string, Player>([
        ['socket-1', { id: 'player-1', socketId: 'socket-1', name: 'Alice', score: 0, ready: true }],
        ['socket-2', { id: 'player-2', socketId: 'socket-2', name: 'Bob', score: 0, ready: true }],
        ['socket-3', { id: 'player-3', socketId: 'socket-3', name: 'Charlie', score: 0, ready: true }],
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
    ];

    return {
        gameId: 'test-game-id',
        status: 'IN_PROGRESS',
        players: defaultPlayers,
        gmSocketId: 'gm-socket',
        currentQuestionIndex: 0,
        questions: defaultQuestions,
        votes: new Map(),
        endTime: Date.now() + 30000,
        timeLimitMs: 30000,
        createdAt: Date.now(),
        ...overrides,
    };
}

describe('ScoringEngine', () => {
    describe('calculateScores', () => {
        it('should return correct results when all players vote correctly', () => {
            const game = createTestGame();

            // All players vote 'b' (correct answer)
            game.votes.set(0, [
                { playerId: 'player-1', answerId: 'b', timestamp: Date.now() },
                { playerId: 'player-2', answerId: 'b', timestamp: Date.now() },
                { playerId: 'player-3', answerId: 'b', timestamp: Date.now() },
            ]);

            const result = ScoringEngine.calculateScores(game);

            expect(result.correctAnswerId).toBe('b');
            expect(result.results).toHaveLength(3);

            // All should be correct with 10 points
            for (const score of result.results) {
                expect(score.wasCorrect).toBe(true);
                expect(score.pointsEarned).toBe(10);
            }
        });

        it('should return correct results with mixed correct/incorrect votes', () => {
            const game = createTestGame();

            // Mixed votes: 1 correct, 2 incorrect
            game.votes.set(0, [
                { playerId: 'player-1', answerId: 'b', timestamp: Date.now() }, // Correct
                { playerId: 'player-2', answerId: 'a', timestamp: Date.now() }, // Wrong
                { playerId: 'player-3', answerId: 'c', timestamp: Date.now() }, // Wrong
            ]);

            const result = ScoringEngine.calculateScores(game);

            expect(result.correctAnswerId).toBe('b');
            expect(result.results).toHaveLength(3);

            const player1Result = result.results.find(r => r.playerId === 'player-1');
            const player2Result = result.results.find(r => r.playerId === 'player-2');
            const player3Result = result.results.find(r => r.playerId === 'player-3');

            expect(player1Result?.wasCorrect).toBe(true);
            expect(player1Result?.pointsEarned).toBe(10);

            expect(player2Result?.wasCorrect).toBe(false);
            expect(player2Result?.pointsEarned).toBe(0);

            expect(player3Result?.wasCorrect).toBe(false);
            expect(player3Result?.pointsEarned).toBe(0);
        });

        it('should handle no votes (empty results)', () => {
            const game = createTestGame();
            // No votes recorded

            const result = ScoringEngine.calculateScores(game);

            expect(result.correctAnswerId).toBe('b');
            expect(result.results).toHaveLength(0);
        });

        it('should handle missing question gracefully', () => {
            const game = createTestGame({
                currentQuestionIndex: 99, // Out of bounds
            });

            const result = ScoringEngine.calculateScores(game);

            expect(result.correctAnswerId).toBe('');
            expect(result.results).toHaveLength(0);
        });
    });

    describe('applyScores', () => {
        it('should apply correct score increments', () => {
            const players = new Map<string, Player>([
                ['socket-1', { id: 'player-1', socketId: 'socket-1', name: 'Alice', score: 20, ready: true }],
                ['socket-2', { id: 'player-2', socketId: 'socket-2', name: 'Bob', score: 10, ready: true }],
            ]);

            const results = [
                { playerId: 'player-1', pointsEarned: 10, wasCorrect: true },
                { playerId: 'player-2', pointsEarned: 0, wasCorrect: false },
            ];

            const newScores = ScoringEngine.applyScores(players, results);

            expect(newScores.get('player-1')).toBe(30); // 20 + 10
            expect(newScores.get('player-2')).toBe(10); // 10 + 0
        });

        it('should not mutate original player objects', () => {
            const players = new Map<string, Player>([
                ['socket-1', { id: 'player-1', socketId: 'socket-1', name: 'Alice', score: 0, ready: true }],
            ]);

            const results = [
                { playerId: 'player-1', pointsEarned: 10, wasCorrect: true },
            ];

            ScoringEngine.applyScores(players, results);

            // Original player should be unchanged
            expect(players.get('socket-1')?.score).toBe(0);
        });

        it('should handle empty results', () => {
            const players = new Map<string, Player>([
                ['socket-1', { id: 'player-1', socketId: 'socket-1', name: 'Alice', score: 50, ready: true }],
            ]);

            const newScores = ScoringEngine.applyScores(players, []);

            expect(newScores.get('player-1')).toBe(50);
        });
    });
});
