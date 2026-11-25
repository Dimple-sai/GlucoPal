import { MIN_VALUE, MAX_VALUE } from '../constants';

// Same rules as the API, so users get instant feedback. The API stays the source of truth.
export function validateReading({ date, slot, value }, today) {
  const errors = {};

  if (!date) errors.date = 'Please select a date.';
  else if (date > today) errors.date = 'Date cannot be in the future.';

  if (!slot) errors.slot = 'Please choose a time slot.';

  const raw = String(value ?? '').trim();
  if (raw === '') {
    errors.value = 'Please enter a glucose value.';
  } else {
    const num = Number(raw);
    if (!/^-?\d+$/.test(raw) || num < MIN_VALUE || num > MAX_VALUE) {
      errors.value = `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
    }
  }
  return errors;
}
