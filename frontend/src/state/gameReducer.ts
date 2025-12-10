import type {
    GameStatus,
    Player,
    QuestionDTO,
    GameCreatedPayload,
    PlayerJoinedPayload,
    PlayerLeftPayload,
    PlayerReadyChangedPayload,
    MatchStartedPayload,
    VoteRecordedPayload,
    GMUpdatePayload,
    QuestionTimeoutPayload,
    NextQuestionPayload,
    MatchFinishedPayload,
    GameStatePayload,
    GameErrorPayload,
    FinalScore,
} from '../types';

// ============ State Interface ============
export interface GameState {
    // Connection
    playerId: string | null;

    // Game info
    gameId: string | null;
    gameStatus: GameStatus;
    isGM: boolean;

    // Players
    players: Player[];

    // Current question
    currentQuestion: QuestionDTO | null;
    questionIndex: number;
    totalQuestions: number;
    endTime: number | null;

    // Voting state
    hasVoted: boolean;
    selectedAnswerId: string | null;

    // Results
    correctAnswerId: string | null;
    showingResults: boolean;

    // GM-specific
    votedPlayerIds: string[];

    // Final
    finalScores: FinalScore[];
    winner: FinalScore | null;

    // Error
    error: string | null;
}

// ============ Initial State ============
export const initialGameState: GameState = {
    playerId: null,
    gameId: null,
    gameStatus: 'IDLE',
    isGM: false,
    players: [],
    currentQuestion: null,
    questionIndex: 0,
    totalQuestions: 0,
    endTime: null,
    hasVoted: false,
    selectedAnswerId: null,
    correctAnswerId: null,
    showingResults: false,
    votedPlayerIds: [],
    finalScores: [],
    winner: null,
    error: null,
};

// ============ Action Types ============
export type GameAction =
    | { type: 'SET_PLAYER_ID'; payload: string }
    | { type: 'SET_IS_GM'; payload: boolean }
    | { type: 'GAME_CREATED'; payload: GameCreatedPayload }
    | { type: 'GAME_ERROR'; payload: GameErrorPayload }
    | { type: 'PLAYER_JOINED'; payload: PlayerJoinedPayload }
    | { type: 'PLAYER_LEFT'; payload: PlayerLeftPayload }
    | { type: 'PLAYER_READY_CHANGED'; payload: PlayerReadyChangedPayload }
    | { type: 'MATCH_STARTED'; payload: MatchStartedPayload }
    | { type: 'VOTE_RECORDED'; payload: VoteRecordedPayload }
    | { type: 'GM_UPDATE'; payload: GMUpdatePayload }
    | { type: 'QUESTION_TIMEOUT'; payload: QuestionTimeoutPayload }
    | { type: 'NEXT_QUESTION'; payload: NextQuestionPayload }
    | { type: 'MATCH_FINISHED'; payload: MatchFinishedPayload }
    | { type: 'GAME_STATE'; payload: GameStatePayload }
    | { type: 'SET_SELECTED_ANSWER'; payload: string }
    | { type: 'RESET_GAME' };

// ============ Reducer ============
export function gameReducer(state: GameState, action: GameAction): GameState {
    switch (action.type) {
        case 'SET_PLAYER_ID':
            return { ...state, playerId: action.payload };

        case 'SET_IS_GM':
            return { ...state, isGM: action.payload };

        case 'GAME_CREATED': {
            const { gameId, game } = action.payload;
            return {
                ...state,
                gameId,
                gameStatus: game.status,
                players: game.players,
                totalQuestions: game.totalQuestions,
                isGM: true,
                error: null,
            };
        }

        case 'GAME_ERROR':
            return { ...state, error: action.payload.error };

        case 'PLAYER_JOINED': {
            const { players } = action.payload;
            return {
                ...state,
                players,
                gameStatus: 'LOBBY',
                error: null,
            };
        }

        case 'PLAYER_LEFT': {
            const { players } = action.payload;
            return { ...state, players };
        }

        case 'PLAYER_READY_CHANGED': {
            const { playerId, ready } = action.payload;
            return {
                ...state,
                players: state.players.map((p) =>
                    p.id === playerId ? { ...p, ready } : p
                ),
            };
        }

        case 'MATCH_STARTED': {
            const { question, questionIndex, totalQuestions, endTime } = action.payload;
            return {
                ...state,
                gameStatus: 'IN_PROGRESS',
                currentQuestion: question,
                questionIndex,
                totalQuestions,
                endTime,
                hasVoted: false,
                selectedAnswerId: null,
                correctAnswerId: null,
                showingResults: false,
                error: null,
            };
        }

        case 'VOTE_RECORDED':
            // Only update if it's the current player's vote being confirmed
            return { ...state, hasVoted: true };

        case 'GM_UPDATE': {
            const { votedPlayerIds } = action.payload;
            return { ...state, votedPlayerIds };
        }

        case 'QUESTION_TIMEOUT': {
            const { correctAnswerId, scores } = action.payload;
            return {
                ...state,
                correctAnswerId,
                showingResults: true,
                players: state.players.map((p) => {
                    const scoreUpdate = scores.find((s) => s.playerId === p.id);
                    return scoreUpdate ? { ...p, score: scoreUpdate.score } : p;
                }),
            };
        }

        case 'NEXT_QUESTION': {
            const { question, questionIndex, totalQuestions, endTime, scores } = action.payload;
            return {
                ...state,
                currentQuestion: question,
                questionIndex,
                totalQuestions,
                endTime,
                hasVoted: false,
                selectedAnswerId: null,
                correctAnswerId: null,
                showingResults: false,
                votedPlayerIds: [],
                players: state.players.map((p) => {
                    const scoreUpdate = scores.find((s) => s.playerId === p.id);
                    return scoreUpdate ? { ...p, score: scoreUpdate.score } : p;
                }),
            };
        }

        case 'MATCH_FINISHED': {
            const { finalScores, winner } = action.payload;
            return {
                ...state,
                gameStatus: 'FINISHED',
                finalScores,
                winner,
                currentQuestion: null,
                endTime: null,
            };
        }

        case 'GAME_STATE': {
            const { game } = action.payload;
            if (!game) return state;
            return {
                ...state,
                gameId: game.gameId,
                gameStatus: game.status,
                players: game.players,
                questionIndex: game.currentQuestionIndex,
                totalQuestions: game.totalQuestions,
                endTime: game.endTime,
            };
        }

        case 'SET_SELECTED_ANSWER':
            return { ...state, selectedAnswerId: action.payload };

        case 'RESET_GAME':
            return { ...initialGameState, playerId: state.playerId };

        default:
            return state;
    }
}
