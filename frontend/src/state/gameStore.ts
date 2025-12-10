import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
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
    playerName: string | null;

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

// ============ Actions Interface ============
export interface GameActions {
    // Setters
    setPlayerId: (playerId: string) => void;
    setPlayerName: (playerName: string) => void;
    setGameId: (gameId: string) => void;
    setIsGM: (isGM: boolean) => void;
    setSelectedAnswer: (answerId: string) => void;

    // Event handlers (from socket events)
    handleGameCreated: (payload: GameCreatedPayload) => void;
    handleGameError: (payload: GameErrorPayload) => void;
    handlePlayerJoined: (payload: PlayerJoinedPayload) => void;
    handlePlayerLeft: (payload: PlayerLeftPayload) => void;
    handlePlayerReadyChanged: (payload: PlayerReadyChangedPayload) => void;
    handleMatchStarted: (payload: MatchStartedPayload) => void;
    handleVoteRecorded: (payload: VoteRecordedPayload) => void;
    handleGMUpdate: (payload: GMUpdatePayload) => void;
    handleQuestionTimeout: (payload: QuestionTimeoutPayload) => void;
    handleNextQuestion: (payload: NextQuestionPayload) => void;
    handleMatchFinished: (payload: MatchFinishedPayload) => void;
    handleGameState: (payload: GameStatePayload) => void;

    // Other
    resetGame: () => void;

    // Compatibility dispatch (for existing code)
    dispatch: (action: GameAction) => void;
}

// ============ Action Types (for compatibility) ============
export type GameAction =
    | { type: 'SET_PLAYER_ID'; payload: string }
    | { type: 'SET_PLAYER_NAME'; payload: string }
    | { type: 'SET_GAME_ID'; payload: string }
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

// ============ Initial State ============
const initialState: GameState = {
    playerId: null,
    playerName: null,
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

// ============ Store ============
export const useGameStore = create<GameState & GameActions>()(
    persist(
        (set, get) => ({
            ...initialState,

            // ─────────────────────────────────────────────
            // Setters
            // ─────────────────────────────────────────────
            setPlayerId: (playerId) => set({ playerId }),
            setPlayerName: (playerName) => set({ playerName }),
            setGameId: (gameId) => set({ gameId }),
            setIsGM: (isGM) => set({ isGM }),
            setSelectedAnswer: (answerId) => set({ selectedAnswerId: answerId }),

            // ─────────────────────────────────────────────
            // Event Handlers
            // ─────────────────────────────────────────────
            handleGameCreated: (payload) => {
                const { gameId, game } = payload;
                set({
                    gameId,
                    gameStatus: game.status,
                    players: game.players,
                    totalQuestions: game.totalQuestions,
                    isGM: true,
                    error: null,
                });
            },

            handleGameError: (payload) => {
                set({ error: payload.error });
            },

            handlePlayerJoined: (payload) => {
                set({
                    players: payload.players,
                    gameStatus: 'LOBBY',
                    error: null,
                });
            },

            handlePlayerLeft: (payload) => {
                set({ players: payload.players });
            },

            handlePlayerReadyChanged: (payload) => {
                const { playerId, ready } = payload;
                set((state) => ({
                    players: state.players.map((p) =>
                        p.id === playerId ? { ...p, ready } : p
                    ),
                }));
            },

            handleMatchStarted: (payload) => {
                const { question, questionIndex, totalQuestions, endTime } = payload;
                set({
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
                });
            },

            handleVoteRecorded: () => {
                set({ hasVoted: true });
            },

            handleGMUpdate: (payload) => {
                set({ votedPlayerIds: payload.votedPlayerIds });
            },

            handleQuestionTimeout: (payload) => {
                const { correctAnswerId, scores } = payload;
                set((state) => ({
                    correctAnswerId,
                    showingResults: true,
                    players: state.players.map((p) => {
                        const scoreUpdate = scores.find((s) => s.playerId === p.id);
                        return scoreUpdate ? { ...p, score: scoreUpdate.score } : p;
                    }),
                }));
            },

            handleNextQuestion: (payload) => {
                const { question, questionIndex, totalQuestions, endTime, scores } = payload;
                set((state) => ({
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
                }));
            },

            handleMatchFinished: (payload) => {
                const { finalScores, winner } = payload;
                set({
                    gameStatus: 'FINISHED',
                    finalScores,
                    winner,
                    currentQuestion: null,
                    endTime: null,
                });
            },

            handleGameState: (payload) => {
                const { game } = payload;
                if (!game) return;
                set({
                    gameId: game.gameId,
                    gameStatus: game.status,
                    players: game.players,
                    questionIndex: game.currentQuestionIndex,
                    totalQuestions: game.totalQuestions,
                    endTime: game.endTime,
                });
            },

            // ─────────────────────────────────────────────
            // Reset
            // ─────────────────────────────────────────────
            resetGame: () => {
                const { playerId, playerName } = get();
                set({ ...initialState, playerId, playerName });
            },

            // ─────────────────────────────────────────────
            // Compatibility Dispatch
            // ─────────────────────────────────────────────
            dispatch: (action) => {
                const actions = get();
                switch (action.type) {
                    case 'SET_PLAYER_ID':
                        actions.setPlayerId(action.payload);
                        break;
                    case 'SET_PLAYER_NAME':
                        actions.setPlayerName(action.payload);
                        break;
                    case 'SET_GAME_ID':
                        actions.setGameId(action.payload);
                        break;
                    case 'SET_IS_GM':
                        actions.setIsGM(action.payload);
                        break;
                    case 'SET_SELECTED_ANSWER':
                        actions.setSelectedAnswer(action.payload);
                        break;
                    case 'GAME_CREATED':
                        actions.handleGameCreated(action.payload);
                        break;
                    case 'GAME_ERROR':
                        actions.handleGameError(action.payload);
                        break;
                    case 'PLAYER_JOINED':
                        actions.handlePlayerJoined(action.payload);
                        break;
                    case 'PLAYER_LEFT':
                        actions.handlePlayerLeft(action.payload);
                        break;
                    case 'PLAYER_READY_CHANGED':
                        actions.handlePlayerReadyChanged(action.payload);
                        break;
                    case 'MATCH_STARTED':
                        actions.handleMatchStarted(action.payload);
                        break;
                    case 'VOTE_RECORDED':
                        actions.handleVoteRecorded(action.payload);
                        break;
                    case 'GM_UPDATE':
                        actions.handleGMUpdate(action.payload);
                        break;
                    case 'QUESTION_TIMEOUT':
                        actions.handleQuestionTimeout(action.payload);
                        break;
                    case 'NEXT_QUESTION':
                        actions.handleNextQuestion(action.payload);
                        break;
                    case 'MATCH_FINISHED':
                        actions.handleMatchFinished(action.payload);
                        break;
                    case 'GAME_STATE':
                        actions.handleGameState(action.payload);
                        break;
                    case 'RESET_GAME':
                        actions.resetGame();
                        break;
                }
            },
        }),
        {
            name: 'quiz-game-state',
            // Only persist reconnection-relevant data
            // Note: isGM is NOT persisted - it's session-specific
            partialize: (state) => ({
                playerId: state.playerId,
                playerName: state.playerName,
                gameId: state.gameId,
            }),
        }
    )
);

// ============ Compatibility Hooks ============
/**
 * Returns the current game state (read-only snapshot).
 * Uses shallow comparison to prevent infinite re-renders.
 */
export function useGameState(): GameState {
    return useGameStore(
        useShallow((state) => ({
            playerId: state.playerId,
            playerName: state.playerName,
            gameId: state.gameId,
            gameStatus: state.gameStatus,
            isGM: state.isGM,
            players: state.players,
            currentQuestion: state.currentQuestion,
            questionIndex: state.questionIndex,
            totalQuestions: state.totalQuestions,
            endTime: state.endTime,
            hasVoted: state.hasVoted,
            selectedAnswerId: state.selectedAnswerId,
            correctAnswerId: state.correctAnswerId,
            showingResults: state.showingResults,
            votedPlayerIds: state.votedPlayerIds,
            finalScores: state.finalScores,
            winner: state.winner,
            error: state.error,
        }))
    );
}

/**
 * Returns the dispatch function for compatibility with existing code.
 */
export function useGameDispatch() {
    return useGameStore((state) => state.dispatch);
}

// Re-export for backward compatibility
export { initialState as initialGameState };
