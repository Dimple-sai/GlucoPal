import { useState } from 'react';
import { SLOTS } from '../constants';
import { todayString } from '../utils/dates';
import { validateReading } from '../utils/validate';

// Add or edit a reading. `onSubmit` must return a promise and may throw an ApiError.
export default function ReadingForm({ defaultDate, initial, onSubmit, onCancel }) {
  const editing = Boolean(initial);
  const [date, setDate] = useState(initial?.date ?? defaultDate ?? todayString());
  const [slot, setSlot] = useState(initial?.slot ?? 'morning');
  const [value, setValue] = useState(initial ? String(initial.value) : '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const today = todayString();

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const found = validateReading({ date, slot, value }, today);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await onSubmit({ date, slot, value: Number(value) });
      if (!editing) setValue('');
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate aria-label="Reading form">
      <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>

      <label htmlFor="date">Date</label>
      <input
        id="date"
        type="date"
        max={today}
        value={date}
        onChange={(e) => setDate(e.target.value)}
        aria-invalid={Boolean(errors.date)}
      />
      {errors.date && <p className="field-error" role="alert">{errors.date}</p>}

      <label htmlFor="slot">Time slot</label>
      <select id="slot" value={slot} onChange={(e) => setSlot(e.target.value)}>
        {SLOTS.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
      {errors.slot && <p className="field-error" role="alert">{errors.slot}</p>}

      <label htmlFor="value">Glucose value (mg/dl)</label>
      <input
        id="value"
        type="text"
        inputMode="numeric"
        placeholder="e.g. 110"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={Boolean(errors.value)}
      />
      {errors.value && <p className="field-error" role="alert">{errors.value}</p>}

      {formError && !errors.date && !errors.slot && !errors.value && (
        <p className="field-error" role="alert">{formError}</p>
      )}

      <div className="row">
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? 'Saving...' : editing ? 'Save changes' : 'Add reading'}
        </button>
        {editing && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
