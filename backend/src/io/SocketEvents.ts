/**
 * Socket Event Types
 * 
 * Defines all client-to-server and server-to-client events.
 */

import type { GameDTO, PlayerDTO, Question } from '../types/index.js';

// ============ Client to Server Events ============
export interface ClientToServerEvents {
    // Game Management
    CREATE_GAME: (data: { questions: Question[] }) => void;
    JOIN_GAME: (data: { gameId: string; playerName: string }) => void;
    LEAVE_GAME: (data: { gameId: string }) => void;

    // Player Actions
    PLAYER_READY: (data: { gameId: string; ready: boolean }) => void;
    SUBMIT_VOTE: (data: { gameId: string; answerId: string }) => void;

    // GM Actions
    GM_JOIN_GAME: (data: { gameId: string }) => void;
    START_MATCH: (data: { gameId: string }) => void;
    ADVANCE_QUESTION: (data: { gameId: string }) => void;

    // Utility
    GET_GAME_STATE: (data: { gameId: string }) => void;
}

// ============ Server to Client Events ============
export interface ServerToClientEvents {
    // Game Events
    GAME_CREATED: (data: { gameId: string; game: GameDTO }) => void;
    GAME_ERROR: (data: { error: string }) => void;

    // Player Events
    PLAYER_JOINED: (data: { player: PlayerDTO; players: PlayerDTO[] }) => void;
    PLAYER_LEFT: (data: { playerId: string; players: PlayerDTO[] }) => void;
    PLAYER_READY_CHANGED: (data: { playerId: string; ready: boolean }) => void;

    // Match Events
    MATCH_STARTED: (data: {
        question: Question;
        questionIndex: number;
        totalQuestions: number;
        endTime: number;
    }) => void;

    VOTE_RECORDED: (data: { playerId: string }) => void;

    // GM Updates
    GM_UPDATE: (data: {
        votedPlayerIds: string[];
        totalPlayers: number;
    }) => void;

    // Question Flow
    QUESTION_TIMEOUT: (data: {
        correctAnswerId: string;
        scores: Array<{ playerId: string; score: number; pointsEarned: number }>;
    }) => void;

    NEXT_QUESTION: (data: {
        question: Question;
        questionIndex: number;
        totalQuestions: number;
        endTime: number;
        scores: Array<{ playerId: string; score: number }>;
    }) => void;

    MATCH_FINISHED: (data: {
        finalScores: Array<{ playerId: string; name: string; score: number }>;
        winner: { playerId: string; name: string; score: number };
    }) => void;

    // State Sync
    GAME_STATE: (data: { game: GameDTO | null }) => void;
}

// ============ Inter-Server Events ============
export interface InterServerEvents {
    // Reserved for multi-server setups
}

// ============ Socket Data ============
export interface SocketData {
    playerId?: string;
    currentGameId?: string;
    isGM?: boolean;
}
