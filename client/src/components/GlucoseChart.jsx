import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SLOTS } from '../constants';

const COLORS = ['#2563eb', '#16a34a', '#d97706', '#9333ea'];

// Groups readings by day so each slot becomes one line.
export function toChartData(readings) {
  const byDate = new Map();
  for (const r of readings) {
    if (!byDate.has(r.date)) byDate.set(r.date, { day: Number(r.date.slice(8)) });
    byDate.get(r.date)[r.slot] = r.value;
  }
  return [...byDate.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, row]) => row);
}

export default function GlucoseChart({ readings }) {
  const data = toChartData(readings);
  if (data.length === 0) return <p className="empty">Nothing to chart yet for this month.</p>;

  return (
    <div style={{ width: '100%', height: 300 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="day" label={{ value: 'Day of month', position: 'insideBottom', offset: -4 }} />
          <YAxis domain={['dataMin - 10', 'dataMax + 10']} unit="" />
          <Tooltip />
          <Legend verticalAlign="top" />
          <ReferenceLine y={180} stroke="#dc2626" strokeDasharray="4 4" />
          {SLOTS.map((s, i) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.short} stroke={COLORS[i]} connectNulls dot />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
