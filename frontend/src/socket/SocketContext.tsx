import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useGameStore } from '../state';
import { setupEventListeners } from './GameClient';

// ============ Types ============
interface SocketContextValue {
    socket: Socket | null;
    isConnected: boolean;
    playerId: string | null;
}

// ============ Context ============
const SocketContext = createContext<SocketContextValue>({
    socket: null,
    isConnected: false,
    playerId: null,
});

// ============ Provider Props ============
interface SocketProviderProps {
    children: ReactNode;
    serverUrl?: string;
}

// ============ Provider Component ============
export function SocketProvider({ children, serverUrl = 'http://localhost:3001' }: SocketProviderProps) {
    const [isConnected, setIsConnected] = useState(false);
    const [playerId, setPlayerId] = useState<string | null>(null);
    const socketRef = useRef<Socket | null>(null);
    const dispatch = useGameStore((state) => state.dispatch);

    useEffect(() => {
        // Create socket connection
        const socket = io(serverUrl, {
            autoConnect: true,
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });

        socketRef.current = socket;

        // Connection handlers
        socket.on('connect', () => {
            console.log('🔌 Socket connected:', socket.id);
            setIsConnected(true);
            const id = socket.id ?? null;
            setPlayerId(id);
            if (id) {
                dispatch({ type: 'SET_PLAYER_ID', payload: id });
            }
        });

        socket.on('disconnect', (reason) => {
            console.log('🔌 Socket disconnected:', reason);
            setIsConnected(false);
        });

        socket.on('connect_error', (error) => {
            console.error('🔌 Socket connection error:', error.message);
        });

        // Register game event listeners
        const cleanupListeners = setupEventListeners(socket, dispatch);

        // Cleanup on unmount
        return () => {
            cleanupListeners();
            socket.disconnect();
            socketRef.current = null;
        };
    }, [serverUrl, dispatch]);

    const value: SocketContextValue = {
        socket: socketRef.current,
        isConnected,
        playerId,
    };

    return (
        <SocketContext.Provider value={value}>
            {children}
        </SocketContext.Provider>
    );
}

// ============ Hook ============
export function useSocket(): SocketContextValue {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error('useSocket must be used within a SocketProvider');
    }
    return context;
}

export { SocketContext };
