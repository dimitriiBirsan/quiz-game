import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
    createGame,
    joinGame,
    setReady,
    submitVote,
    startMatch,
    setupEventListeners,
} from '../socket/GameClient';
import type { Question } from '../types';

// Mock socket
vi.mock('socket.io-client');

describe('GameClient', () => {
    let mockSocket: any;

    beforeEach(() => {
        mockSocket = {
            emit: vi.fn(),
            on: vi.fn(),
            off: vi.fn(),
        };
        vi.clearAllMocks();
    });

    describe('createGame', () => {
        it('should emit CREATE_GAME event with questions', () => {
            const questions: Question[] = [
                {
                    id: 'Q1',
                    text: 'Test question?',
                    options: [
                        { id: 'A', text: 'Option A' },
                        { id: 'B', text: 'Option B' },
                    ],
                    correctAnswerId: 'A',
                    timeLimitMs: 30000,
                },
            ];

            createGame(mockSocket, questions);

            expect(mockSocket.emit).toHaveBeenCalledWith('CREATE_GAME', { questions });
            expect(mockSocket.emit).toHaveBeenCalledTimes(1);
        });
    });

    describe('joinGame', () => {
        it('should emit JOIN_GAME event with gameId and playerName', () => {
            joinGame(mockSocket, 'ABC123', 'Alice');

            expect(mockSocket.emit).toHaveBeenCalledWith('JOIN_GAME', {
                gameId: 'ABC123',
                playerName: 'Alice',
            });
        });
    });

    describe('setReady', () => {
        it('should emit PLAYER_READY event with gameId and ready status', () => {
            setReady(mockSocket, 'ABC123', true);

            expect(mockSocket.emit).toHaveBeenCalledWith('PLAYER_READY', {
                gameId: 'ABC123',
                ready: true,
            });
        });
    });

    describe('submitVote', () => {
        it('should emit SUBMIT_VOTE event with gameId and answerId', () => {
            submitVote(mockSocket, 'ABC123', 'B');

            expect(mockSocket.emit).toHaveBeenCalledWith('SUBMIT_VOTE', {
                gameId: 'ABC123',
                answerId: 'B',
            });
        });
    });

    describe('startMatch', () => {
        it('should emit START_MATCH event with gameId', () => {
            startMatch(mockSocket, 'ABC123');

            expect(mockSocket.emit).toHaveBeenCalledWith('START_MATCH', {
                gameId: 'ABC123',
            });
        });
    });

    describe('setupEventListeners', () => {
        it('should register listeners for all server events', () => {
            const dispatch = vi.fn();

            setupEventListeners(mockSocket, dispatch);

            // Should register handlers for all events
            const expectedEvents = [
                'GAME_CREATED',
                'GAME_ERROR',
                'PLAYER_JOINED',
                'PLAYER_LEFT',
                'PLAYER_READY_CHANGED',
                'MATCH_STARTED',
                'VOTE_RECORDED',
                'GM_UPDATE',
                'QUESTION_TIMEOUT',
                'NEXT_QUESTION',
                'MATCH_FINISHED',
                'GAME_STATE',
            ];

            expect(mockSocket.on).toHaveBeenCalledTimes(expectedEvents.length);

            expectedEvents.forEach((event) => {
                expect(mockSocket.on).toHaveBeenCalledWith(event, expect.any(Function));
            });
        });

        it('should dispatch action when event is received', () => {
            const dispatch = vi.fn();

            setupEventListeners(mockSocket, dispatch);

            // Get the handler for MATCH_STARTED
            const matchStartedCall = mockSocket.on.mock.calls.find(
                (call: any) => call[0] === 'MATCH_STARTED'
            );
            const handler = matchStartedCall[1];

            // Simulate receiving the event
            const payload = { question: {}, questionIndex: 0 };
            handler(payload);

            expect(dispatch).toHaveBeenCalledWith({
                type: 'MATCH_STARTED',
                payload,
            });
        });

        it('should return cleanup function that removes listeners', () => {
            const dispatch = vi.fn();

            const cleanup = setupEventListeners(mockSocket, dispatch);
            cleanup();

            expect(mockSocket.off).toHaveBeenCalledTimes(12);
        });
    });
});
