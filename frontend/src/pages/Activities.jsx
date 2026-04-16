import React, { useState, useEffect, useCallback } from 'react';
import { activitiesAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const CATEGORIES = {
  transport: {
    label: 'Transport', icon: '🚗', color: '#60a5fa',
    subCategories: {
      car_petrol: 'Car (Petrol)', car_diesel: 'Car (Diesel)', car_electric: 'Car (Electric)',
      motorcycle: 'Motorcycle', bus: 'Bus', train: 'Train',
      flight_domestic: 'Domestic Flight', flight_international: 'Int\'l Flight',
      bicycle: 'Bicycle', walking: 'Walking',
    },
    unit: 'km', placeholder: 'Distance in km',
  },
  energy: {
    label: 'Energy', icon: '⚡', color: '#f59e0b',
    subCategories: {
      electricity: 'Electricity', natural_gas: 'Natural Gas', lpg: 'LPG',
      coal: 'Coal', solar: 'Solar Energy', wood: 'Wood/Biomass',
    },
    unit: 'kWh/m³/kg', placeholder: 'Amount used',
  },
  food: {
    label: 'Food', icon: '🍽️', color: '#34d399',
    subCategories: {
      beef: 'Beef', lamb: 'Lamb', pork: 'Pork', chicken: 'Chicken',
      fish: 'Fish', dairy: 'Dairy', eggs: 'Eggs', vegetables: 'Vegetables',
      fruits: 'Fruits', grains: 'Grains', vegan_meal: 'Vegan Meal', vegetarian_meal: 'Vegetarian Meal', meat_meal: 'Meat Meal',
    },
    unit: 'kg/meal', placeholder: 'Amount in kg or meals',
  },
  shopping: {
    label: 'Shopping', icon: '🛍️', color: '#a78bfa',
    subCategories: {
      clothing: 'Clothing', electronics: 'Electronics', furniture: 'Furniture',
      books: 'Books', plastic_item: 'Plastic Item', online_order: 'Online Order',
    },
    unit: 'items', placeholder: 'Number of items',
  },
  waste: {
    label: 'Waste', icon: '♻️', color: '#f87171',
    subCategories: {
      landfill: 'Landfill', recycled: 'Recycled', composted: 'Composted', incinerated: 'Incinerated',
    },
    unit: 'kg', placeholder: 'Weight in kg',
  },
  other: {
    label: 'Other', icon: '📦', color: '#9ca3af',
    subCategories: {
      streaming_video: 'Video Streaming', internet_usage: 'Internet Usage',
      office_work: 'Office Work', hotel_stay: 'Hotel Stay',
    },
    unit: 'hr/night', placeholder: 'Hours or nights',
  },
};

function ActivityModal({ activity, onClose, onSave }) {
  const isEdit = !!activity?._id;
  const [form, setForm] = useState({
    category: activity?.category || 'transport',
    subCategory: activity?.subCategory || '',
    value: activity?.value || '',
    unit: activity?.unit || 'km',
    description: activity?.description || '',
    notes: activity?.notes || '',
    date: activity?.date ? format(new Date(activity.date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
  });
  const [estimatedCO2, setEstimatedCO2] = useState(null);
  const [saving, setSaving] = useState(false);

  const catData = CATEGORIES[form.category];
  const subCats = catData?.subCategories || {};

  useEffect(() => {
    if (form.subCategory && form.value && parseFloat(form.value) > 0) {
      // Quick preview estimate (frontend approximation)
      const factors = {
        car_petrol: 0.21, car_diesel: 0.17, car_electric: 0.05, motorcycle: 0.11,
        bus: 0.089, train: 0.041, flight_domestic: 0.255, flight_international: 0.195,
        electricity: 0.233, natural_gas: 2.04, lpg: 1.51, coal: 2.42,
        beef: 27, lamb: 39.2, pork: 12.1, chicken: 6.9, fish: 6.1,
        dairy: 3.2, eggs: 4.5, vegetables: 2.0, fruits: 1.1,
        vegan_meal: 0.5, vegetarian_meal: 1.2, meat_meal: 3.3,
        clothing: 20, electronics: 70, furniture: 100, books: 1,
        plastic_item: 3.5, online_order: 0.5,
        landfill: 0.5, recycled: 0.1, composted: 0.05, incinerated: 0.9,
        streaming_video: 0.036, internet_usage: 0.003, office_work: 0.032, hotel_stay: 31.5,
      };
      const factor = factors[form.subCategory] || 0.1;
      setEstimatedCO2((parseFloat(form.value) * factor).toFixed(2));
    } else {
      setEstimatedCO2(null);
    }
  }, [form.subCategory, form.value]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subCategory) return toast.error('Please select a sub-category.');
    setSaving(true);
    try {
      const payload = { ...form, unit: catData.unit };
      if (isEdit) {
        const res = await activitiesAPI.update(activity._id, payload);
        onSave(res.data.data, 'update');
        toast.success('Activity updated!');
      } else {
        const res = await activitiesAPI.create(payload);
        onSave(res.data.data, 'create');
        toast.success(`Logged! ${res.data.carbonEmission} kg CO₂ recorded.`);
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save activity.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content" style={{ maxWidth: '560px' }}>
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? 'Edit Activity' : 'Log New Activity'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Category selector */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
          {Object.entries(CATEGORIES).map(([key, cat]) => (
            <button key={key} onClick={() => setForm({ ...form, category: key, subCategory: '' })}
              style={{
                padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', border: 'none',
                background: form.category === key ? `${cat.color}22` : 'rgba(255,255,255,0.04)',
                color: form.category === key ? cat.color : 'var(--text-secondary)',
                fontSize: '0.82rem', fontWeight: form.category === key ? 600 : 400,
                outline: form.category === key ? `1px solid ${cat.color}44` : '1px solid transparent',
                transition: 'all 0.2s', fontFamily: 'var(--font-body)',
              }}>
              {cat.icon} {cat.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Sub-Category *</label>
              <select className="form-control" value={form.subCategory}
                onChange={e => setForm({ ...form, subCategory: e.target.value })} required>
                <option value="">Select type...</option>
                {Object.entries(subCats).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date</label>
              <input type="date" className="form-control" value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Amount ({catData.unit})</label>
            <input type="number" step="0.01" min="0" required className="form-control"
              placeholder={catData.placeholder} value={form.value}
              onChange={e => setForm({ ...form, value: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Description (optional)</label>
            <input type="text" className="form-control" placeholder="Brief description..."
              value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Notes (optional)</label>
            <textarea className="form-control" rows={2} placeholder="Any additional notes..."
              value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
              style={{ resize: 'vertical' }} />
          </div>

          {/* CO2 Preview */}
          {estimatedCO2 && (
            <div style={{
              padding: '14px 16px', borderRadius: '12px', marginBottom: '20px',
              background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>Estimated CO₂ emission:</span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700, color: parseFloat(estimatedCO2) > 50 ? 'var(--accent-coral)' : parseFloat(estimatedCO2) > 20 ? 'var(--accent-gold)' : 'var(--accent-green)' }}>
                {estimatedCO2} <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-body)', fontWeight: 400 }}>kg CO₂</span>
              </span>
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Update Activity' : 'Log Activity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Activities() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editActivity, setEditActivity] = useState(null);
  const [filters, setFilters] = useState({ category: 'all', page: 1 });
  const [pagination, setPagination] = useState({});
  const [summary, setSummary] = useState(null);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 15, ...filters };
      const [actRes, sumRes] = await Promise.all([
        activitiesAPI.getAll(params),
        activitiesAPI.getSummary(),
      ]);
      setActivities(actRes.data.data);
      setPagination(actRes.data.pagination);
      setSummary(sumRes.data.data);
    } catch (e) { toast.error('Failed to load activities.'); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { loadActivities(); }, [loadActivities]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this activity?')) return;
    try {
      await activitiesAPI.delete(id);
      toast.success('Activity deleted.');
      setActivities(prev => prev.filter(a => a._id !== id));
    } catch { toast.error('Failed to delete.'); }
  };

  const handleSave = (saved, type) => {
    if (type === 'create') {
      setActivities(prev => [saved, ...prev]);
    } else {
      setActivities(prev => prev.map(a => a._id === saved._id ? saved : a));
    }
  };

  const CATEGORY_COLORS = { transport: '#60a5fa', energy: '#f59e0b', food: '#34d399', shopping: '#a78bfa', waste: '#f87171', other: '#9ca3af' };
  const CATEGORY_ICONS = { transport: '🚗', energy: '⚡', food: '🍽️', shopping: '🛍️', waste: '♻️', other: '📦' };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="page-title">Activities</h1>
          <p className="page-subtitle">Track and manage your carbon-generating activities</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditActivity(null); setModalOpen(true); }}>
          + Log Activity
        </button>
      </div>

      {/* Summary strip */}
      {summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
          {[
            { label: 'This Month', value: `${summary.monthly?.total?.toFixed(1) || 0} kg`, sub: `${summary.monthly?.count || 0} activities`, color: 'var(--accent-green)' },
            { label: 'This Week', value: `${summary.weekly?.total?.toFixed(1) || 0} kg`, sub: `${summary.weekly?.count || 0} activities`, color: 'var(--accent-blue)' },
            { label: 'Top Category', value: summary.categoryBreakdown?.[0]?._id || '—', sub: `${summary.categoryBreakdown?.[0]?.total?.toFixed(1) || 0} kg CO₂`, color: 'var(--accent-gold)' },
          ].map((s, i) => (
            <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '18px 20px' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>{s.label}</div>
              <div style={{ fontSize: '1.4rem', fontFamily: 'var(--font-display)', fontWeight: 700, color: s.color, textTransform: 'capitalize' }}>{s.value}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '3px' }}>{s.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filter bar */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {['all', 'transport', 'energy', 'food', 'shopping', 'waste', 'other'].map(cat => (
          <button key={cat} onClick={() => setFilters({ ...filters, category: cat, page: 1 })}
            style={{
              padding: '6px 14px', borderRadius: '8px', cursor: 'pointer',
              background: filters.category === cat ? 'var(--accent-green-dim)' : 'var(--bg-card)',
              color: filters.category === cat ? 'var(--accent-green)' : 'var(--text-secondary)',
              border: filters.category === cat ? '1px solid var(--border-bright)' : '1px solid var(--border)',
              fontSize: '0.84rem', fontWeight: filters.category === cat ? 600 : 400,
              fontFamily: 'var(--font-body)', transition: 'all 0.2s', textTransform: 'capitalize',
            }}>
            {cat === 'all' ? '🌐 All' : `${CATEGORY_ICONS[cat]} ${cat}`}
          </button>
        ))}
      </div>

      {/* Activities list */}
      <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
        {loading ? (
          <div className="loader"><div className="spinner" /></div>
        ) : activities.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🌱</div>
            <div className="empty-state-title">No activities found</div>
            <div className="empty-state-text">Start logging your daily activities to track your carbon footprint</div>
            <button className="btn btn-primary" onClick={() => setModalOpen(true)} style={{ marginTop: '16px' }}>Log First Activity</button>
          </div>
        ) : (
          <>
            <div style={{ padding: '0 20px', borderBottom: '1px solid var(--border)', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 80px', gap: '12px', alignItems: 'center' }}>
              {['Activity', 'Category', 'Amount', 'CO₂ (kg)', 'Actions'].map(h => (
                <div key={h} style={{ padding: '12px 0', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</div>
              ))}
            </div>
            {activities.map((act, i) => (
              <div key={act._id} style={{
                padding: '14px 20px',
                display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 80px',
                gap: '12px', alignItems: 'center',
                borderBottom: i < activities.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                transition: 'background 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                    {act.subCategory.replace(/_/g, ' ')}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {format(new Date(act.date), 'MMM d, yyyy')}
                    {act.description ? ` · ${act.description}` : ''}
                  </div>
                </div>
                <div>
                  <span style={{
                    padding: '3px 10px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 600, textTransform: 'capitalize',
                    background: `${CATEGORY_COLORS[act.category]}18`,
                    color: CATEGORY_COLORS[act.category],
                  }}>
                    {CATEGORY_ICONS[act.category]} {act.category}
                  </span>
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {act.value} {act.unit}
                </div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: act.carbonEmission > 50 ? 'var(--accent-coral)' : act.carbonEmission > 20 ? 'var(--accent-gold)' : 'var(--accent-green)', fontFamily: 'var(--font-mono)' }}>
                  {act.carbonEmission.toFixed(2)}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button onClick={() => { setEditActivity(act); setModalOpen(true); }}
                    style={{ padding: '5px 8px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.8rem', transition: 'all 0.2s', fontFamily: 'var(--font-body)' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-green)'; e.currentTarget.style.color = 'var(--accent-green)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>✏</button>
                  <button onClick={() => handleDelete(act._id)}
                    style={{ padding: '5px 8px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.8rem', transition: 'all 0.2s', fontFamily: 'var(--font-body)' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-coral)'; e.currentTarget.style.color = 'var(--accent-coral)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>🗑</button>
                </div>
              </div>
            ))}
            {pagination.pages > 1 && (
              <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'center', gap: '8px', borderTop: '1px solid var(--border)' }}>
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                  <button key={p} onClick={() => setFilters({ ...filters, page: p })}
                    style={{ width: '32px', height: '32px', borderRadius: '8px', border: '1px solid', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '0.85rem', transition: 'all 0.2s', background: filters.page === p ? 'var(--accent-green)' : 'transparent', color: filters.page === p ? '#040d1a' : 'var(--text-secondary)', borderColor: filters.page === p ? 'var(--accent-green)' : 'var(--border)' }}>
                    {p}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {modalOpen && (
        <ActivityModal
          activity={editActivity}
          onClose={() => { setModalOpen(false); setEditActivity(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
