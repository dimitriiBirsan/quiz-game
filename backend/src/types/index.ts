/**
 * Quiz Game - Shared TypeScript Types
 */

// ============ Game Status ============
export type GameStatus = 'LOBBY' | 'IN_PROGRESS' | 'FINISHED';

// ============ Player Types ============
export interface Player {
    id: string;
    socketId: string;
    name: string;
    score: number;
    ready: boolean;
}

// ============ Question Types ============
export interface QuestionOption {
    id: string;
    text: string;
}

export interface Question {
    id: string;
    text: string;
    options: QuestionOption[];
    correctAnswerId: string;
    timeLimitMs: number;
}

/**
 * Question DTO for client-facing payloads
 * Omits correctAnswerId to prevent cheating
 */
export interface QuestionDTO {
    id: string;
    text: string;
    options: QuestionOption[];
    timeLimitMs: number;
}

// ============ Vote Types ============
export interface Vote {
    playerId: string;
    answerId: string;
    timestamp: number;
}

// ============ Game State ============
export interface Game {
    gameId: string;
    status: GameStatus;
    players: Map<string, Player>;
    gmSocketId: string; // Game Master socket ID
    currentQuestionIndex: number;
    questions: Question[];
    votes: Map<number, Vote[]>; // questionIndex -> votes
    endTime: number | null; // Current question end timestamp
    timeLimitMs: number;
    createdAt: number;
}

// ============ DTO Types (for serialization) ============
export interface PlayerDTO {
    id: string;
    name: string;
    score: number;
    ready: boolean;
}

export interface GameDTO {
    gameId: string;
    status: GameStatus;
    players: PlayerDTO[];
    currentQuestionIndex: number;
    endTime: number | null;
    totalQuestions: number;
}
