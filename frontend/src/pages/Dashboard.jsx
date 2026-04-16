import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { dashboardAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

const CATEGORY_COLORS = {
  transport: '#60a5fa', energy: '#f59e0b', food: '#34d399',
  shopping: '#a78bfa', waste: '#f87171', other: '#9ca3af',
};

const CATEGORY_ICONS = {
  transport: '🚗', energy: '⚡', food: '🍽️', shopping: '🛍️', waste: '♻️', other: '📦',
};

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-bright)', borderRadius: '10px', padding: '10px 14px' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '4px' }}>{label}</p>
        <p style={{ color: 'var(--accent-green)', fontWeight: 600, fontSize: '0.95rem' }}>{payload[0]?.value?.toFixed(1)} kg CO₂</p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState(null);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [ovRes, trRes, inRes] = await Promise.all([
          dashboardAPI.getOverview(),
          dashboardAPI.getTrends(),
          dashboardAPI.getInsights(),
        ]);
        setOverview(ovRes.data.data);
        setTrends(trRes.data.data);
        setInsights(inRes.data.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return (
    <div className="page-container">
      <div className="loader" style={{ minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading your dashboard...</p>
        </div>
      </div>
    </div>
  );

  const s = overview?.summary || {};
  const monthlyTrend = (trends?.monthlyTrend || []).map(d => ({
    name: monthNames[(d._id.month - 1)],
    total: Math.round(d.total * 10) / 10,
  }));

  const pieData = (overview?.categoryBreakdown || []).map(c => ({
    name: c._id,
    value: Math.round(c.total * 10) / 10,
    color: CATEGORY_COLORS[c._id] || '#9ca3af',
  }));

  const targetPct = Math.min(100, s.targetProgress || 0);
  const isOverTarget = targetPct >= 90;

  return (
    <div className="page-container animate-fade-in">
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '6px' }}>
            {format(new Date(), 'EEEE, MMMM d yyyy')}
          </div>
          <h1 className="page-title">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},{' '}
            <span style={{ color: 'var(--accent-green)' }}>{user?.name?.split(' ')[0]}</span> 🌿
          </h1>
          <p className="page-subtitle">Here's your carbon footprint overview</p>
        </div>
        <Link to="/activities" className="btn btn-primary">
          + Log Activity
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid-4" style={{ marginBottom: '28px' }}>
        {[
          {
            label: 'This Month', value: s.monthlyEmission?.toFixed(1) || '0', unit: 'kg CO₂',
            icon: '📊', iconClass: 'green',
            change: s.monthlyChange,
            changeLabel: s.monthlyChange >= 0 ? `+${s.monthlyChange?.toFixed(1)}% vs last month` : `${s.monthlyChange?.toFixed(1)}% vs last month`,
            changeType: s.monthlyChange < 0 ? 'positive' : s.monthlyChange > 15 ? 'negative' : 'neutral',
          },
          {
            label: 'Monthly Target', value: s.monthlyTarget || '200', unit: 'kg CO₂',
            icon: '🎯', iconClass: 'gold',
            extra: (
              <div style={{ marginTop: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{targetPct}% used</span>
                  <span style={{ fontSize: '0.76rem', color: isOverTarget ? 'var(--accent-coral)' : 'var(--accent-green)' }}>
                    {(s.monthlyTarget - s.monthlyEmission)?.toFixed(0)} kg left
                  </span>
                </div>
                <div className="progress-bar">
                  <div className={`progress-fill ${targetPct >= 90 ? 'danger' : targetPct >= 70 ? 'warning' : ''}`} style={{ width: `${targetPct}%` }} />
                </div>
              </div>
            ),
          },
          {
            label: 'This Year', value: (s.yearlyEmission / 1000)?.toFixed(2) || '0', unit: 't CO₂',
            icon: '📅', iconClass: 'blue',
            change: null,
            changeLabel: `${s.totalActivities || 0} total activities`,
            changeType: 'neutral',
          },
          {
            label: 'vs Global Avg', value: s.comparisonToAverage >= 0 ? `+${s.comparisonToAverage}` : s.comparisonToAverage, unit: '%',
            icon: '🌍', iconClass: s.comparisonToAverage < 0 ? 'green' : 'red',
            changeLabel: s.comparisonToAverage < 0 ? 'Below global average 🎉' : 'Above global average',
            changeType: s.comparisonToAverage < 0 ? 'positive' : 'negative',
          },
        ].map((stat, i) => (
          <div key={i} className="stat-card" style={{ animationDelay: `${i * 0.08}s` }}>
            <div className={`stat-icon ${stat.iconClass}`}>{stat.icon}</div>
            <div className="stat-label">{stat.label}</div>
            <div>
              <span className="stat-value">{stat.value}</span>
              <span className="stat-unit">{stat.unit}</span>
            </div>
            {stat.changeLabel && (
              <div className={`stat-change ${stat.changeType}`}>
                {stat.changeType === 'positive' ? '↓' : stat.changeType === 'negative' ? '↑' : '·'} {stat.changeLabel}
              </div>
            )}
            {stat.extra}
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px', marginBottom: '24px' }}>
        {/* Area chart - monthly trend */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', marginBottom: '4px' }}>Emission Trend</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Past 12 months • kg CO₂</p>
            </div>
            <span className="badge badge-green">Monthly</span>
          </div>
          {monthlyTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthlyTrend}>
                <defs>
                  <linearGradient id="greenGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.08)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="total" stroke="#10b981" strokeWidth={2.5} fill="url(#greenGrad)" dot={{ fill: '#10b981', r: 3 }} activeDot={{ r: 5, fill: '#34d399' }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: '40px' }}>
              <div className="empty-state-icon">📈</div>
              <div className="empty-state-title">No data yet</div>
              <div className="empty-state-text">Start logging activities to see your trend</div>
            </div>
          )}
        </div>

        {/* Pie chart - category breakdown */}
        <div className="card">
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', marginBottom: '4px' }}>By Category</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>This month</p>
          </div>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} opacity={0.85} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v} kg CO₂`, '']} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-bright)', borderRadius: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
                {pieData.slice(0, 4).map((d, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: d.color, flexShrink: 0 }} />
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{CATEGORY_ICONS[d.name]} {d.name}</span>
                    </div>
                    <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>{d.value} kg</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ padding: '30px' }}>
              <div className="empty-state-icon">🥧</div>
              <div className="empty-state-title" style={{ fontSize: '1rem' }}>No data</div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom row: Recent Activities + Insights + Streak */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '20px' }}>
        {/* Recent activities */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>Recent Activities</h3>
            <Link to="/activities" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          {(overview?.recentActivities || []).length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {overview.recentActivities.map((act, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '10px 12px', borderRadius: '10px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid rgba(255,255,255,0.04)',
                  transition: 'all 0.2s',
                }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '8px', flexShrink: 0,
                    background: `${CATEGORY_COLORS[act.category]}18`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1rem',
                  }}>{CATEGORY_ICONS[act.category]}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {act.subCategory.replace(/_/g, ' ')}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {format(new Date(act.date), 'MMM d')} · {act.value} {act.unit}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 600, color: act.carbonEmission > 50 ? 'var(--accent-coral)' : act.carbonEmission > 20 ? 'var(--accent-gold)' : 'var(--accent-green)', flexShrink: 0 }}>
                    {act.carbonEmission.toFixed(1)} kg
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🌱</div>
              <div className="empty-state-title">No activities yet</div>
              <Link to="/activities" className="btn btn-primary btn-sm" style={{ marginTop: '12px' }}>Log your first activity</Link>
            </div>
          )}
        </div>

        {/* Insights + Streak */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Streak card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(245,158,11,0.04))',
            border: '1px solid rgba(245,158,11,0.2)', borderRadius: '16px', padding: '20px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ fontSize: '2.5rem' }}>🔥</div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700, color: 'var(--accent-gold)', lineHeight: 1 }}>{s.streak || 0}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Day Tracking Streak</div>
              </div>
            </div>
            <div style={{ marginTop: '12px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {s.streak >= 7 ? '🏆 Amazing consistency! Keep it going!' : s.streak >= 3 ? '👏 Great work! Building good habits.' : 'Log activities daily to build your streak.'}
            </div>
          </div>

          {/* Insights */}
          <div className="card" style={{ flex: 1 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', marginBottom: '14px' }}>AI Insights</h3>
            {insights.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {insights.slice(0, 2).map((ins, i) => (
                  <div key={i} style={{
                    padding: '12px',
                    borderRadius: '10px',
                    background: ins.type === 'success' ? 'rgba(16,185,129,0.06)' : ins.type === 'danger' ? 'rgba(248,113,113,0.06)' : ins.type === 'warning' ? 'rgba(245,158,11,0.06)' : 'rgba(96,165,250,0.06)',
                    border: `1px solid ${ins.type === 'success' ? 'rgba(16,185,129,0.15)' : ins.type === 'danger' ? 'rgba(248,113,113,0.15)' : ins.type === 'warning' ? 'rgba(245,158,11,0.15)' : 'rgba(96,165,250,0.15)'}`,
                  }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: ins.type === 'success' ? 'var(--accent-green)' : ins.type === 'danger' ? 'var(--accent-coral)' : ins.type === 'warning' ? 'var(--accent-gold)' : 'var(--accent-blue)', marginBottom: '4px' }}>{ins.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{ins.action}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '20px' }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>💡</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Insights will appear as you track activities.</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
