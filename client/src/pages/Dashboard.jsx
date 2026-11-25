import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import ReadingForm from '../components/ReadingForm';
import ReadingList from '../components/ReadingList';
import ReportCard from '../components/ReportCard';
import GlucoseChart from '../components/GlucoseChart';
import { formatDate, monthStart, todayString } from '../utils/dates';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [date, setDate] = useState(todayString());
  const [readings, setReadings] = useState([]);
  const [monthReadings, setMonthReadings] = useState([]);
  const [reports, setReports] = useState(null);
  const [editing, setEditing] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const [day, rep, month] = await Promise.all([
        api.getReadings({ date, limit: 4 }),
        api.getReports(date),
        api.getReadings({ from: monthStart(date), to: date, limit: 200, order: 'asc' }),
      ]);
      setReadings(day.data);
      setReports(rep);
      setMonthReadings(month.data);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  async function addReading(payload) {
    await api.createReading(payload);
    if (payload.date !== date) setDate(payload.date); // show the day that was just saved
    else await load();
  }

  async function saveEdit(payload) {
    await api.updateReading(editing.id, payload);
    setEditing(null);
    if (payload.date !== date) setDate(payload.date);
    else await load();
  }

  async function removeReading(reading) {
    if (!window.confirm(`Delete the ${reading.slotLabel} reading of ${reading.value} mg/dl?`)) return;
    try {
      await api.deleteReading(reading.id);
      await load();
    } catch (err) {
      setLoadError(err.message);
    }
  }

  return (
    <div className="layout">
      <header className="topbar">
        <h1>Sweety</h1>
        <div className="row">
          <span className="muted">Hi, {user.name}</span>
          <button className="btn small" onClick={logout}>Log out</button>
        </div>
      </header>

      <div className="card datebar">
        <label htmlFor="report-date">Selected date</label>
        <input
          id="report-date"
          type="date"
          max={todayString()}
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
      </div>

      {loadError && <p className="banner" role="alert">{loadError}</p>}

      <div className="grid">
        <div>
          {editing ? (
            <ReadingForm key={editing.id} initial={editing} onSubmit={saveEdit} onCancel={() => setEditing(null)} />
          ) : (
            <ReadingForm key={date} defaultDate={date} onSubmit={addReading} />
          )}
        </div>

        <div className="card">
          <h2>Readings on {formatDate(date)}</h2>
          {loading ? <p className="muted">Loading...</p> : (
            <ReadingList readings={readings} onEdit={setEditing} onDelete={removeReading} />
          )}
        </div>
      </div>

      <h2 className="section-title">Reports</h2>
      {reports && (
        <div className="grid three">
          <ReportCard title="Daily report" report={reports.daily} />
          <ReportCard title="Month-to-date report" report={reports.monthToDate} />
          <ReportCard title="Previous month report" report={reports.monthly} />
        </div>
      )}

      <div className="card">
        <h2>This month at a glance</h2>
        <GlucoseChart readings={monthReadings} />
      </div>
    </div>
  );
}
