/**
 * GameEngine - Core game flow logic
 * 
 * Handles state transitions, validation, and game flow.
 * Uses ScoringEngine for score calculations.
 */

import type { Game, Vote } from '../types/index.js';
import { ScoringEngine } from './ScoringEngine.js';

export interface StartMatchResult {
    success: boolean;
    error?: string;
    endTime?: number;
}

export interface VoteResult {
    success: boolean;
    error?: string;
}

export interface TransitionResult {
    success: boolean;
    isGameOver: boolean;
    nextQuestionIndex?: number;
    endTime?: number;
    error?: string;
}

export const GameEngine = {
    /**
     * Checks if a match can be started.
     * 
     * Requirements:
     * - Game must be in LOBBY status
     * - At least 2 players
     * - All players must be ready
     */
    canStartMatch(game: Game): { canStart: boolean; reason?: string } {
        if (game.status !== 'LOBBY') {
            return { canStart: false, reason: 'Game is not in LOBBY status' };
        }

        const players = Array.from(game.players.values());

        if (players.length < 2) {
            return { canStart: false, reason: 'At least 2 players are required' };
        }

        const allReady = players.every(p => p.ready);
        if (!allReady) {
            return { canStart: false, reason: 'Not all players are ready' };
        }

        if (game.questions.length === 0) {
            return { canStart: false, reason: 'No questions available' };
        }

        return { canStart: true };
    },

    /**
     * Starts the match by transitioning game state.
     * 
     * - Sets status to IN_PROGRESS
     * - Sets currentQuestionIndex to 0
     * - Calculates endTime based on timeLimitMs
     */
    startMatch(game: Game): StartMatchResult {
        const { canStart, reason } = this.canStartMatch(game);

        if (!canStart) {
            return { success: false, error: reason };
        }

        game.status = 'IN_PROGRESS';
        game.currentQuestionIndex = 0;
        game.votes.clear();

        const currentQuestion = game.questions[0];
        const timeLimit = currentQuestion?.timeLimitMs || game.timeLimitMs;
        game.endTime = Date.now() + timeLimit;

        return {
            success: true,
            endTime: game.endTime,
        };
    },

    /**
     * Records a player's vote for the current question.
     * 
     * Validates:
     * - Game is IN_PROGRESS
     * - Vote is within time limit
     * - Player hasn't already voted
     */
    recordVote(
        game: Game,
        playerId: string,
        answerId: string
    ): VoteResult {
        if (game.status !== 'IN_PROGRESS') {
            return { success: false, error: 'Game is not in progress' };
        }

        if (game.endTime && Date.now() > game.endTime) {
            return { success: false, error: 'Time has expired for this question' };
        }

        // Get or create votes array for current question
        let questionVotes = game.votes.get(game.currentQuestionIndex);
        if (!questionVotes) {
            questionVotes = [];
            game.votes.set(game.currentQuestionIndex, questionVotes);
        }

        // Check if player already voted
        const existingVote = questionVotes.find(v => v.playerId === playerId);
        if (existingVote) {
            return { success: false, error: 'Player has already voted' };
        }

        // Record the vote
        const vote: Vote = {
            playerId,
            answerId,
            timestamp: Date.now(),
        };
        questionVotes.push(vote);

        return { success: true };
    },

    /**
     * Transitions to the next question or ends the game.
     * 
     * - Calculates and applies scores for current question
     * - Increments currentQuestionIndex
     * - Sets new endTime or marks game as FINISHED
     */
    transitionToNextQuestion(game: Game): TransitionResult {
        if (game.status !== 'IN_PROGRESS') {
            return { success: false, isGameOver: false, error: 'Game is not in progress' };
        }

        // Calculate scores for current question
        const scoreResults = ScoringEngine.calculateScores(game);
        const newScores = ScoringEngine.applyScores(game.players, scoreResults.results);

        // Apply scores back to players
        for (const [socketId, player] of game.players) {
            const newScore = newScores.get(player.id);
            if (newScore !== undefined) {
                player.score = newScore;
            }
        }

        // Move to next question
        const nextIndex = game.currentQuestionIndex + 1;

        // Check if game is over
        if (nextIndex >= game.questions.length) {
            game.status = 'FINISHED';
            game.endTime = null;

            return {
                success: true,
                isGameOver: true,
            };
        }

        // Set up next question
        game.currentQuestionIndex = nextIndex;
        const nextQuestion = game.questions[nextIndex];
        const timeLimit = nextQuestion?.timeLimitMs || game.timeLimitMs;
        game.endTime = Date.now() + timeLimit;

        return {
            success: true,
            isGameOver: false,
            nextQuestionIndex: nextIndex,
            endTime: game.endTime,
        };
    },

    /**
     * Gets the current question for the game.
     */
    getCurrentQuestion(game: Game) {
        if (game.status !== 'IN_PROGRESS') {
            return null;
        }
        return game.questions[game.currentQuestionIndex] || null;
    },

    /**
     * Checks if all players have voted for the current question.
     */
    allPlayersVoted(game: Game): boolean {
        const votes = game.votes.get(game.currentQuestionIndex) || [];
        const playerIds = Array.from(game.players.values()).map(p => p.id);

        return playerIds.every(id => votes.some(v => v.playerId === id));
    },
};
