/**
 * GameService Unit Tests
 * 
 * Tests for the Data & State Management layer (section 1.2 of tasks.md)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { GameService } from '../../src/services/GameService.js';
import type { Question } from '../../src/types/index.js';

// Sample test questions
const sampleQuestions: Question[] = [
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
        text: 'What is the capital of France?',
        options: [
            { id: 'a', text: 'London' },
            { id: 'b', text: 'Berlin' },
            { id: 'c', text: 'Paris' },
        ],
        correctAnswerId: 'c',
        timeLimitMs: 30000,
    },
];

describe('GameService', () => {
    beforeEach(() => {
        // Clear all games before each test
        GameService._clearAll();
    });

    describe('createGame', () => {
        it('should create a new game with the given questions and GM socket ID', () => {
            const gmSocketId = 'gm-socket-123';
            const game = GameService.createGame(sampleQuestions, gmSocketId);

            expect(game).toBeDefined();
            expect(game.gameId).toBeDefined();
            expect(game.status).toBe('LOBBY');
            expect(game.gmSocketId).toBe(gmSocketId);
            expect(game.questions).toEqual(sampleQuestions);
            expect(game.players.size).toBe(0);
            expect(game.currentQuestionIndex).toBe(0);
        });

        it('should generate unique game IDs', () => {
            const game1 = GameService.createGame(sampleQuestions, 'gm-1');
            const game2 = GameService.createGame(sampleQuestions, 'gm-2');

            expect(game1.gameId).not.toBe(game2.gameId);
        });
    });

    describe('getGame', () => {
        it('should retrieve an existing game by ID', () => {
            const game = GameService.createGame(sampleQuestions, 'gm-socket');
            const retrieved = GameService.getGame(game.gameId);

            expect(retrieved).toBe(game);
        });

        it('should return undefined for non-existent game ID', () => {
            const retrieved = GameService.getGame('non-existent-id');

            expect(retrieved).toBeUndefined();
        });
    });

    describe('deleteGame', () => {
        it('should delete an existing game and return true', () => {
            const game = GameService.createGame(sampleQuestions, 'gm-socket');
            const deleted = GameService.deleteGame(game.gameId);

            expect(deleted).toBe(true);
            expect(GameService.getGame(game.gameId)).toBeUndefined();
        });

        it('should return false when deleting non-existent game', () => {
            const deleted = GameService.deleteGame('non-existent-id');

            expect(deleted).toBe(false);
        });
    });

    describe('updatePlayer', () => {
        it('should add a new player to the game', () => {
            const game = GameService.createGame(sampleQuestions, 'gm-socket');
            const player = GameService.updatePlayer(game.gameId, 'player-socket-1', {
                name: 'Alice',
            });

            expect(player).toBeDefined();
            expect(player?.name).toBe('Alice');
            expect(player?.score).toBe(0);
            expect(player?.ready).toBe(false);
        });

        it('should update an existing player\'s score', () => {
            const game = GameService.createGame(sampleQuestions, 'gm-socket');
            GameService.updatePlayer(game.gameId, 'player-socket-1', { name: 'Alice' });

            const updated = GameService.updatePlayer(game.gameId, 'player-socket-1', {
                score: 10,
            });

            expect(updated?.score).toBe(10);
            expect(updated?.name).toBe('Alice'); // Name should be preserved
        });

        it('should update a player\'s ready status', () => {
            const game = GameService.createGame(sampleQuestions, 'gm-socket');
            GameService.updatePlayer(game.gameId, 'player-socket-1', { name: 'Bob' });

            const updated = GameService.updatePlayer(game.gameId, 'player-socket-1', {
                ready: true,
            });

            expect(updated?.ready).toBe(true);
        });

        it('should return undefined for non-existent game', () => {
            const player = GameService.updatePlayer('non-existent', 'socket', {
                name: 'Test',
            });

            expect(player).toBeUndefined();
        });
    });

    describe('updateGameStatus', () => {
        it('should update game status from LOBBY to IN_PROGRESS', () => {
            const game = GameService.createGame(sampleQuestions, 'gm-socket');

            const success = GameService.updateGameStatus(game.gameId, 'IN_PROGRESS');

            expect(success).toBe(true);
            expect(GameService.getGame(game.gameId)?.status).toBe('IN_PROGRESS');
        });

        it('should update game status to FINISHED', () => {
            const game = GameService.createGame(sampleQuestions, 'gm-socket');
            GameService.updateGameStatus(game.gameId, 'IN_PROGRESS');

            const success = GameService.updateGameStatus(game.gameId, 'FINISHED');

            expect(success).toBe(true);
            expect(GameService.getGame(game.gameId)?.status).toBe('FINISHED');
        });

        it('should return false for non-existent game', () => {
            const success = GameService.updateGameStatus('non-existent', 'IN_PROGRESS');

            expect(success).toBe(false);
        });
    });

    describe('getPlayers', () => {
        it('should return all players in a game', () => {
            const game = GameService.createGame(sampleQuestions, 'gm-socket');
            GameService.updatePlayer(game.gameId, 'socket-1', { name: 'Alice' });
            GameService.updatePlayer(game.gameId, 'socket-2', { name: 'Bob' });

            const players = GameService.getPlayers(game.gameId);

            expect(players).toHaveLength(2);
            expect(players.map(p => p.name)).toContain('Alice');
            expect(players.map(p => p.name)).toContain('Bob');
        });

        it('should return empty array for non-existent game', () => {
            const players = GameService.getPlayers('non-existent');

            expect(players).toEqual([]);
        });

        it('should return empty array for game with no players', () => {
            const game = GameService.createGame(sampleQuestions, 'gm-socket');

            const players = GameService.getPlayers(game.gameId);

            expect(players).toEqual([]);
        });
    });
});
