/**
 * Integration Tests for Socket Handlers
 * 
 * Uses socket.io-client to test the real socket handlers.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { io as ioc, Socket as ClientSocket } from 'socket.io-client';
import { setupSocketHandlers } from '../../src/io/SocketHandler.js';
import { GameService } from '../../src/services/GameService.js';
import { TimerModule } from '../../src/io/TimerModule.js';
import type { Question } from '../../src/types/index.js';
import type {
    ClientToServerEvents,
    ServerToClientEvents,
} from '../../src/io/SocketEvents.js';

type TypedClientSocket = ClientSocket<ServerToClientEvents, ClientToServerEvents>;

const PORT = 3099; // Use a different port for testing

// Sample questions for tests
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
        text: 'What color is the sky?',
        options: [
            { id: 'a', text: 'Red' },
            { id: 'b', text: 'Blue' },
            { id: 'c', text: 'Green' },
        ],
        correctAnswerId: 'b',
        timeLimitMs: 30000,
    },
];

describe('Socket Integration Tests', () => {
    let io: Server;
    let httpServer: ReturnType<typeof createServer>;
    let gmSocket: TypedClientSocket;
    let player1Socket: TypedClientSocket;
    let player2Socket: TypedClientSocket;

    beforeAll(async () => {
        httpServer = createServer();
        io = new Server(httpServer, {
            cors: { origin: '*' },
        });

        setupSocketHandlers(io as any);

        await new Promise<void>((resolve) => {
            httpServer.listen(PORT, () => resolve());
        });
    });

    afterAll(async () => {
        io.close();
        httpServer.close();
    });

    beforeEach(() => {
        GameService._clearAll();
        TimerModule._clearAll();
    });

    // Helper to create a connected socket
    function createSocket(): TypedClientSocket {
        return ioc(`http://localhost:${PORT}`, {
            transports: ['websocket'],
        }) as TypedClientSocket;
    }

    // Helper to wait for socket event
    function waitForEvent<T>(socket: TypedClientSocket, event: string): Promise<T> {
        return new Promise((resolve) => {
            socket.once(event as any, (data: T) => resolve(data));
        });
    }

    describe('Lobby Flow', () => {
        it('should allow GM to create a game', async () => {
            gmSocket = createSocket();

            await new Promise<void>((resolve) => gmSocket.on('connect', resolve));

            const gameCreatedPromise = waitForEvent<{ gameId: string }>(gmSocket, 'GAME_CREATED');

            gmSocket.emit('CREATE_GAME', { questions: sampleQuestions });

            const result = await gameCreatedPromise;

            expect(result.gameId).toBeDefined();
            expect(typeof result.gameId).toBe('string');

            gmSocket.disconnect();
        });

        it('should allow players to join a game', async () => {
            // GM creates game
            gmSocket = createSocket();
            await new Promise<void>((resolve) => gmSocket.on('connect', resolve));

            const gameCreatedPromise = waitForEvent<{ gameId: string }>(gmSocket, 'GAME_CREATED');
            gmSocket.emit('CREATE_GAME', { questions: sampleQuestions });
            const { gameId } = await gameCreatedPromise;

            // Player 1 joins
            player1Socket = createSocket();
            await new Promise<void>((resolve) => player1Socket.on('connect', resolve));

            const playerJoinedPromise = waitForEvent<{ player: { name: string }; players: any[] }>(
                player1Socket,
                'PLAYER_JOINED'
            );

            player1Socket.emit('JOIN_GAME', { gameId, playerName: 'Alice' });

            const result = await playerJoinedPromise;

            expect(result.player.name).toBe('Alice');
            expect(result.players).toHaveLength(1);

            gmSocket.disconnect();
            player1Socket.disconnect();
        });

        it('should broadcast when multiple players join', async () => {
            // GM creates game
            gmSocket = createSocket();
            await new Promise<void>((resolve) => gmSocket.on('connect', resolve));

            const gameCreatedPromise = waitForEvent<{ gameId: string }>(gmSocket, 'GAME_CREATED');
            gmSocket.emit('CREATE_GAME', { questions: sampleQuestions });
            const { gameId } = await gameCreatedPromise;

            // Player 1 joins
            player1Socket = createSocket();
            await new Promise<void>((resolve) => player1Socket.on('connect', resolve));

            const p1JoinPromise = waitForEvent<any>(player1Socket, 'PLAYER_JOINED');
            player1Socket.emit('JOIN_GAME', { gameId, playerName: 'Alice' });
            await p1JoinPromise;

            // Player 2 joins - both should receive notification
            player2Socket = createSocket();
            await new Promise<void>((resolve) => player2Socket.on('connect', resolve));

            const p1ReceivesP2Promise = waitForEvent<any>(player1Socket, 'PLAYER_JOINED');
            const p2JoinPromise = waitForEvent<any>(player2Socket, 'PLAYER_JOINED');

            player2Socket.emit('JOIN_GAME', { gameId, playerName: 'Bob' });

            const [p1Received, p2Received] = await Promise.all([p1ReceivesP2Promise, p2JoinPromise]);

            expect(p1Received.players).toHaveLength(2);
            expect(p2Received.players).toHaveLength(2);

            gmSocket.disconnect();
            player1Socket.disconnect();
            player2Socket.disconnect();
        });
    });

    describe('Error Handling', () => {
        it('should return error when joining non-existent game', async () => {
            player1Socket = createSocket();
            await new Promise<void>((resolve) => player1Socket.on('connect', resolve));

            const errorPromise = waitForEvent<{ error: string }>(player1Socket, 'GAME_ERROR');

            player1Socket.emit('JOIN_GAME', { gameId: 'fake-game-id', playerName: 'Alice' });

            const result = await errorPromise;

            expect(result.error).toBe('Game not found');

            player1Socket.disconnect();
        });

        it('should reject START_MATCH from non-GM', async () => {
            // GM creates game
            gmSocket = createSocket();
            await new Promise<void>((resolve) => gmSocket.on('connect', resolve));

            const gameCreatedPromise = waitForEvent<{ gameId: string }>(gmSocket, 'GAME_CREATED');
            gmSocket.emit('CREATE_GAME', { questions: sampleQuestions });
            const { gameId } = await gameCreatedPromise;

            // Player tries to start match
            player1Socket = createSocket();
            await new Promise<void>((resolve) => player1Socket.on('connect', resolve));

            const p1JoinPromise = waitForEvent<any>(player1Socket, 'PLAYER_JOINED');
            player1Socket.emit('JOIN_GAME', { gameId, playerName: 'Alice' });
            await p1JoinPromise;

            const errorPromise = waitForEvent<{ error: string }>(player1Socket, 'GAME_ERROR');

            player1Socket.emit('START_MATCH', { gameId });

            const result = await errorPromise;

            expect(result.error).toBe('Only the GM can start the match');

            gmSocket.disconnect();
            player1Socket.disconnect();
        });
    });
});
