import { expect, test } from 'bun:test';
import { getShiftSide } from './ShiftKey';

test('distinguishes left Shift from the right Shift reported without a code on Korean keyboards', () => {
  expect(getShiftSide({ key: 'Shift', code: 'ShiftLeft', location: 1 })).toBe('left');
  expect(getShiftSide({ key: 'Shift', code: '', location: 0 })).toBe('right');
  expect(getShiftSide({ key: 'Shift', code: 'ShiftRight', location: 2 })).toBe('right');
});

test('uses the reported side when a Shift event has a location but no code', () => {
  expect(getShiftSide({ key: 'Shift', code: '', location: 1 })).toBe('left');
  expect(getShiftSide({ key: 'Shift', code: '', location: 2 })).toBe('right');
});

test('does not classify other keys with an empty code as Shift', () => {
  expect(getShiftSide({ key: 'HangulMode', code: '', location: 0 })).toBeUndefined();
});
