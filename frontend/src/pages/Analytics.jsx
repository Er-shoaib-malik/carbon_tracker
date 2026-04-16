import React, { useState, useEffect } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, LineChart, Line, Legend
} from 'recharts';
import { dashboardAPI } from '../utils/api';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CAT_COLORS = { transport: '#60a5fa', energy: '#f59e0b', food: '#34d399', shopping: '#a78bfa', waste: '#f87171', other: '#9ca3af' };

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-bright)', borderRadius: '12px', padding: '12px 16px', boxShadow: 'var(--shadow-md)' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: '8px', fontWeight: 600 }}>{label}</p>
      {payload.map((p, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: p.color }} />
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{p.name}:</span>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: p.color }}>{Number(p.value).toFixed(1)} kg</span>
        </div>
      ))}
    </div>
  );
};

export default function Analytics() {
  const [trends, setTrends] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    Promise.all([dashboardAPI.getTrends(), dashboardAPI.getOverview()])
      .then(([tRes, oRes]) => {
        setTrends(tRes.data.data);
        setOverview(oRes.data.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="page-container"><div className="loader" style={{ minHeight: '60vh' }}><div className="spinner" /></div></div>
  );

  // Process monthly trend data
  const monthlyData = (trends?.monthlyTrend || []).map(d => ({
    name: MONTHS[d._id.month - 1],
    total: Math.round(d.total * 10) / 10,
    count: d.count,
  }));

  // Process category trend - pivot by month
  const allCategories = ['transport', 'energy', 'food', 'shopping', 'waste', 'other'];
  const categoryTrendMap = {};
  (trends?.categoryTrend || []).forEach(d => {
    const key = `${MONTHS[d._id.month - 1]}-${d._id.year}`;
    if (!categoryTrendMap[key]) categoryTrendMap[key] = { name: MONTHS[d._id.month - 1] };
    categoryTrendMap[key][d._id.category] = Math.round(d.total * 10) / 10;
  });
  const categoryTrendData = Object.values(categoryTrendMap);

  // Daily data for this month
  const dailyData = (trends?.dailyTrend || []).map(d => ({
    name: `Day ${d._id}`,
    total: Math.round(d.total * 10) / 10,
  }));

  // Category breakdown for current month
  const catBreakdown = overview?.categoryBreakdown || [];
  const totalMonthly = catBreakdown.reduce((sum, c) => sum + c.total, 0);

  // Radar chart data
  const radarData = allCategories.map(cat => {
    const found = catBreakdown.find(c => c._id === cat);
    return { category: cat.charAt(0).toUpperCase() + cat.slice(1), value: found ? Math.round(found.total) : 0 };
  });

  // Global comparisons (approximate global averages per month kg CO2)
  const avgData = [
    { category: 'Transport', yours: catBreakdown.find(c => c._id === 'transport')?.total?.toFixed(1) || 0, global: 180 },
    { category: 'Energy', yours: catBreakdown.find(c => c._id === 'energy')?.total?.toFixed(1) || 0, global: 150 },
    { category: 'Food', yours: catBreakdown.find(c => c._id === 'food')?.total?.toFixed(1) || 0, global: 200 },
    { category: 'Shopping', yours: catBreakdown.find(c => c._id === 'shopping')?.total?.toFixed(1) || 0, global: 120 },
    { category: 'Waste', yours: catBreakdown.find(c => c._id === 'waste')?.total?.toFixed(1) || 0, global: 80 },
  ];

  const tabs = [
    { id: 'overview', label: '📊 Overview' },
    { id: 'trends', label: '📈 Trends' },
    { id: 'categories', label: '🥧 Categories' },
    { id: 'comparison', label: '🌍 Comparison' },
  ];

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Analytics</h1>
        <p className="page-subtitle">Deep dive into your carbon emission patterns</p>
      </div>

      {/* Tab navigation */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '28px', background: 'var(--bg-secondary)', padding: '4px', borderRadius: '12px', width: 'fit-content', border: '1px solid var(--border)' }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '8px 16px', borderRadius: '9px', border: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-body)', fontSize: '0.85rem', fontWeight: 500,
              background: activeTab === tab.id ? 'var(--bg-card)' : 'transparent',
              color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              boxShadow: activeTab === tab.id ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.2s',
            }}>{tab.label}</button>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Top stats */}
          <div className="grid-4">
            {[
              { label: 'Total Emissions', value: overview?.summary?.totalEmission?.toFixed(1), unit: 'kg CO₂', icon: '🌱', color: 'var(--accent-green)' },
              { label: 'Monthly Average', value: ((overview?.summary?.yearlyEmission || 0) / 12).toFixed(1), unit: 'kg CO₂/mo', icon: '📅', color: 'var(--accent-blue)' },
              { label: 'Total Activities', value: overview?.summary?.totalActivities || 0, unit: 'logged', icon: '📝', color: 'var(--accent-gold)' },
              { label: 'Best Category', value: catBreakdown.length ? catBreakdown[catBreakdown.length - 1]?._id : '—', unit: 'lowest emissions', icon: '🏆', color: 'var(--accent-green)', capitalize: true },
            ].map((s, i) => (
              <div key={i} className="stat-card">
                <div style={{ fontSize: '1.8rem', marginBottom: '10px' }}>{s.icon}</div>
                <div className="stat-label">{s.label}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 700, color: s.color, textTransform: s.capitalize ? 'capitalize' : 'none' }}>{s.value}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>{s.unit}</div>
              </div>
            ))}
          </div>

          {/* Monthly trend overview */}
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '20px' }}>Monthly Emissions (12 months)</h3>
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={monthlyData}>
                  <defs>
                    <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.8} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0.3} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.07)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="total" fill="url(#barGrad)" radius={[6, 6, 0, 0]} name="Total" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state"><div className="empty-state-icon">📊</div><div className="empty-state-title">No data yet</div></div>
            )}
          </div>

          {/* Daily this month */}
          {dailyData.length > 0 && (
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '20px' }}>Daily Emissions — This Month</h3>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={dailyData}>
                  <defs>
                    <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,158,11,0.07)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="total" stroke="#f59e0b" strokeWidth={2} fill="url(#dailyGrad)" name="Daily Total" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Trends tab */}
      {activeTab === 'trends' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '20px' }}>Category Trends Over Time</h3>
            {categoryTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={categoryTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }} />
                  {allCategories.map(cat => (
                    <Line key={cat} type="monotone" dataKey={cat} stroke={CAT_COLORS[cat]} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} connectNulls />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state"><div className="empty-state-icon">📈</div><div className="empty-state-title">Not enough data</div><div className="empty-state-text">Log activities across multiple months to see trends</div></div>
            )}
          </div>
        </div>
      )}

      {/* Categories tab */}
      {activeTab === 'categories' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {/* Radar chart */}
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '20px' }}>Category Radar</h3>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="category" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <Radar name="Emissions" dataKey="value" stroke="#10b981" fill="#10b981" fillOpacity={0.15} strokeWidth={2} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-bright)', borderRadius: '10px' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Category breakdown table */}
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '20px' }}>This Month Breakdown</h3>
            {catBreakdown.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {catBreakdown.map((cat, i) => {
                  const pct = totalMonthly > 0 ? (cat.total / totalMonthly * 100).toFixed(1) : 0;
                  return (
                    <div key={i}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', textTransform: 'capitalize', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: CAT_COLORS[cat._id], display: 'inline-block' }} />
                          {cat._id}
                        </span>
                        <div style={{ display: 'flex', gap: '12px' }}>
                          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{pct}%</span>
                          <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{cat.total.toFixed(1)} kg</span>
                        </div>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${pct}%`, background: CAT_COLORS[cat._id] }} />
                      </div>
                    </div>
                  );
                })}
                <div style={{ marginTop: '8px', paddingTop: '12px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Total</span>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-green)' }}>{totalMonthly.toFixed(1)} kg CO₂</span>
                </div>
              </div>
            ) : (
              <div className="empty-state"><div className="empty-state-icon">📊</div><div className="empty-state-title">No data</div></div>
            )}
          </div>
        </div>
      )}

      {/* Comparison tab */}
      {activeTab === 'comparison' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Your Emissions vs Global Average</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '24px' }}>Monthly kg CO₂ comparison by category</p>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={avgData} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="category" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }} />
                <Bar dataKey="yours" name="Yours" fill="#10b981" radius={[4, 4, 0, 0]} opacity={0.85} />
                <Bar dataKey="global" name="Global Avg" fill="#4a6b65" radius={[4, 4, 0, 0]} opacity={0.6} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Context cards */}
          <div className="grid-3">
            {[
              { icon: '🌍', label: 'Global Average', value: '800 kg/mo', sub: 'Per person, worldwide' },
              { icon: '🇬🇧', label: 'UK Average', value: '450 kg/mo', sub: 'Per person, UK' },
              { icon: '🎯', label: '1.5°C Target', value: '208 kg/mo', sub: 'Paris Agreement goal' },
            ].map((s, i) => (
              <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', marginBottom: '8px' }}>{s.icon}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>{s.label}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)' }}>{s.value}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>{s.sub}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
