import { useState } from 'react';
import clsx from 'clsx';
import { useSocket, GameClient } from '../../socket';
import { useGameState, useGameDispatch } from '../../state';
import { sampleQuestions } from '../../data/sampleQuestions';
import styles from './LobbyScreen.module.css';

export function LobbyScreen() {
    const { socket, isConnected } = useSocket();
    const state = useGameState();
    const dispatch = useGameDispatch();

    const [joinGameId, setJoinGameId] = useState('');
    const [playerName, setPlayerName] = useState('');

    const isInLobby = state.gameStatus === 'LOBBY';
    const currentPlayer = state.players.find(p => p.id === state.playerId);
    const isReady = currentPlayer?.ready ?? false;
    const allPlayersReady = state.players.length >= 2 && state.players.every(p => p.ready);

    const handleCreateGame = () => {
        if (!socket) return;
        GameClient.createGame(socket, sampleQuestions);
        dispatch({ type: 'SET_IS_GM', payload: true });
    };

    const handleJoinGame = (e: React.FormEvent) => {
        e.preventDefault();
        if (!socket || !joinGameId.trim() || !playerName.trim()) return;
        GameClient.joinGame(socket, joinGameId.trim().toLowerCase(), playerName.trim());
        dispatch({ type: 'SET_IS_GM', payload: false }); // Ensure player is not treated as GM
        dispatch({ type: 'SET_PLAYER_NAME', payload: playerName.trim() });
        dispatch({ type: 'SET_GAME_ID', payload: joinGameId.trim().toLowerCase() });
    };

    const handleToggleReady = () => {
        console.log('Toggling ready state', state.gameId, socket);
        if (!socket || !state.gameId) return;
        GameClient.setReady(socket, state.gameId, !isReady);
    };

    const handleStartMatch = () => {
        if (!socket || !state.gameId) return;
        GameClient.startMatch(socket, state.gameId);
    };

    return (
        <div className={styles.lobby}>
            <header className={styles.header}>
                <h1 className={styles.title}>Quiz Game</h1>
                <p className={styles.subtitle}>Test your knowledge!</p>
                <div className={styles.connectionStatus}>
                    <span
                        className={clsx(
                            styles.connectionDot,
                            isConnected ? styles.connected : styles.disconnected
                        )}
                    />
                    {isConnected ? 'Connected' : 'Connecting...'}
                </div>
            </header>

            <div className={styles.container}>
                {/* Error Display */}
                {state.error && (
                    <div className={styles.error}>{state.error}</div>
                )}

                {/* Not in game yet */}
                {!isInLobby && (
                    <>
                        {/* Create Game Card (GM) */}
                        <div className={styles.card}>
                            <h2 className={styles.cardTitle}>🎮 Host a Game</h2>
                            <button
                                className={clsx(styles.button, styles.buttonPrimary)}
                                onClick={handleCreateGame}
                                disabled={!isConnected}
                            >
                                Create New Game
                            </button>
                        </div>

                        {/* Join Game Card */}
                        <div className={styles.card}>
                            <h2 className={styles.cardTitle}>🚀 Join a Game</h2>
                            <form className={styles.form} onSubmit={handleJoinGame}>
                                <div className={styles.inputGroup}>
                                    <label className={styles.label}>Game Code</label>
                                    <input
                                        className={styles.input}
                                        type="text"
                                        placeholder="Enter game code"
                                        value={joinGameId}
                                        onChange={(e) => setJoinGameId(e.target.value.toLowerCase())}
                                        maxLength={128}
                                    />
                                </div>
                                <div className={styles.inputGroup}>
                                    <label className={styles.label}>Your Name</label>
                                    <input
                                        className={styles.input}
                                        type="text"
                                        placeholder="Enter your name"
                                        value={playerName}
                                        onChange={(e) => setPlayerName(e.target.value)}
                                        maxLength={20}
                                    />
                                </div>
                                <button
                                    className={clsx(styles.button, styles.buttonPrimary)}
                                    type="submit"
                                    disabled={!isConnected || !joinGameId.trim() || !playerName.trim()}
                                >
                                    Join Game
                                </button>
                            </form>
                        </div>
                    </>
                )}

                {/* In Lobby */}
                {isInLobby && (
                    <>
                        {/* Game Code Display */}
                        <div className={styles.gameCode}>
                            <div className={styles.gameCodeLabel}>Game Code</div>
                            <div className={styles.gameCodeValue}>{state.gameId}</div>
                        </div>

                        {/* Players List */}
                        <div className={styles.card}>
                            <h2 className={styles.cardTitle}>
                                👥 Players ({state.players.length})
                            </h2>
                            <div className={styles.playersList}>
                                {state.players.map((player) => (
                                    <div key={player.id} className={styles.playerItem}>
                                        <span className={styles.playerName}>
                                            {player.name}
                                            {player.id === state.playerId && ' (You)'}
                                        </span>
                                        <span
                                            className={clsx(
                                                styles.playerStatus,
                                                player.ready ? styles.playerReady : styles.playerNotReady
                                            )}
                                        >
                                            {player.ready ? '✓ Ready' : 'Waiting'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Actions */}
                        <div className={styles.card}>
                            {!state.isGM && (
                                <button
                                    className={clsx(
                                        styles.button,
                                        isReady ? styles.buttonSecondary : styles.buttonSuccess
                                    )}
                                    onClick={handleToggleReady}
                                >
                                    {isReady ? 'Cancel Ready' : "I'm Ready!"}
                                </button>
                            )}

                            {state.isGM && (
                                <button
                                    className={clsx(styles.button, styles.buttonSuccess)}
                                    onClick={handleStartMatch}
                                    disabled={!allPlayersReady}
                                >
                                    {allPlayersReady
                                        ? '🚀 Start Match'
                                        : `Waiting for players (${state.players.filter(p => p.ready).length}/${state.players.length} ready)`
                                    }
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default LobbyScreen;
