import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// One component for both Login and Register (mode = 'login' | 'register').
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setFormError('');
    setBusy(true);
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate('/', { replace: true });
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <h1>Sweety</h1>
      <p className="muted">Track your blood glucose, one reading at a time.</p>
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <h2>{isRegister ? 'Create an account' : 'Log in'}</h2>

        {isRegister && (
          <>
            <label htmlFor="name">Name</label>
            <input id="name" value={form.name} onChange={set('name')} autoComplete="name" />
            {errors.name && <p className="field-error" role="alert">{errors.name}</p>}
          </>
        )}

        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={form.email} onChange={set('email')} autoComplete="email" />
        {errors.email && <p className="field-error" role="alert">{errors.email}</p>}

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={form.password}
          onChange={set('password')}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
        />
        {errors.password && <p className="field-error" role="alert">{errors.password}</p>}
        {isRegister && <p className="muted small">At least 8 characters.</p>}

        {formError && !errors.name && !errors.email && !errors.password && (
          <p className="field-error" role="alert">{formError}</p>
        )}

        <button className="btn primary" disabled={busy}>
          {busy ? 'Please wait...' : isRegister ? 'Sign up' : 'Log in'}
        </button>
        <p className="muted">
          {isRegister ? (
            <>Already have an account? <Link to="/login">Log in</Link></>
          ) : (
            <>New here? <Link to="/register">Create an account</Link></>
          )}
        </p>
      </form>
    </main>
  );
}
