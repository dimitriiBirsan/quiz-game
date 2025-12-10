/**
 * TimerModule Unit Tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TimerModule } from '../../src/io/TimerModule.js';

describe('TimerModule', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        TimerModule._clearAll();
    });

    afterEach(() => {
        vi.useRealTimers();
        TimerModule._clearAll();
    });

    describe('startTimer', () => {
        it('should call the callback after the specified duration', () => {
            const callback = vi.fn();

            TimerModule.startTimer('game-1', 5000, callback);

            expect(callback).not.toHaveBeenCalled();

            vi.advanceTimersByTime(5000);

            expect(callback).toHaveBeenCalledTimes(1);
        });

        it('should track the timer as active', () => {
            TimerModule.startTimer('game-1', 5000, () => { });

            expect(TimerModule.hasActiveTimer('game-1')).toBe(true);
        });

        it('should remove timer from active after it fires', () => {
            TimerModule.startTimer('game-1', 5000, () => { });

            vi.advanceTimersByTime(5000);

            expect(TimerModule.hasActiveTimer('game-1')).toBe(false);
        });

        it('should replace existing timer for same gameId', () => {
            const callback1 = vi.fn();
            const callback2 = vi.fn();

            TimerModule.startTimer('game-1', 5000, callback1);
            TimerModule.startTimer('game-1', 3000, callback2);

            vi.advanceTimersByTime(3000);

            expect(callback1).not.toHaveBeenCalled();
            expect(callback2).toHaveBeenCalledTimes(1);
        });
    });

    describe('stopTimer', () => {
        it('should stop an active timer', () => {
            const callback = vi.fn();

            TimerModule.startTimer('game-1', 5000, callback);
            TimerModule.stopTimer('game-1');

            vi.advanceTimersByTime(5000);

            expect(callback).not.toHaveBeenCalled();
        });

        it('should return true when stopping an active timer', () => {
            TimerModule.startTimer('game-1', 5000, () => { });

            const result = TimerModule.stopTimer('game-1');

            expect(result).toBe(true);
        });

        it('should return false when no timer exists', () => {
            const result = TimerModule.stopTimer('non-existent');

            expect(result).toBe(false);
        });

        it('should remove timer from active list', () => {
            TimerModule.startTimer('game-1', 5000, () => { });
            TimerModule.stopTimer('game-1');

            expect(TimerModule.hasActiveTimer('game-1')).toBe(false);
        });
    });

    describe('hasActiveTimer', () => {
        it('should return false for non-existent game', () => {
            expect(TimerModule.hasActiveTimer('non-existent')).toBe(false);
        });

        it('should return true for game with active timer', () => {
            TimerModule.startTimer('game-1', 5000, () => { });

            expect(TimerModule.hasActiveTimer('game-1')).toBe(true);
        });
    });

    describe('_getTimerCount', () => {
        it('should return correct count of active timers', () => {
            expect(TimerModule._getTimerCount()).toBe(0);

            TimerModule.startTimer('game-1', 5000, () => { });
            expect(TimerModule._getTimerCount()).toBe(1);

            TimerModule.startTimer('game-2', 5000, () => { });
            expect(TimerModule._getTimerCount()).toBe(2);

            TimerModule.stopTimer('game-1');
            expect(TimerModule._getTimerCount()).toBe(1);
        });
    });
});
