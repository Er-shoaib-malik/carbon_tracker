import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', location: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match.');
    }
    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    setLoading(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password, location: form.location });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-primary)', padding: '40px 20px', position: 'relative',
    }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'radial-gradient(ellipse at 30% 20%, rgba(16,185,129,0.05) 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, rgba(245,158,11,0.03) 0%, transparent 50%)', pointerEvents: 'none' }} />

      <div style={{ width: '100%', maxWidth: '480px', animation: 'fadeInUp 0.5s ease', position: 'relative' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '24px', textDecoration: 'none' }}>
            ← Back to login
          </Link>
          <div style={{ width: '60px', height: '60px', background: 'linear-gradient(135deg, #10b981, #059669)', borderRadius: '16px', margin: '0 auto 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', boxShadow: '0 6px 24px rgba(16,185,129,0.3)' }}>🌿</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Start your journey</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>Create your free EcoTrack account</p>
        </div>

        {/* Form card */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '20px', padding: '32px', boxShadow: 'var(--shadow-lg)' }}>
          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ padding: '12px 16px', marginBottom: '20px', background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '10px', color: 'var(--accent-coral)', fontSize: '0.88rem' }}>
                ⚠ {error}
              </div>
            )}

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input type="text" required className="form-control" placeholder="John Doe"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input type="text" className="form-control" placeholder="City, Country"
                  value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input type="email" required className="form-control" placeholder="you@example.com"
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input type="password" required className="form-control" placeholder="Min 6 characters"
                  value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password *</label>
                <input type="password" required className="form-control" placeholder="Repeat password"
                  value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} />
              </div>
            </div>

            {/* Password strength */}
            {form.password && (
              <div style={{ marginBottom: '20px', marginTop: '-8px' }}>
                <div className="progress-bar" style={{ height: '4px' }}>
                  <div className={`progress-fill ${form.password.length >= 10 ? '' : form.password.length >= 6 ? 'warning' : 'danger'}`}
                    style={{ width: `${Math.min(100, (form.password.length / 12) * 100)}%` }} />
                </div>
                <div style={{ fontSize: '0.74rem', color: form.password.length >= 8 ? 'var(--accent-green)' : 'var(--accent-coral)', marginTop: '4px' }}>
                  {form.password.length < 6 ? 'Too short' : form.password.length < 8 ? 'Weak' : form.password.length < 10 ? 'Good' : 'Strong'} password
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading} style={{ marginBottom: '16px' }}>
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '16px', height: '16px', border: '2px solid rgba(4,13,26,0.3)', borderTopColor: '#040d1a', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
                  Creating account...
                </span>
              ) : 'Create Account 🌱'}
            </button>

            <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              Already have an account?{' '}
              <Link to="/login" style={{ color: 'var(--accent-green)', fontWeight: 600 }}>Sign in</Link>
            </p>
          </form>
        </div>

        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: '16px' }}>
          By creating an account, you're taking a step towards a sustainable future 🌍
        </p>
      </div>
    </div>
  );
}
