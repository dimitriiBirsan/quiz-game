/**
 * SocketHandler - Socket.io event handlers
 * 
 * Integrates GameService, GameEngine, and TimerModule
 * to handle real-time game communication.
 */

import { Server, Socket } from 'socket.io';
import { GameService } from '../services/GameService.js';
import { GameEngine } from '../engine/GameEngine.js';
import { ScoringEngine } from '../engine/ScoringEngine.js';
import { TimerModule } from './TimerModule.js';
import type {
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData,
} from './SocketEvents.js';
import type { Game, PlayerDTO, GameDTO, Question, QuestionDTO } from '../types/index.js';
import { sampleQuestions } from '../data/sampleQuestions.js';

type TypedServer = Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
>;

type TypedSocket = Socket<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
>;

// Helper: Convert Game to GameDTO (safe for client)
function toGameDTO(game: Game): GameDTO {
    return {
        gameId: game.gameId,
        status: game.status,
        players: Array.from(game.players.values()).map(p => ({
            id: p.id,
            name: p.name,
            score: p.score,
            ready: p.ready,
        })),
        currentQuestionIndex: game.currentQuestionIndex,
        endTime: game.endTime,
        totalQuestions: game.questions.length,
    };
}

// Helper: Get room name for a game
function getGameRoom(gameId: string): string {
    return `game:${gameId}`;
}

// Helper: Get GM room name
function getGMRoom(gameId: string): string {
    return `gm:${gameId}`;
}

/**
 * Sets up all socket event handlers
 */
export function setupSocketHandlers(io: TypedServer): void {
    io.on('connection', (socket: TypedSocket) => {
        console.log(`[Socket] Client connected: ${socket.id}`);

        // ─────────────────────────────────────────────
        // CREATE_GAME - GM creates a new game
        // ─────────────────────────────────────────────
        socket.on('CREATE_GAME', () => {
            try {
                // Use backend sample questions instead of client-provided ones
                const game = GameService.createGame(sampleQuestions, socket.id);

                // Store socket data
                socket.data.currentGameId = game.gameId;
                socket.data.isGM = true;

                // Join game and GM rooms
                socket.join(getGameRoom(game.gameId));
                socket.join(getGMRoom(game.gameId));

                socket.emit('GAME_CREATED', {
                    gameId: game.gameId,
                    game: toGameDTO(game),
                });

                console.log(`[Socket] Game created: ${game.gameId} by ${socket.id}`);
            } catch (error) {
                socket.emit('GAME_ERROR', { error: 'Failed to create game' });
            }
        });

        // ─────────────────────────────────────────────
        // JOIN_GAME - Player joins an existing game
        // ─────────────────────────────────────────────
        socket.on('JOIN_GAME', ({ gameId, playerName }) => {
            const game = GameService.getGame(gameId);
            console.log(`[Socket] Player ${playerName} joining game ${gameId}`);
            if (!game) {
                socket.emit('GAME_ERROR', { error: 'Game not found' });
                return;
            }

            if (game.status !== 'LOBBY') {
                socket.emit('GAME_ERROR', { error: 'Game already in progress' });
                return;
            }

            // Add/update player
            const player = GameService.updatePlayer(gameId, socket.id, {
                name: playerName,
                ready: false,
            });

            if (!player) {
                socket.emit('GAME_ERROR', { error: 'Failed to join game' });
                return;
            }

            // Store socket data
            socket.data.playerId = player.id;
            socket.data.currentGameId = gameId;

            // Join the game room
            socket.join(getGameRoom(gameId));

            // Notify all players in the room
            const players = GameService.getPlayers(gameId).map(p => ({
                id: p.id,
                name: p.name,
                score: p.score,
                ready: p.ready,
            }));

            io.to(getGameRoom(gameId)).emit('PLAYER_JOINED', {
                player: {
                    id: player.id,
                    name: player.name,
                    score: player.score,
                    ready: player.ready,
                },
                players,
            });

            console.log(`[Socket] Player ${playerName} joined game ${gameId}`);
        });

        // ─────────────────────────────────────────────
        // PLAYER_READY - Player toggles ready status
        // ─────────────────────────────────────────────
        socket.on('PLAYER_READY', ({ gameId, ready }) => {
            const player = GameService.updatePlayer(gameId, socket.id, { ready });

            if (player) {
                io.to(getGameRoom(gameId)).emit('PLAYER_READY_CHANGED', {
                    playerId: player.id,
                    ready,
                });
            }
        });

        // ─────────────────────────────────────────────
        // GM_JOIN_GAME - GM joins their game room
        // ─────────────────────────────────────────────
        socket.on('GM_JOIN_GAME', ({ gameId }) => {
            const game = GameService.getGame(gameId);

            if (!game) {
                socket.emit('GAME_ERROR', { error: 'Game not found' });
                return;
            }

            // Verify this is the GM
            if (game.gmSocketId !== socket.id) {
                socket.emit('GAME_ERROR', { error: 'Not authorized as GM' });
                return;
            }

            socket.data.currentGameId = gameId;
            socket.data.isGM = true;

            socket.join(getGameRoom(gameId));
            socket.join(getGMRoom(gameId));

            // Send current state
            socket.emit('GAME_STATE', { game: toGameDTO(game) });
        });

        // ─────────────────────────────────────────────
        // START_MATCH - GM starts the match
        // ─────────────────────────────────────────────
        socket.on('START_MATCH', ({ gameId }) => {
            const game = GameService.getGame(gameId);

            if (!game) {
                socket.emit('GAME_ERROR', { error: 'Game not found' });
                return;
            }

            // Verify this is the GM
            if (game.gmSocketId !== socket.id) {
                socket.emit('GAME_ERROR', { error: 'Only the GM can start the match' });
                return;
            }

            const result = GameEngine.startMatch(game);

            if (!result.success) {
                socket.emit('GAME_ERROR', { error: result.error || 'Failed to start match' });
                return;
            }

            const question = game.questions[0];

            // Broadcast match started to all players
            io.to(getGameRoom(gameId)).emit('MATCH_STARTED', {
                question: sanitizeQuestion(question),
                questionIndex: 0,
                totalQuestions: game.questions.length,
                endTime: result.endTime!,
            });

            // Start the question timer
            startQuestionTimer(io, game);

            console.log(`[Socket] Match started for game ${gameId}`);
        });

        // ─────────────────────────────────────────────
        // SUBMIT_VOTE - Player submits their answer
        // ─────────────────────────────────────────────
        socket.on('SUBMIT_VOTE', ({ gameId, answerId }) => {
            const game = GameService.getGame(gameId);

            if (!game) {
                socket.emit('GAME_ERROR', { error: 'Game not found' });
                return;
            }

            const playerId = socket.data.playerId;
            if (!playerId) {
                socket.emit('GAME_ERROR', { error: 'Player not found' });
                return;
            }

            const result = GameEngine.recordVote(game, playerId, answerId);

            if (!result.success) {
                socket.emit('GAME_ERROR', { error: result.error || 'Failed to record vote' });
                return;
            }

            // Notify the player their vote was recorded
            socket.emit('VOTE_RECORDED', { playerId });

            // Send GM update with vote progress
            const votes = game.votes.get(game.currentQuestionIndex) || [];
            io.to(getGMRoom(gameId)).emit('GM_UPDATE', {
                votedPlayerIds: votes.map(v => v.playerId),
                totalPlayers: game.players.size,
            });

            // Check if all players voted - advance early if so
            if (GameEngine.allPlayersVoted(game)) {
                TimerModule.stopTimer(gameId);
                handleQuestionEnd(io, game);
            }
        });

        // ─────────────────────────────────────────────
        // ADVANCE_QUESTION - GM manually advances
        // ─────────────────────────────────────────────
        socket.on('ADVANCE_QUESTION', ({ gameId }) => {
            const game = GameService.getGame(gameId);

            if (!game) {
                socket.emit('GAME_ERROR', { error: 'Game not found' });
                return;
            }

            if (game.gmSocketId !== socket.id) {
                socket.emit('GAME_ERROR', { error: 'Only the GM can advance questions' });
                return;
            }

            TimerModule.stopTimer(gameId);
            handleQuestionEnd(io, game);
        });

        // ─────────────────────────────────────────────
        // GET_GAME_STATE - Request current game state
        // ─────────────────────────────────────────────
        socket.on('GET_GAME_STATE', ({ gameId }) => {
            const game = GameService.getGame(gameId);
            socket.emit('GAME_STATE', { game: game ? toGameDTO(game) : null });
        });

        // ─────────────────────────────────────────────
        // LEAVE_GAME - Player leaves game
        // ─────────────────────────────────────────────
        socket.on('LEAVE_GAME', ({ gameId }) => {
            handlePlayerLeave(io, socket, gameId);
        });

        // ─────────────────────────────────────────────
        // Disconnect handler
        // ─────────────────────────────────────────────
        socket.on('disconnect', () => {
            const gameId = socket.data.currentGameId;
            if (gameId) {
                handlePlayerLeave(io, socket, gameId);
            }
            console.log(`[Socket] Client disconnected: ${socket.id}`);
        });
    });
}

/**
 * Starts the question timer for a game
 */
function startQuestionTimer(io: TypedServer, game: Game): void {
    const timeRemaining = game.endTime ? game.endTime - Date.now() : game.timeLimitMs;

    TimerModule.startTimer(game.gameId, Math.max(timeRemaining, 0), () => {
        handleQuestionEnd(io, game);
    });
}

/**
 * Handles the end of a question (timeout or all voted)
 */
function handleQuestionEnd(io: TypedServer, game: Game): void {
    // Calculate scores
    const scoreResults = ScoringEngine.calculateScores(game);

    // Send timeout event with correct answer and scores
    const scores = scoreResults.results.map(r => {
        const player = Array.from(game.players.values()).find(p => p.id === r.playerId);
        return {
            playerId: r.playerId,
            score: (player?.score || 0) + r.pointsEarned,
            pointsEarned: r.pointsEarned,
        };
    });

    io.to(getGameRoom(game.gameId)).emit('QUESTION_TIMEOUT', {
        correctAnswerId: scoreResults.correctAnswerId,
        scores,
    });

    // Transition to next question
    const transitionResult = GameEngine.transitionToNextQuestion(game);

    if (transitionResult.isGameOver) {
        // Game finished
        const finalScores = Array.from(game.players.values())
            .map(p => ({ playerId: p.id, name: p.name, score: p.score }))
            .sort((a, b) => b.score - a.score);

        io.to(getGameRoom(game.gameId)).emit('MATCH_FINISHED', {
            finalScores,
            winner: finalScores[0],
        });

        // Optional: Clean up game after delay
        setTimeout(() => {
            GameService.deleteGame(game.gameId);
        }, 60000); // Keep for 1 minute for clients to see results

    } else {
        // Send next question
        const nextQuestion = game.questions[game.currentQuestionIndex];
        const updatedScores = Array.from(game.players.values()).map(p => ({
            playerId: p.id,
            score: p.score,
        }));

        io.to(getGameRoom(game.gameId)).emit('NEXT_QUESTION', {
            question: sanitizeQuestion(nextQuestion),
            questionIndex: game.currentQuestionIndex,
            totalQuestions: game.questions.length,
            endTime: transitionResult.endTime!,
            scores: updatedScores,
        });

        // Start timer for next question
        startQuestionTimer(io, game);
    }
}

/**
 * Handles a player leaving or disconnecting
 */
function handlePlayerLeave(io: TypedServer, socket: TypedSocket, gameId: string): void {
    const game = GameService.getGame(gameId);
    if (!game) return;

    const player = game.players.get(socket.id);
    if (!player) return;

    // Remove player from game
    game.players.delete(socket.id);
    socket.leave(getGameRoom(gameId));

    // Notify remaining players
    const players = Array.from(game.players.values()).map(p => ({
        id: p.id,
        name: p.name,
        score: p.score,
        ready: p.ready,
    }));

    io.to(getGameRoom(gameId)).emit('PLAYER_LEFT', {
        playerId: player.id,
        players,
    });

    // If GM disconnected or no players left, clean up game
    if (socket.id === game.gmSocketId || game.players.size === 0) {
        TimerModule.stopTimer(gameId);
        GameService.deleteGame(gameId);
        console.log(`[Socket] Game ${gameId} deleted (GM left or empty)`);
    }
}

/**
 * Sanitizes a question for client (removes correct answer for security)
 */
function sanitizeQuestion(question: Question): QuestionDTO {
    // Remove correctAnswerId to prevent cheating
    const { correctAnswerId, ...safeQuestion } = question;
    return safeQuestion;
}

export { toGameDTO, getGameRoom, getGMRoom };
