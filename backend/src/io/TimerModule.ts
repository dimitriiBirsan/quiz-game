/**
 * TimerModule - Question timer management
 * 
 * Manages setTimeout references for question time limits.
 * Allows starting and stopping timers per game.
 */

// Store active timers by gameId
const activeTimers = new Map<string, NodeJS.Timeout>();

export interface TimerCallback {
    (): void;
}

export const TimerModule = {
    /**
     * Starts a timer for a game.
     * 
     * @param gameId - The game ID
     * @param durationMs - Duration in milliseconds
     * @param onTimeout - Callback to execute when timer expires
     */
    startTimer(gameId: string, durationMs: number, onTimeout: TimerCallback): void {
        // Clear any existing timer for this game
        this.stopTimer(gameId);

        const timeout = setTimeout(() => {
            activeTimers.delete(gameId);
            onTimeout();
        }, durationMs);

        activeTimers.set(gameId, timeout);
    },

    /**
     * Stops and clears the timer for a game.
     * 
     * @param gameId - The game ID
     * @returns true if a timer was cleared, false if no timer existed
     */
    stopTimer(gameId: string): boolean {
        const timer = activeTimers.get(gameId);

        if (timer) {
            clearTimeout(timer);
            activeTimers.delete(gameId);
            return true;
        }

        return false;
    },

    /**
     * Checks if a game has an active timer.
     */
    hasActiveTimer(gameId: string): boolean {
        return activeTimers.has(gameId);
    },

    /**
     * Clears all active timers (useful for testing/cleanup).
     */
    _clearAll(): void {
        for (const timer of activeTimers.values()) {
            clearTimeout(timer);
        }
        activeTimers.clear();
    },

    /**
     * Gets count of active timers (useful for monitoring).
     */
    _getTimerCount(): number {
        return activeTimers.size;
    },
};
