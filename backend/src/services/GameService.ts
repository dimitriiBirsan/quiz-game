/**
 * GameService - Data & State Management
 * 
 * Handles all data storage and retrieval for games.
 * Uses an in-memory Map for MVP.
 */

import { v4 as uuidv4 } from 'uuid';
import type { Game, GameStatus, Player, Question } from '../types/index.js';

// In-memory game storage
const games = new Map<string, Game>();

export const GameService = {
    /**
     * Creates a new game instance
     */
    createGame(questions: Question[], gmSocketId: string): Game {
        const gameId = uuidv4();

        const game: Game = {
            gameId,
            status: 'LOBBY',
            players: new Map(),
            gmSocketId,
            currentQuestionIndex: 0,
            questions,
            votes: new Map(),
            endTime: null,
            timeLimitMs: 30000, // Default 30 seconds per question
            createdAt: Date.now(),
        };

        games.set(gameId, game);
        return game;
    },

    /**
     * Retrieves a game by ID
     */
    getGame(gameId: string): Game | undefined {
        return games.get(gameId);
    },

    /**
     * Deletes a game from storage
     */
    deleteGame(gameId: string): boolean {
        return games.delete(gameId);
    },

    /**
     * Adds or updates a player in a game
     */
    updatePlayer(
        gameId: string,
        socketId: string,
        updates: Partial<Omit<Player, 'id' | 'socketId'>>
    ): Player | undefined {
        const game = games.get(gameId);
        if (!game) return undefined;

        let player = game.players.get(socketId);

        if (!player) {
            // Create new player
            player = {
                id: uuidv4(),
                socketId,
                name: updates.name || 'Anonymous',
                score: 0,
                ready: false,
            };
        }

        // Apply updates
        player = { ...player, ...updates };
        game.players.set(socketId, player);

        return player;
    },

    /**
     * Updates the game status
     */
    updateGameStatus(gameId: string, newStatus: GameStatus): boolean {
        const game = games.get(gameId);
        if (!game) return false;

        game.status = newStatus;
        return true;
    },

    /**
     * Returns all players in a game
     */
    getPlayers(gameId: string): Player[] {
        const game = games.get(gameId);
        if (!game) return [];

        return Array.from(game.players.values());
    },

    /**
     * Clears all games (useful for testing)
     */
    _clearAll(): void {
        games.clear();
    },

    /**
     * Gets the count of active games (useful for monitoring)
     */
    _getGameCount(): number {
        return games.size;
    },
};
