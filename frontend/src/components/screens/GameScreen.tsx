import { useState, useEffect, useCallback } from 'react';
import clsx from 'clsx';
import { useSocket, GameClient } from '../../socket';
import { useGameState, useGameDispatch } from '../../state';
import styles from './GameScreen.module.css';

export function GameScreen() {
    const { socket } = useSocket();
    const state = useGameState();
    const dispatch = useGameDispatch();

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

    const handleSelectAnswer = useCallback((answerId: string) => {
        if (!socket || !state.gameId || state.hasVoted || state.showingResults) return;

        dispatch({ type: 'SET_SELECTED_ANSWER', payload: answerId });
        GameClient.submitVote(socket, state.gameId, answerId);
    }, [socket, state.gameId, state.hasVoted, state.showingResults, dispatch]);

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

    const getOptionClass = (optionId: string): string => {
        const classes = [styles.option];

        if (state.selectedAnswerId === optionId) {
            classes.push(styles.optionSelected);
        }

        if (state.showingResults) {
            if (optionId === state.correctAnswerId) {
                classes.push(styles.optionCorrect);
            } else if (optionId === state.selectedAnswerId && optionId !== state.correctAnswerId) {
                classes.push(styles.optionIncorrect);
            }
        }

        return clsx(classes);
    };

    // Sort players by score for leaderboard
    const sortedPlayers = [...state.players].sort((a, b) => b.score - a.score);
    const progressPercent = ((state.questionIndex + 1) / state.totalQuestions) * 100;

    if (!state.currentQuestion) {
        return (
            <div className={styles.game}>
                <div className={styles.main}>
                    <div className={styles.questionCard}>
                        <p>Loading question...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.game}>
            {/* Main Content */}
            <div className={styles.main}>
                {/* Header with Progress and Timer */}
                <header className={styles.header}>
                    <div className={styles.progress}>
                        <span className={styles.questionNumber}>
                            Question {state.questionIndex + 1} of {state.totalQuestions}
                        </span>
                        <div className={styles.progressBar}>
                            <div
                                className={styles.progressFill}
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                    </div>

                    <div className={clsx(styles.timer, getTimerClass())}>
                        ⏱️ {formatTime(timeRemaining)}
                    </div>
                </header>

                {/* Question Card */}
                <div className={styles.questionCard}>
                    <h2 className={styles.questionText}>
                        {state.currentQuestion.text}
                    </h2>

                    <div className={styles.options}>
                        {state.currentQuestion.options.map((option) => (
                            <button
                                key={option.id}
                                className={getOptionClass(option.id)}
                                onClick={() => handleSelectAnswer(option.id)}
                                disabled={state.hasVoted || state.showingResults}
                            >
                                <span className={styles.optionId}>{option.id}</span>
                                <span className={styles.optionText}>{option.text}</span>
                            </button>
                        ))}
                    </div>

                    {state.hasVoted && !state.showingResults && (
                        <div className={styles.votedIndicator}>
                            ✓ Answer submitted! Waiting for others...
                        </div>
                    )}
                </div>
            </div>

            {/* Sidebar */}
            <aside className={styles.sidebar}>
                {/* Scoreboard */}
                <div className={styles.sidebarCard}>
                    <h3 className={styles.sidebarTitle}>🏆 Scoreboard</h3>
                    <div className={styles.scoreList}>
                        {sortedPlayers.map((player, index) => (
                            <div
                                key={player.id}
                                className={clsx(
                                    styles.scoreItem,
                                    index === 0 && styles.scoreItemFirst
                                )}
                            >
                                <span className={styles.scoreRank}>{index + 1}</span>
                                <span className={styles.scoreName}>
                                    {player.name}
                                    {player.id === state.playerId && ' (You)'}
                                </span>
                                <span className={styles.scoreValue}>{player.score}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </aside>
        </div>
    );
}

export default GameScreen;
