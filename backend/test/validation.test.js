const test = require('node:test');
const assert = require('node:assert/strict');
const { validateReadingInput, validateRegisterInput } = require('../src/utils/validation');

const TODAY = '2026-10-15';
const valid = { date: '2026-10-15', slot: 'morning', value: 110 };

test('accepts a valid reading', () => {
  const { errors, clean } = validateReadingInput(valid, TODAY);
  assert.deepEqual(errors, {});
  assert.deepEqual(clean, valid);
});

test('accepts the numeric string "110"', () => {
  assert.equal(validateReadingInput({ ...valid, value: '110' }, TODAY).clean.value, 110);
});

test('value is required', () => {
  for (const value of [undefined, null, '', '   ']) {
    const { errors } = validateReadingInput({ ...valid, value }, TODAY);
    assert.equal(errors.value, 'Please enter a glucose value.');
  }
});

test('value must be a whole number between 40 and 600', () => {
  const msg = 'Value must be between 40 and 600 mg/dl.';
  for (const value of [39, 601, 0, -5, 120.5, 'abc', '12.5', NaN]) {
    assert.equal(validateReadingInput({ ...valid, value }, TODAY).errors.value, msg, String(value));
  }
  for (const value of [40, 600]) {
    assert.equal(validateReadingInput({ ...valid, value }, TODAY).errors.value, undefined);
  }
});

test('date cannot be in the future', () => {
  const { errors } = validateReadingInput({ ...valid, date: '2026-10-16' }, TODAY);
  assert.equal(errors.date, 'Date cannot be in the future.');
});

test('date must be present and real', () => {
  assert.equal(validateReadingInput({ ...valid, date: '' }, TODAY).errors.date, 'Please select a date.');
  assert.equal(
    validateReadingInput({ ...valid, date: '2026-02-30' }, TODAY).errors.date,
    'Please enter a valid date.'
  );
});

test('slot must be one of the four slots', () => {
  assert.ok(validateReadingInput({ ...valid, slot: 'midnight' }, TODAY).errors.slot);
  for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
    assert.equal(validateReadingInput({ ...valid, slot }, TODAY).errors.slot, undefined);
  }
});

test('register validation normalises and checks fields', () => {
  const ok = validateRegisterInput({ name: ' Asha ', email: ' ASHA@Example.com ', password: 'secret123' });
  assert.deepEqual(ok.errors, {});
  assert.equal(ok.clean.email, 'asha@example.com');
  assert.equal(ok.clean.name, 'Asha');

  const bad = validateRegisterInput({ name: '', email: 'nope', password: 'short' });
  assert.ok(bad.errors.name && bad.errors.email && bad.errors.password);
});
