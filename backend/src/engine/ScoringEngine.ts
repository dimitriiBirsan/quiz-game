/**
 * ScoringEngine - Pure scoring calculations
 * 
 * A pure function module that calculates scores based on votes.
 * No side effects, easy to test.
 */

import type { Game, Vote, Player } from '../types/index.js';

// Points awarded for a correct answer
const POINTS_CORRECT = 10;

export interface ScoreResult {
    playerId: string;
    pointsEarned: number;
    wasCorrect: boolean;
}

export interface RoundScoreResults {
    results: ScoreResult[];
    correctAnswerId: string;
}

export const ScoringEngine = {
    /**
     * Calculates scores for the current question round.
     * 
     * Pure function: takes game state, returns score updates without mutating.
     * 
     * @param game - The current game state
     * @returns Score results for each player who voted
     */
    calculateScores(game: Game): RoundScoreResults {
        const currentQuestion = game.questions[game.currentQuestionIndex];

        if (!currentQuestion) {
            return { results: [], correctAnswerId: '' };
        }

        const correctAnswerId = currentQuestion.correctAnswerId;
        const votes = game.votes.get(game.currentQuestionIndex) || [];

        const results: ScoreResult[] = votes.map((vote: Vote) => {
            const isCorrect = vote.answerId === correctAnswerId;

            return {
                playerId: vote.playerId,
                pointsEarned: isCorrect ? POINTS_CORRECT : 0,
                wasCorrect: isCorrect,
            };
        });

        return {
            results,
            correctAnswerId,
        };
    },

    /**
     * Applies score results to players, returning updated player scores.
     * 
     * Pure function: returns new score map without mutating original.
     * 
     * @param players - Current player map
     * @param results - Score results from calculateScores
     * @returns Map of playerId to new total score
     */
    applyScores(
        players: Map<string, Player>,
        results: ScoreResult[]
    ): Map<string, number> {
        const newScores = new Map<string, number>();

        // Initialize with current scores
        for (const [socketId, player] of players) {
            newScores.set(player.id, player.score);
        }

        // Apply points earned
        for (const result of results) {
            const currentScore = newScores.get(result.playerId) || 0;
            newScores.set(result.playerId, currentScore + result.pointsEarned);
        }

        return newScores;
    },
};
