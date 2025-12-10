import clsx from 'clsx';
import { useGameState, useGameDispatch } from '../../state';
import styles from './FinishedScreen.module.css';

export function FinishedScreen() {
    const state = useGameState();
    const dispatch = useGameDispatch();

    const getRankClass = (index: number): string => {
        switch (index) {
            case 0: return styles.rankGold;
            case 1: return styles.rankSilver;
            case 2: return styles.rankBronze;
            default: return styles.rankOther;
        }
    };

    const getRankEmoji = (index: number): string => {
        switch (index) {
            case 0: return '🥇';
            case 1: return '🥈';
            case 2: return '🥉';
            default: return `${index + 1}`;
        }
    };

    const handlePlayAgain = () => {
        dispatch({ type: 'RESET_GAME' });
    };

    return (
        <div className={styles.finished}>
            <div className={styles.confetti} />

            {/* Winner Celebration */}
            {state.winner && (
                <div className={styles.winner}>
                    <div className={styles.trophy}>🏆</div>
                    <div className={styles.winnerLabel}>Winner</div>
                    <div className={styles.winnerName}>{state.winner.name}</div>
                    <div className={styles.winnerScore}>{state.winner.score} points</div>
                </div>
            )}

            {/* Final Leaderboard */}
            <div className={styles.leaderboard}>
                <h2 className={styles.leaderboardTitle}>Final Results</h2>
                <div className={styles.rankings}>
                    {state.finalScores.map((player, index) => (
                        <div key={player.playerId} className={styles.rankItem}>
                            <span className={clsx(styles.rank, getRankClass(index))}>
                                {getRankEmoji(index)}
                            </span>
                            <div className={styles.playerInfo}>
                                <span className={styles.playerName}>
                                    {player.name}
                                    {player.playerId === state.playerId && ' (You)'}
                                </span>
                                <span className={styles.playerScore}>{player.score} points</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Actions */}
            <div className={styles.actions}>
                <button
                    className={clsx(styles.button, styles.buttonPrimary)}
                    onClick={handlePlayAgain}
                >
                    🎮 Play Again
                </button>
            </div>
        </div>
    );
}

export default FinishedScreen;
