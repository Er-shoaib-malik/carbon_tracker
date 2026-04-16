import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '', location: user?.location || '',
    monthlyTarget: user?.monthlyTarget || 200,
    yearlyTarget: user?.yearlyTarget || 2400,
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authAPI.updateProfile(profileForm);
      updateUser(res.data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally { setSaving(false); }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) return toast.error('Passwords do not match.');
    if (pwForm.newPassword.length < 6) return toast.error('Password must be at least 6 characters.');
    setPwSaving(true);
    try {
      await authAPI.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast.success('Password changed successfully!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password.');
    } finally { setPwSaving(false); }
  };

  const tabs = [
    { id: 'profile', label: '👤 Profile' },
    { id: 'settings', label: '⚙️ Settings' },
    { id: 'badges', label: '🏅 Badges' },
  ];

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">Manage your account and preferences</p>
      </div>

      {/* Profile header card */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(16,185,129,0.03))',
        border: '1px solid rgba(16,185,129,0.15)',
        borderRadius: '20px', padding: '28px',
        display: 'flex', alignItems: 'center', gap: '24px',
        marginBottom: '28px', flexWrap: 'wrap',
      }}>
        <div style={{
          width: '80px', height: '80px', flexShrink: 0,
          background: 'linear-gradient(135deg, #10b981, #059669)',
          borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.8rem', fontWeight: 700, color: '#040d1a',
          boxShadow: '0 4px 24px rgba(16,185,129,0.35)',
        }}>{initials}</div>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 700, marginBottom: '4px' }}>{user?.name}</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '8px' }}>{user?.email}</p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {user?.location && <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>📍 {user.location}</span>}
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>📅 Joined {user?.joinedDate ? format(new Date(user.joinedDate), 'MMM yyyy') : '—'}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          {[
            { label: 'Streak', value: `${user?.streak || 0}🔥`, color: 'var(--accent-gold)' },
            { label: 'Badges', value: `${user?.badges?.length || 0}🏅`, color: 'var(--accent-blue)' },
            { label: 'Target', value: `${user?.monthlyTarget || 200}kg`, color: 'var(--accent-green)' },
          ].map((s, i) => (
            <div key={i} style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: 'var(--bg-secondary)', padding: '4px', borderRadius: '12px', width: 'fit-content', border: '1px solid var(--border)' }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '8px 18px', borderRadius: '9px', border: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-body)', fontSize: '0.85rem', fontWeight: 500,
              background: activeTab === tab.id ? 'var(--bg-card)' : 'transparent',
              color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              boxShadow: activeTab === tab.id ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.2s',
            }}>{tab.label}</button>
        ))}
      </div>

      {/* Profile tab */}
      {activeTab === 'profile' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '20px' }}>Personal Information</h3>
            <form onSubmit={handleProfileSave}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" className="form-control" value={profileForm.name}
                  onChange={e => setProfileForm({ ...profileForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input type="email" className="form-control" value={user?.email} disabled
                  style={{ opacity: 0.6, cursor: 'not-allowed' }} />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input type="text" className="form-control" placeholder="City, Country" value={profileForm.location}
                  onChange={e => setProfileForm({ ...profileForm, location: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '20px' }}>Carbon Targets</h3>
            <form onSubmit={handleProfileSave}>
              <div className="form-group">
                <label className="form-label">Monthly Target (kg CO₂)</label>
                <input type="number" className="form-control" min="10" max="5000" value={profileForm.monthlyTarget}
                  onChange={e => setProfileForm({ ...profileForm, monthlyTarget: parseInt(e.target.value) })} />
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Global average is ~800 kg/month. Paris target is ~208 kg/month.
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Yearly Target (kg CO₂)</label>
                <input type="number" className="form-control" min="100" max="60000" value={profileForm.yearlyTarget}
                  onChange={e => setProfileForm({ ...profileForm, yearlyTarget: parseInt(e.target.value) })} />
              </div>
              <div style={{ padding: '14px 16px', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: '10px', marginBottom: '16px' }}>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>💡 <strong>Tip:</strong> Setting a realistic target is key. Start with a 20% reduction from your current emissions.</div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Update Targets'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Settings tab */}
      {activeTab === 'settings' && (
        <div className="card" style={{ maxWidth: '500px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '20px' }}>Change Password</h3>
          <form onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input type="password" required className="form-control" placeholder="Your current password"
                value={pwForm.currentPassword} onChange={e => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input type="password" required className="form-control" placeholder="Min 6 characters"
                value={pwForm.newPassword} onChange={e => setPwForm({ ...pwForm, newPassword: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input type="password" required className="form-control" placeholder="Repeat new password"
                value={pwForm.confirmPassword} onChange={e => setPwForm({ ...pwForm, confirmPassword: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={pwSaving}>
              {pwSaving ? 'Changing...' : 'Change Password'}
            </button>
          </form>

          <div className="divider" />

          <div>
            <h4 style={{ fontFamily: 'var(--font-display)', marginBottom: '12px', fontSize: '1rem', color: 'var(--accent-coral)' }}>Danger Zone</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
              Once you delete your account, all your data will be permanently removed.
            </p>
            <button className="btn btn-danger" onClick={() => toast.error('Account deletion is disabled in demo mode.')}>
              Delete Account
            </button>
          </div>
        </div>
      )}

      {/* Badges tab */}
      {activeTab === 'badges' && (
        <div>
          <div style={{ marginBottom: '24px' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              You've earned <strong style={{ color: 'var(--accent-gold)' }}>{user?.badges?.length || 0}</strong> badges on your sustainability journey.
            </p>
          </div>
          {user?.badges?.length > 0 ? (
            <div className="grid-3">
              {user.badges.map((badge, i) => (
                <div key={i} className="card" style={{ textAlign: 'center', background: 'rgba(245,158,11,0.04)', border: '1px solid rgba(245,158,11,0.15)' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>{badge.icon}</div>
                  <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', marginBottom: '6px', color: 'var(--accent-gold)' }}>{badge.name}</h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '10px' }}>{badge.description}</p>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    Earned {format(new Date(badge.earnedAt), 'MMM d, yyyy')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🏅</div>
              <div className="empty-state-title">No badges yet</div>
              <div className="empty-state-text">Start logging activities and maintaining streaks to earn badges!</div>
            </div>
          )}

          {/* Upcoming badges */}
          <div style={{ marginTop: '32px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', fontSize: '1.1rem' }}>Upcoming Badges</h3>
            <div className="grid-3">
              {[
                { icon: '📊', name: 'Active Tracker', desc: 'Log 10 activities', requirement: 'Log 10 activities' },
                { icon: '🔥', name: 'Week Warrior', desc: '7-day streak', requirement: 'Maintain a 7-day streak' },
                { icon: '🌿', name: 'Carbon Conscious', desc: 'Log 50 activities', requirement: 'Log 50 activities' },
                { icon: '🌱', name: 'Eco Champion', desc: 'Stay under target for 3 months', requirement: 'Stay under monthly target' },
                { icon: '♻️', name: 'Recycling Hero', desc: '20 waste activities', requirement: 'Log 20 waste activities' },
                { icon: '🚲', name: 'Green Commuter', desc: '10 bicycle activities', requirement: 'Log 10 cycling activities' },
              ].filter(b => !user?.badges?.some(ub => ub.name === b.name)).slice(0, 6).map((badge, i) => (
                <div key={i} className="card" style={{ textAlign: 'center', opacity: 0.6, border: '1px dashed var(--border)' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '10px', filter: 'grayscale(100%)' }}>{badge.icon}</div>
                  <h4 style={{ fontSize: '0.9rem', marginBottom: '4px', color: 'var(--text-secondary)', fontFamily: 'var(--font-display)' }}>{badge.name}</h4>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{badge.requirement}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
