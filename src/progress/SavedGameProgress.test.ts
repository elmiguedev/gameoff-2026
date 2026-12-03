import { describe, expect, test } from 'bun:test';
import { isSavedGameProgress } from './SavedGameProgress';

const validProgress = {
  version: 1 as const,
  currentRoomNumber: 4,
  completedRooms: [1, 2, 3],
  roomNineReturnPending: false,
  enteredControlRoomEarly: false,
  backdoorAttempt: false,
  unauthorizedControlRoomVisits: 0,
  returningToStart: false,
  narrationPhase: 'normal' as const,
  runStartedAt: 1_800_000_000_000,
};

describe('saved game progress', () => {
  test('accepts a well-formed Bridge save', () => {
    expect(isSavedGameProgress(validProgress)).toBe(true);
  });

  test('rejects invalid room numbers and malformed saves', () => {
    expect(isSavedGameProgress({ ...validProgress, currentRoomNumber: 99 })).toBe(false);
    expect(isSavedGameProgress({ ...validProgress, completedRooms: ['1'] })).toBe(false);
    expect(isSavedGameProgress(null)).toBe(false);
  });
});
