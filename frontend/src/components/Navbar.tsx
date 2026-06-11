'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import { Ticket, LogOut, User as UserIcon, ShieldAlert, History } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="glass-panel" style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      borderRadius: '0 0 16px 16px',
      borderTop: 'none',
      borderLeft: 'none',
      borderRight: 'none',
      background: 'rgba(10, 10, 12, 0.85)',
      padding: '16px 32px',
      margin: '0 0 24px 0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Ticket size={28} color="var(--primary)" style={{ filter: 'drop-shadow(0 0 8px var(--primary))' }} />
        <Link href="/">
          <span className="gradient-text" style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '0.5px', cursor: 'pointer' }}>
            BookMyShow <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: '4px', marginLeft: '4px' }}>RT</span>
          </span>
        </Link>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        <Link href="/" style={{ fontSize: '15px', color: 'var(--text-secondary)', transition: 'var(--transition-smooth)', fontWeight: 500 }} className="nav-link">
          Movies
        </Link>

        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <Link href="/history" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '15px', color: 'var(--text-secondary)' }}>
              <History size={16} />
              <span>History</span>
            </Link>

            {user.role === 'ADMIN' && (
              <Link href="/admin" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '15px', color: '#fbbf24', fontWeight: 600 }}>
                <ShieldAlert size={16} />
                <span>Admin Console</span>
              </Link>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(255,255,255,0.04)', padding: '6px 12px', borderRadius: '30px', border: '1px solid var(--border-glass)' }}>
              <UserIcon size={16} color="var(--primary)" />
              <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{user.name.split(' ')[0]}</span>
            </div>

            <button 
              onClick={logout} 
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '15px',
                transition: 'var(--transition-smooth)'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--primary)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link href="/login">
              <span style={{ fontSize: '15px', color: 'var(--text-primary)', fontWeight: 500, padding: '8px 16px', cursor: 'pointer' }}>Sign In</span>
            </Link>
            <Link href="/register">
              <button className="gradient-button" style={{ padding: '8px 20px', borderRadius: '30px', fontSize: '14px' }}>
                Sign Up
              </button>
            </Link>
          </div>
        )}
      </div>

      <style jsx global>{`
        .nav-link:hover {
          color: var(--primary) !important;
        }
      `}</style>
    </nav>
  );
}
