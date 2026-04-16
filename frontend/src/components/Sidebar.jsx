import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { path: '/', label: 'Dashboard', icon: '⬡', exact: true },
  { path: '/activities', label: 'Activities', icon: '◎' },
  { path: '/analytics', label: 'Analytics', icon: '◈' },
  { path: '/goals', label: 'Goals', icon: '◉' },
  { path: '/profile', label: 'Profile', icon: '◐' },
];

const categoryColors = {
  transport: '#60a5fa',
  energy: '#f59e0b',
  food: '#34d399',
  shopping: '#a78bfa',
  waste: '#f87171',
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <aside style={{
      position: 'fixed',
      left: 0, top: 0, bottom: 0,
      width: collapsed ? '72px' : '260px',
      background: 'linear-gradient(180deg, #081428 0%, #040d1a 100%)',
      borderRight: '1px solid rgba(16,185,129,0.1)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 100,
      transition: 'width 0.3s cubic-bezier(0.4,0,0.2,1)',
      overflow: 'hidden',
    }}>
      {/* Logo */}
      <div style={{ padding: collapsed ? '24px 16px' : '28px 24px', borderBottom: '1px solid rgba(16,185,129,0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '36px', height: '36px', flexShrink: 0,
            background: 'linear-gradient(135deg, #10b981, #059669)',
            borderRadius: '10px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.1rem', fontWeight: 700, color: '#040d1a',
            boxShadow: '0 4px 16px rgba(16,185,129,0.3)',
          }}>🌿</div>
          {!collapsed && (
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)', lineHeight: 1 }}>EcoTrack</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 3, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Carbon Tracker</div>
            </div>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 12px', overflowY: 'auto' }}>
        {!collapsed && (
          <div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '0 12px', marginBottom: '8px' }}>
            Navigation
          </div>
        )}
        {navItems.map(item => {
          const isActive = item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path);
          return (
            <NavLink key={item.path} to={item.path} style={{ display: 'block', marginBottom: '4px', textDecoration: 'none' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: collapsed ? '12px' : '12px 14px',
                borderRadius: '10px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                background: isActive ? 'rgba(16,185,129,0.12)' : 'transparent',
                border: isActive ? '1px solid rgba(16,185,129,0.25)' : '1px solid transparent',
                color: isActive ? 'var(--accent-green)' : 'var(--text-secondary)',
                transition: 'all 0.2s ease',
                cursor: 'pointer',
              }}
                onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = 'var(--text-primary)'; } }}
                onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)'; } }}
              >
                <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>{item.icon}</span>
                {!collapsed && <span style={{ fontWeight: isActive ? 600 : 400, fontSize: '0.92rem' }}>{item.label}</span>}
                {isActive && !collapsed && (
                  <div style={{ marginLeft: 'auto', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-green)', boxShadow: '0 0 8px var(--accent-green)' }} />
                )}
              </div>
            </NavLink>
          );
        })}

        {/* Quick stats */}
        {!collapsed && user && (
          <div style={{
            marginTop: '24px',
            padding: '16px',
            background: 'rgba(16,185,129,0.06)',
            border: '1px solid rgba(16,185,129,0.12)',
            borderRadius: '12px',
          }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px', fontWeight: 600 }}>Quick Stats</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>🔥 Streak</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-gold)' }}>{user.streak || 0} days</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>🎯 Target</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-green)' }}>{user.monthlyTarget} kg</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>🏅 Badges</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-blue)' }}>{user.badges?.length || 0}</span>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* User profile section */}
      <div style={{ padding: '12px', borderTop: '1px solid rgba(16,185,129,0.08)' }}>
        {/* Collapse button */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          style={{
            width: '100%', padding: '10px',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '10px',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-end',
            fontSize: '1rem',
            marginBottom: '8px',
            transition: 'all 0.2s ease',
          }}
        >
          {collapsed ? '→' : '←'}
        </button>
        {!collapsed && user ? (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '12px', borderRadius: '12px',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}>
            <div style={{
              width: '36px', height: '36px', flexShrink: 0,
              background: 'linear-gradient(135deg, #10b981, #059669)',
              borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.85rem', fontWeight: 700, color: '#040d1a',
            }}>{initials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</div>
            </div>
            <button
              onClick={logout}
              title="Logout"
              style={{
                background: 'transparent', border: 'none', color: 'var(--text-muted)',
                cursor: 'pointer', padding: '4px', fontSize: '1rem',
                borderRadius: '6px', transition: 'color 0.2s',
                flexShrink: 0,
              }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-coral)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
            >⏻</button>
          </div>
        ) : collapsed && (
          <button
            onClick={logout}
            title="Logout"
            style={{
              width: '100%', padding: '10px', background: 'transparent',
              border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px',
              color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem',
            }}
          >⏻</button>
        )}
      </div>
    </aside>
  );
}
