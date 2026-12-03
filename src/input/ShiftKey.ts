export type ShiftSide = 'left' | 'right';

export function getShiftSide({ code, key, location }: Pick<KeyboardEvent, 'code' | 'key' | 'location'>): ShiftSide | undefined {
  if (code === 'ShiftLeft') return 'left';
  if (code === 'ShiftRight') return 'right';
  if (code !== '' || key !== 'Shift') return undefined;

  if (location === 1) return 'left';
  // Some Korean keyboards report right Shift with no code and location 0.
  if (location === 0 || location === 2) return 'right';
  return undefined;
}
