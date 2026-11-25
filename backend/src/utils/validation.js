const { SLOT_KEYS, MIN_VALUE, MAX_VALUE } = require('../constants');
const { isValidDateString, isFutureDate } = require('./dates');

const RANGE_MESSAGE = `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;

// Returns { errors, clean }. `errors` is {} when the input is valid.
function validateReadingInput(input, today) {
  const errors = {};
  const { date, slot, value } = input || {};
  const clean = {};

  // date
  if (date === undefined || date === null || date === '') {
    errors.date = 'Please select a date.';
  } else if (!isValidDateString(date)) {
    errors.date = 'Please enter a valid date.';
  } else if (isFutureDate(date, today)) {
    errors.date = 'Date cannot be in the future.';
  } else {
    clean.date = date;
  }

  // slot
  if (!SLOT_KEYS.includes(slot)) {
    errors.slot = 'Please choose a valid time slot.';
  } else {
    clean.slot = slot;
  }

  // value
  const raw = typeof value === 'string' ? value.trim() : value;
  if (raw === undefined || raw === null || raw === '') {
    errors.value = 'Please enter a glucose value.';
  } else {
    const isWholeNumber =
      (typeof raw === 'number' && Number.isInteger(raw)) ||
      (typeof raw === 'string' && /^-?\d+$/.test(raw));
    const num = isWholeNumber ? Number(raw) : NaN;
    if (!Number.isInteger(num) || num < MIN_VALUE || num > MAX_VALUE) {
      errors.value = RANGE_MESSAGE;
    } else {
      clean.value = num;
    }
  }

  return { errors, clean };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegisterInput(input) {
  const errors = {};
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input?.password === 'string' ? input.password : '';

  if (!name) errors.name = 'Please enter your name.';
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.';

  if (!email) errors.email = 'Please enter your email.';
  else if (!EMAIL_RE.test(email) || email.length > 254) errors.email = 'Please enter a valid email address.';

  if (!password) errors.password = 'Please enter a password.';
  else if (password.length < 8) errors.password = 'Password must be at least 8 characters.';
  else if (password.length > 72) errors.password = 'Password must be 72 characters or fewer.';

  return { errors, clean: { name, email, password } };
}

module.exports = { validateReadingInput, validateRegisterInput, RANGE_MESSAGE };
