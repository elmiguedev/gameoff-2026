import type { ShiftSide } from '../rooms/strategies/RoomBaseStrategy';

export interface SavedGameProgress {
  version: 1;
  currentRoomNumber: number;
  completedRooms: number[];
  firstShiftSide?: ShiftSide;
  roomNineReturnPending: boolean;
  enteredControlRoomEarly: boolean;
  backdoorAttempt: boolean;
  unauthorizedControlRoomVisits: number;
  returningToStart: boolean;
  narrationPhase: 'normal' | 'replay';
  runStartedAt: number;
}

export function isSavedGameProgress(value: unknown): value is SavedGameProgress {
  if (!value || typeof value !== 'object') return false;

  const progress = value as Partial<SavedGameProgress>;
  return progress.version === 1
    && Number.isInteger(progress.currentRoomNumber)
    && progress.currentRoomNumber! >= 0
    && progress.currentRoomNumber! <= 14
    && Array.isArray(progress.completedRooms)
    && progress.completedRooms.every((room) => Number.isInteger(room) && room >= 1 && room <= 14)
    && (progress.firstShiftSide === undefined
      || progress.firstShiftSide === 'left'
      || progress.firstShiftSide === 'right')
    && typeof progress.roomNineReturnPending === 'boolean'
    && typeof progress.enteredControlRoomEarly === 'boolean'
    && typeof progress.backdoorAttempt === 'boolean'
    && Number.isInteger(progress.unauthorizedControlRoomVisits)
    && typeof progress.returningToStart === 'boolean'
    && (progress.narrationPhase === 'normal' || progress.narrationPhase === 'replay')
    && Number.isFinite(progress.runStartedAt);
}
