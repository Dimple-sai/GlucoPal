import { formatDate } from '../utils/dates';

export default function ReadingList({ readings, onEdit, onDelete }) {
  if (readings.length === 0) {
    return <p className="empty">No readings for this date yet. Add one above.</p>;
  }
  return (
    <ul className="reading-list">
      {readings.map((r) => (
        <li key={r.id}>
          <div>
            <strong>{r.slotLabel}</strong>
            <span className="muted"> &middot; {formatDate(r.date)}</span>
          </div>
          <div className="reading-value">{r.value} <small>mg/dl</small></div>
          <div className="row">
            <button className="btn small" onClick={() => onEdit(r)} aria-label={`Edit ${r.slotLabel} reading`}>
              Edit
            </button>
            <button className="btn small danger" onClick={() => onDelete(r)} aria-label={`Delete ${r.slotLabel} reading`}>
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
