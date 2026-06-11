'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { apiFetch } from '../../utils/api';
import { BarChart, DollarSign, Ticket, Activity, ShieldAlert, Sparkles, RefreshCw } from 'lucide-react';

interface SummaryStats {
  ticketsSold: number;
  totalRevenue: number;
  activeMovies: number;
  upcomingShows: number;
  liveActiveUsers: number;
}

interface MovieRevenue {
  label: string;
  value: number;
}

interface BookingLog {
  id: string;
  user_name: string;
  movie_title: string;
  total_amount: string;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'EXPIRED';
  created_at: string;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const router = useRouter();

  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [movieRevenue, setMovieRevenue] = useState<MovieRevenue[]>([]);
  const [recentBookings, setRecentBookings] = useState<BookingLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [liveGlobalUsers, setLiveGlobalUsers] = useState<number>(0);

  useEffect(() => {
    // 1. Verify admin privilege
    if (!user) {
      router.push('/login');
      return;
    }
    if (user.role !== 'ADMIN') {
      router.push('/');
      return;
    }

    fetchAnalytics();
  }, [user]);

  useEffect(() => {
    if (!socket) return;

    // Listen to real-time administrative visitor count adjustments
    socket.on('admin_live_users_update', (payload: { globalCount: number }) => {
      setLiveGlobalUsers(payload.globalCount);
    });

    return () => {
      socket.off('admin_live_users_update');
    };
  }, [socket]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/bookings/admin/analytics');
      setStats(data.summary);
      setMovieRevenue(data.movieRevenue);
      setRecentBookings(data.recentBookings);
      setLiveGlobalUsers(data.summary.liveActiveUsers);
    } catch (err) {
      console.error('Error fetching admin metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !stats) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', fontSize: '16px', color: 'var(--text-secondary)' }}>
        Compiling analytics dashboard data...
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Failed to load analytical metrics.
      </div>
    );
  }

  // Calculate highest revenue to scale visual chart bars accurately
  const maxRevenue = Math.max(...movieRevenue.map((r) => r.value), 100);

  return (
    <div className="animate-slideup" style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
      
      {/* 1. Header Admin Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ShieldAlert size={28} color="#fbbf24" style={{ filter: 'drop-shadow(0 0 8px rgba(251,191,36,0.3))' }} />
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#fff' }}>Admin Analytics Dashboard</h1>
        </div>

        <button 
          onClick={fetchAnalytics}
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid var(--border-glass)',
            padding: '8px 16px',
            borderRadius: '20px',
            color: '#fff',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'var(--transition-smooth)'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
        >
          <RefreshCw size={14} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* 2. Glow Summary Counter Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: '24px'
      }}>
        
        {/* Total Revenue */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '8px', borderLeft: '4px solid var(--accent-selected)' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Total Revenue</span>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: '26px', fontWeight: 800, color: '#fff' }}>₹{stats.totalRevenue.toFixed(2)}</span>
            <DollarSign size={20} color="var(--accent-selected)" />
          </div>
        </div>

        {/* Tickets Sold */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '8px', borderLeft: '4px solid var(--accent-standard)' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Tickets Confirmed</span>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: '26px', fontWeight: 800, color: '#fff' }}>{stats.ticketsSold}</span>
            <Ticket size={20} color="var(--accent-standard)" />
          </div>
        </div>

        {/* Live Active Browsers */}
        <div 
          className="glass-panel" 
          style={{ 
            padding: '24px', 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '8px', 
            borderLeft: '4px solid var(--primary)',
            background: 'rgba(248, 68, 100, 0.02)',
            animation: 'pulseGlow 3s infinite'
          }}
        >
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Live Grid Browsers</span>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: '26px', fontWeight: 800, color: 'var(--primary)' }}>{liveGlobalUsers}</span>
            <Activity size={20} color="var(--primary)" />
          </div>
        </div>

        {/* Active Catalogs */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '8px', borderLeft: '4px solid var(--accent-vip)' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Active Listings</span>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: '26px', fontWeight: 800, color: '#fff' }}>{stats.activeMovies} Movies</span>
            <Sparkles size={20} color="var(--accent-vip)" />
          </div>
        </div>

      </div>

      {/* 3. Visual Charts & Recent Booking Columns */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        gap: '32px'
      }}>
        
        {/* A. Bar Chart Visual representation of Movie-by-Movie sales */}
        <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart size={20} color="var(--primary)" />
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#fff' }}>Revenue Distribution by Movie</h2>
          </div>

          {movieRevenue.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>No confirmed sales data to graph.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '12px' }}>
              {movieRevenue.map((row) => {
                const percentage = (row.value / maxRevenue) * 100;
                return (
                  <div key={row.label} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600 }}>
                      <span style={{ color: 'var(--text-primary)' }}>{row.label}</span>
                      <span style={{ color: 'var(--accent-selected)' }}>₹{row.value.toFixed(2)}</span>
                    </div>

                    {/* Bar graph block */}
                    <div style={{ width: '100%', height: '14px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', overflow: 'hidden' }}>
                      <div style={{
                        width: `${percentage}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, var(--primary) 0%, var(--accent-premium) 100%)',
                        borderRadius: '10px',
                        transition: 'width 1s ease-out'
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* B. Logs of Recent Reservation transactions */}
        <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#fff' }}>Recent Platform Bookings</h2>
          
          {recentBookings.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>No recent checkouts.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '320px', overflowY: 'auto' }}>
              {recentBookings.map((log) => {
                const date = new Date(log.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                const isConfirmed = log.status === 'CONFIRMED';
                const isPending = log.status === 'PENDING';

                return (
                  <div 
                    key={log.id} 
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 16px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-glass)'
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>{log.user_name}</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{log.movie_title}</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: isConfirmed ? 'var(--accent-selected)' : 'var(--text-secondary)' }}>
                        ₹{parseFloat(log.total_amount).toFixed(2)}
                      </span>
                      <span style={{
                        fontSize: '9px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: isConfirmed ? 'var(--accent-selected)' : isPending ? 'var(--accent-vip)' : 'var(--primary)'
                      }}>
                        {log.status} | {date}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
