import { formatRange } from '../utils/dates';

export default function ReportCard({ title, report, children }) {
  return (
    <section className="card report" aria-label={title}>
      <h3>{title}</h3>
      <p className="muted">{formatRange(report.range)}</p>
      {report.isEmpty ? (
        <p className="empty">No readings in this period yet. Once you log some, your stats will show up here.</p>
      ) : (
        <dl className="stats">
          <div><dt>Highest</dt><dd>{report.highest}</dd></div>
          <div><dt>Lowest</dt><dd>{report.lowest}</dd></div>
          <div><dt>Average</dt><dd>{report.average.toFixed(1)}</dd></div>
          <div><dt>Readings</dt><dd>{report.count}</dd></div>
        </dl>
      )}
      {children}
    </section>
  );
}
