import { describe, expect, it } from 'vitest';
import { validateReading } from './validate';

const today = '2026-10-15';
const ok = { date: '2026-10-15', slot: 'morning', value: '110' };

describe('validateReading', () => {
  it('accepts a valid reading', () => {
    expect(validateReading(ok, today)).toEqual({});
  });
  it('requires a value', () => {
    expect(validateReading({ ...ok, value: '' }, today).value).toBe('Please enter a glucose value.');
  });
  it.each(['39', '601', '120.5', 'abc'])('rejects %s', (value) => {
    expect(validateReading({ ...ok, value }, today).value).toBe('Value must be between 40 and 600 mg/dl.');
  });
  it('rejects future dates', () => {
    expect(validateReading({ ...ok, date: '2026-10-16' }, today).date).toBe('Date cannot be in the future.');
  });
});
