/**
 * Quiz Game Backend Server
 * 
 * Main entry point for the backend application.
 */

import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { setupSocketHandlers } from './io/SocketHandler.js';
import type {
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData,
} from './io/SocketEvents.js';

const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const app = express();
const httpServer = createServer(app);

// Create typed Socket.io server
const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
>(httpServer, {
    cors: {
        origin: FRONTEND_URL,
        methods: ['GET', 'POST'],
    },
});

// Middleware
app.use(express.json());

// Health check endpoint
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
});

// Setup all socket event handlers
setupSocketHandlers(io);

// Start server
httpServer.listen(PORT, () => {
    console.log(`🚀 Quiz Game Backend running on port ${PORT}`);
    console.log(`   Frontend URL: ${FRONTEND_URL}`);
});

export { app, io, httpServer };
