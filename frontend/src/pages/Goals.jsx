import React, { useState, useEffect } from 'react';
import { goalsAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const PRIORITY_COLORS = { high: '#f87171', medium: '#f59e0b', low: '#34d399' };
const CATEGORY_ICONS = { transport: '🚗', energy: '⚡', food: '🍽️', shopping: '🛍️', waste: '♻️', overall: '🌍', other: '📦' };
const STATUS_COLORS = { active: '#10b981', completed: '#60a5fa', failed: '#f87171', paused: '#f59e0b' };

function GoalModal({ goal, onClose, onSave }) {
  const isEdit = !!goal?._id;
  const today = format(new Date(), 'yyyy-MM-dd');
  const threeMonths = format(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd');

  const [form, setForm] = useState({
    title: goal?.title || '',
    description: goal?.description || '',
    category: goal?.category || 'overall',
    targetReduction: goal?.targetReduction || 20,
    currentEmission: goal?.currentEmission || '',
    endDate: goal?.endDate ? format(new Date(goal.endDate), 'yyyy-MM-dd') : threeMonths,
    priority: goal?.priority || 'medium',
  });
  const [saving, setSaving] = useState(false);

  const targetEmission = form.currentEmission
    ? (form.currentEmission * (1 - form.targetReduction / 100)).toFixed(1)
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isEdit) {
        const res = await goalsAPI.update(goal._id, form);
        onSave(res.data.data, 'update');
        toast.success('Goal updated!');
      } else {
        const res = await goalsAPI.create(form);
        onSave(res.data.data, 'create');
        toast.success('Goal created! 🎯');
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save goal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? 'Edit Goal' : 'Set New Goal'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Goal Title *</label>
            <input type="text" required className="form-control" placeholder="e.g. Reduce transport emissions by 30%"
              value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-control" value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}>
                {['overall', 'transport', 'energy', 'food', 'shopping', 'waste', 'other'].map(c => (
                  <option key={c} value={c}>{CATEGORY_ICONS[c]} {c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-control" value={form.priority}
                onChange={e => setForm({ ...form, priority: e.target.value })}>
                <option value="high">🔴 High</option>
                <option value="medium">🟡 Medium</option>
                <option value="low">🟢 Low</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Target Reduction: {form.targetReduction}%</label>
            <input type="range" min="5" max="80" step="5" value={form.targetReduction}
              onChange={e => setForm({ ...form, targetReduction: parseInt(e.target.value) })}
              style={{ width: '100%', accentColor: 'var(--accent-green)', cursor: 'pointer' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>5% (Easy)</span>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>80% (Aggressive)</span>
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Current Emission (kg CO₂/mo) *</label>
              <input type="number" required step="0.1" min="0" className="form-control" placeholder="e.g. 150"
                value={form.currentEmission} onChange={e => setForm({ ...form, currentEmission: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Target Emission</label>
              <div className="form-control" style={{ display: 'flex', alignItems: 'center', cursor: 'default', background: 'rgba(16,185,129,0.05)' }}>
                <span style={{ color: targetEmission ? 'var(--accent-green)' : 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  {targetEmission ? `${targetEmission} kg` : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">End Date *</label>
            <input type="date" required className="form-control" min={today} value={form.endDate}
              onChange={e => setForm({ ...form, endDate: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Description (optional)</label>
            <textarea className="form-control" rows={2} placeholder="Describe your plan..."
              value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
              style={{ resize: 'vertical' }} />
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '4px' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Update Goal' : 'Create Goal 🎯'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function GoalCard({ goal, onEdit, onDelete, onStatusChange }) {
  const progress = goal.progress || 0;
  const daysLeft = Math.ceil((new Date(goal.endDate) - new Date()) / (1000 * 60 * 60 * 24));
  const isOverdue = daysLeft < 0;

  return (
    <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
      {/* Priority indicator */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: PRIORITY_COLORS[goal.priority], borderRadius: '20px 0 0 20px' }} />

      <div style={{ paddingLeft: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '1.1rem' }}>{CATEGORY_ICONS[goal.category]}</span>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{goal.title}</h3>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 600, background: `${STATUS_COLORS[goal.status]}18`, color: STATUS_COLORS[goal.status], textTransform: 'capitalize' }}>
                {goal.status}
              </span>
              <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 600, background: `${PRIORITY_COLORS[goal.priority]}18`, color: PRIORITY_COLORS[goal.priority], textTransform: 'capitalize' }}>
                {goal.priority}
              </span>
              <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '0.72rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.04)', textTransform: 'capitalize' }}>
                {goal.category}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexShrink: 0, marginLeft: '12px' }}>
            <button onClick={() => onEdit(goal)} style={{ padding: '5px 8px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.8rem', fontFamily: 'var(--font-body)', transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-green)'; e.currentTarget.style.color = 'var(--accent-green)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>✏</button>
            <button onClick={() => onDelete(goal._id)} style={{ padding: '5px 8px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.8rem', fontFamily: 'var(--font-body)', transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-coral)'; e.currentTarget.style.color = 'var(--accent-coral)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>🗑</button>
          </div>
        </div>

        {goal.description && (
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: 1.5 }}>{goal.description}</p>
        )}

        {/* Progress */}
        <div style={{ marginBottom: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Progress</span>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: progress >= 100 ? 'var(--accent-green)' : progress >= 60 ? 'var(--accent-gold)' : 'var(--text-primary)' }}>
              {progress}%
            </span>
          </div>
          <div className="progress-bar" style={{ height: '8px' }}>
            <div className={`progress-fill ${progress >= 100 ? '' : progress >= 70 ? '' : progress < 30 ? 'danger' : 'warning'}`}
              style={{ width: `${Math.min(100, progress)}%` }} />
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          {[
            { label: 'Target Cut', value: `${goal.targetReduction}%`, color: 'var(--accent-green)' },
            { label: 'From → To', value: `${goal.currentEmission?.toFixed(0)} → ${goal.targetEmission?.toFixed(0)} kg`, color: 'var(--text-primary)' },
            { label: isOverdue ? 'Overdue' : 'Days Left', value: isOverdue ? `${Math.abs(daysLeft)} days` : `${daysLeft}d`, color: isOverdue ? 'var(--accent-coral)' : daysLeft < 14 ? 'var(--accent-gold)' : 'var(--text-secondary)' },
          ].map((s, i) => (
            <div key={i} style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '3px' }}>{s.label}</div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* End date */}
        <div style={{ marginTop: '12px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
          📅 Ends {format(new Date(goal.endDate), 'MMM d, yyyy')}
        </div>
      </div>
    </div>
  );
}

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [filter, setFilter] = useState('active');

  useEffect(() => {
    loadGoals();
  }, [filter]);

  const loadGoals = async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const res = await goalsAPI.getAll(params);
      setGoals(res.data.data);
    } catch { toast.error('Failed to load goals.'); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this goal?')) return;
    try {
      await goalsAPI.delete(id);
      setGoals(prev => prev.filter(g => g._id !== id));
      toast.success('Goal deleted.');
    } catch { toast.error('Failed to delete.'); }
  };

  const handleSave = (saved, type) => {
    if (type === 'create') setGoals(prev => [saved, ...prev]);
    else setGoals(prev => prev.map(g => g._id === saved._id ? saved : g));
  };

  const completed = goals.filter(g => g.status === 'completed').length;
  const active = goals.filter(g => g.status === 'active').length;
  const avgProgress = goals.length > 0
    ? Math.round(goals.reduce((sum, g) => sum + (g.progress || 0), 0) / goals.length)
    : 0;

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="page-title">Goals</h1>
          <p className="page-subtitle">Set and track your carbon reduction targets</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditGoal(null); setModalOpen(true); }}>
          + New Goal
        </button>
      </div>

      {/* Stats */}
      <div className="grid-3" style={{ marginBottom: '24px' }}>
        {[
          { label: 'Active Goals', value: active, icon: '🎯', color: 'var(--accent-green)' },
          { label: 'Completed', value: completed, icon: '✅', color: 'var(--accent-blue)' },
          { label: 'Avg Progress', value: `${avgProgress}%`, icon: '📊', color: 'var(--accent-gold)' },
        ].map((s, i) => (
          <div key={i} className="stat-card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>{s.icon}</div>
            <div className="stat-label">{s.label}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '20px' }}>
        {['all', 'active', 'completed', 'failed', 'paused'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{
              padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', border: '1px solid',
              background: filter === f ? 'var(--accent-green-dim)' : 'var(--bg-card)',
              color: filter === f ? 'var(--accent-green)' : 'var(--text-secondary)',
              borderColor: filter === f ? 'var(--border-bright)' : 'var(--border)',
              fontSize: '0.84rem', fontWeight: filter === f ? 600 : 400,
              fontFamily: 'var(--font-body)', textTransform: 'capitalize', transition: 'all 0.2s',
            }}>{f}</button>
        ))}
      </div>

      {loading ? (
        <div className="loader"><div className="spinner" /></div>
      ) : goals.length === 0 ? (
        <div className="empty-state" style={{ marginTop: '40px' }}>
          <div className="empty-state-icon">🎯</div>
          <div className="empty-state-title">No goals yet</div>
          <div className="empty-state-text">Set your first carbon reduction goal to start making a difference</div>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => setModalOpen(true)}>Create First Goal</button>
        </div>
      ) : (
        <div className="grid-2">
          {goals.map(goal => (
            <GoalCard key={goal._id} goal={goal}
              onEdit={(g) => { setEditGoal(g); setModalOpen(true); }}
              onDelete={handleDelete}
              onStatusChange={() => loadGoals()}
            />
          ))}
        </div>
      )}

      {modalOpen && (
        <GoalModal goal={editGoal}
          onClose={() => { setModalOpen(false); setEditGoal(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
