import { useState, useEffect } from 'react';
import clsx from 'clsx';
import { useSocket, GameClient } from '../../socket';
import { useGameState } from '../../state';
import styles from './GameMasterView.module.css';

export function GameMasterView() {
    const { socket } = useSocket();
    const state = useGameState();

    const [timeRemaining, setTimeRemaining] = useState<number>(0);

    // Timer effect
    useEffect(() => {
        if (!state.endTime) {
            setTimeRemaining(0);
            return;
        }

        const updateTimer = () => {
            const remaining = Math.max(0, state.endTime! - Date.now());
            setTimeRemaining(remaining);
        };

        updateTimer();
        const interval = setInterval(updateTimer, 100);

        return () => clearInterval(interval);
    }, [state.endTime]);

    const isInLobby = state.gameStatus === 'LOBBY';
    const isInProgress = state.gameStatus === 'IN_PROGRESS';

    const readyPlayers = state.players.filter(p => p.ready);
    const canStartMatch = state.players.length >= 2 && readyPlayers.length === state.players.length;

    const votedCount = state.votedPlayerIds.length;
    const totalPlayers = state.players.length;
    const votePercent = totalPlayers > 0 ? (votedCount / totalPlayers) * 100 : 0;

    const handleStartMatch = () => {
        if (!socket || !state.gameId) return;
        GameClient.startMatch(socket, state.gameId);
    };

    const handleAdvanceQuestion = () => {
        if (!socket || !state.gameId) return;
        GameClient.advanceQuestion(socket, state.gameId);
    };

    const formatTime = (ms: number): string => {
        const seconds = Math.ceil(ms / 1000);
        return `${seconds}s`;
    };

    const getTimerClass = (): string => {
        const seconds = timeRemaining / 1000;
        if (seconds <= 5) return styles.timerDanger;
        if (seconds <= 10) return styles.timerWarning;
        return '';
    };

    // Sort players by score for display
    const sortedPlayers = [...state.players].sort((a, b) => b.score - a.score);

    return (
        <div className={styles.gmView}>
            {/* Main Content */}
            <div className={styles.main}>
                {/* Header */}
                <header className={styles.header}>
                    <div className={styles.gameInfo}>
                        <span className={styles.gameCode}>{state.gameId || '------'}</span>
                        <span className={styles.gameStatus}>
                            🎮 Game Master View • {state.gameStatus}
                        </span>
                    </div>

                    <div className={styles.controls}>
                        {isInLobby && (
                            <button
                                className={clsx(styles.button, styles.buttonSuccess)}
                                onClick={handleStartMatch}
                                disabled={!canStartMatch}
                            >
                                {canStartMatch ? '🚀 Start Match' : `⏳ Waiting (${readyPlayers.length}/${state.players.length} ready)`}
                            </button>
                        )}

                        {isInProgress && state.showingResults && (
                            <button
                                className={clsx(styles.button, styles.buttonPrimary)}
                                onClick={handleAdvanceQuestion}
                            >
                                ▶️ Next Question
                            </button>
                        )}
                    </div>
                </header>

                {/* Lobby State */}
                {isInLobby && (
                    <div className={styles.questionCard}>
                        <div className={styles.lobbyInfo}>
                            <h2 className={styles.lobbyTitle}>Waiting for Players</h2>
                            <p className={styles.lobbySubtitle}>
                                Share the game code with players to join
                            </p>
                            <div className={styles.readyCount}>
                                {readyPlayers.length} / {state.players.length}
                            </div>
                            <p className={styles.lobbySubtitle}>
                                {canStartMatch
                                    ? '✓ All players ready! You can start the match.'
                                    : 'Waiting for all players to be ready...'}
                            </p>
                        </div>
                    </div>
                )}

                {/* In Progress - Current Question */}
                {isInProgress && state.currentQuestion && (
                    <div className={styles.questionCard}>
                        <div className={styles.questionHeader}>
                            <span className={styles.questionNumber}>
                                Question {state.questionIndex + 1} of {state.totalQuestions}
                            </span>
                            <span className={clsx(styles.timer, getTimerClass())}>
                                ⏱️ {formatTime(timeRemaining)}
                            </span>
                        </div>

                        <h2 className={styles.questionText}>
                            {state.currentQuestion.text}
                        </h2>

                        <div className={styles.voteProgress}>
                            <span className={styles.voteLabel}>Votes:</span>
                            <div className={styles.voteBar}>
                                <div
                                    className={styles.voteFill}
                                    style={{ width: `${votePercent}%` }}
                                />
                            </div>
                            <span className={styles.voteCount}>
                                {votedCount}/{totalPlayers}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Sidebar - Players */}
            <aside className={styles.sidebar}>
                <div className={styles.sidebarCard}>
                    <h3 className={styles.sidebarTitle}>
                        👥 Players ({state.players.length})
                    </h3>
                    <div className={styles.playersList}>
                        {sortedPlayers.map((player) => {
                            const hasVoted = state.votedPlayerIds.includes(player.id);

                            return (
                                <div key={player.id} className={styles.playerItem}>
                                    <div className={styles.playerInfo}>
                                        <span className={styles.playerName}>{player.name}</span>
                                        <span className={styles.playerScore}>{player.score} pts</span>
                                    </div>

                                    {isInLobby && (
                                        <span
                                            className={clsx(
                                                styles.playerStatus,
                                                player.ready ? styles.statusReady : styles.statusWaiting
                                            )}
                                        >
                                            {player.ready ? '✓ Ready' : '⏳ Waiting'}
                                        </span>
                                    )}

                                    {isInProgress && (
                                        <span
                                            className={clsx(
                                                styles.playerStatus,
                                                hasVoted ? styles.statusVoted : styles.statusWaiting
                                            )}
                                        >
                                            {hasVoted ? '✓ Voted' : '⏳ Thinking'}
                                        </span>
                                    )}
                                </div>
                            );
                        })}

                        {state.players.length === 0 && (
                            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: 'var(--space-lg)' }}>
                                No players yet...
                            </p>
                        )}
                    </div>
                </div>
            </aside>
        </div>
    );
}

export default GameMasterView;
