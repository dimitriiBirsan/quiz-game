/**
 * Quiz Game - Shared TypeScript Types
 * Mirrors backend types for frontend use
 */

// ============ Game Status ============
export type GameStatus = 'IDLE' | 'LOBBY' | 'IN_PROGRESS' | 'FINISHED';

// ============ Player Types ============
export interface Player {
    id: string;
    name: string;
    score: number;
    ready: boolean;
}

// ============ Question Types ============
export interface QuestionOption {
    id: string;
    text: string;
}

/**
 * Question DTO received from backend
 * Note: correctAnswerId is intentionally omitted for security
 */
export interface QuestionDTO {
    id: string;
    text: string;
    options: QuestionOption[];
    timeLimitMs: number;
}

/**
 * Full Question type (only used for tests/mocks)
 * @deprecated Use QuestionDTO for runtime types
 */
export interface Question {
    id: string;
    text: string;
    options: QuestionOption[];
    correctAnswerId: string;
    timeLimitMs: number;
}

// ============ Game DTO ============
export interface GameDTO {
    gameId: string;
    status: GameStatus;
    players: Player[];
    currentQuestionIndex: number;
    endTime: number | null;
    totalQuestions: number;
}

// ============ Score Update ============
export interface ScoreUpdate {
    playerId: string;
    score: number;
    pointsEarned?: number;
}

// ============ Final Score ============
export interface FinalScore {
    playerId: string;
    name: string;
    score: number;
}

// ============ Socket Event Payloads ============
export interface GameCreatedPayload {
    gameId: string;
    game: GameDTO;
}

export interface PlayerJoinedPayload {
    player: Player;
    players: Player[];
}

export interface PlayerLeftPayload {
    playerId: string;
    players: Player[];
}

export interface PlayerReadyChangedPayload {
    playerId: string;
    ready: boolean;
}

export interface MatchStartedPayload {
    question: QuestionDTO;
    questionIndex: number;
    totalQuestions: number;
    endTime: number;
}

export interface VoteRecordedPayload {
    playerId: string;
}

export interface GMUpdatePayload {
    votedPlayerIds: string[];
    totalPlayers: number;
}

export interface QuestionTimeoutPayload {
    correctAnswerId: string;
    scores: ScoreUpdate[];
}

export interface NextQuestionPayload {
    question: QuestionDTO;
    questionIndex: number;
    totalQuestions: number;
    endTime: number;
    scores: Array<{ playerId: string; score: number }>;
}

export interface MatchFinishedPayload {
    finalScores: FinalScore[];
    winner: FinalScore;
}

export interface GameStatePayload {
    game: GameDTO | null;
}

export interface GameErrorPayload {
    error: string;
}
