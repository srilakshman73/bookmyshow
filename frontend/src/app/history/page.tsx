'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../utils/api';
import { Ticket, Calendar, Film, DollarSign } from 'lucide-react';

interface BookingRecord {
  booking_id: string;
  total_amount: string;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'EXPIRED';
  created_at: string;
  start_time: string;
  movie_title: string;
  movie_poster: string;
  theatre_name: string;
  screen_name: string;
  seats: string;
}

export default function HistoryPage() {
  const [history, setHistory] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const data = await apiFetch('/api/bookings/history');
      setHistory(data);
    } catch (err) {
      console.error('Error loading booking logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusStyle = (status: BookingRecord['status']) => {
    switch (status) {
      case 'CONFIRMED':
        return { color: 'var(--accent-selected)', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)' };
      case 'PENDING':
        return { color: 'var(--accent-vip)', background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)' };
      case 'EXPIRED':
        return { color: 'var(--text-muted)', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-glass)' };
      default:
        return { color: 'var(--primary)', background: 'rgba(248, 68, 100, 0.1)', border: '1px solid rgba(248, 68, 100, 0.2)' };
    }
  };

  return (
    <div className="animate-slideup" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Ticket size={24} color="var(--primary)" />
        <h1 style={{ fontSize: '26px', fontWeight: 800, color: '#fff' }}>Your Bookings</h1>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '150px', color: 'var(--text-secondary)' }}>
          Loading your ticket history...
        </div>
      ) : history.length === 0 ? (
        <div className="glass-panel" style={{ padding: '64px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <p style={{ fontSize: '16px', marginBottom: '20px' }}>You haven&apos;t booked any tickets yet.</p>
          <Link href="/">
            <button className="gradient-button" style={{ padding: '10px 24px', borderRadius: '30px' }}>
              Explore Movies
            </button>
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {history.map((record) => {
            const timeString = new Date(record.start_time).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit'
            });
            const dateString = new Date(record.start_time).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            });

            const statusStyle = getStatusStyle(record.status);

            return (
              <div 
                key={record.booking_id} 
                className="glass-panel animate-slideup"
                style={{
                  padding: '24px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '24px',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flex: '1 1 300px' }}>
                  <img 
                    src={record.movie_poster} 
                    alt={record.movie_title}
                    style={{ width: '56px', height: '80px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-glass)' }}
                  />
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#fff' }}>{record.movie_title}</h3>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{record.theatre_name} | {record.screen_name}</p>
                    
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginTop: '4px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--text-muted)' }}>
                        <Calendar size={13} />
                        <span>{dateString} at {timeString}</span>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Seats: <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{record.seats}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'right' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Paid Amount</span>
                    <span style={{ fontSize: '18px', fontWeight: 800, color: '#fff' }}>₹{parseFloat(record.total_amount).toFixed(2)}</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
                    {record.status === 'PENDING' ? (
                      <Link href={`/payment/${record.booking_id}`} style={{ textDecoration: 'none' }}>
                        <span 
                          style={{
                            padding: '4px 12px',
                            borderRadius: '30px',
                            fontSize: '11px',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            cursor: 'pointer',
                            display: 'inline-block',
                            transition: 'all 0.2s ease',
                            ...statusStyle
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'scale(1.05)';
                            e.currentTarget.style.boxShadow = '0 0 10px rgba(245, 158, 11, 0.3)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'scale(1)';
                            e.currentTarget.style.boxShadow = 'none';
                          }}
                        >
                          {record.status}
                        </span>
                      </Link>
                    ) : (
                      <span style={{
                        padding: '4px 12px',
                        borderRadius: '30px',
                        fontSize: '11px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        ...statusStyle
                      }}>
                        {record.status}
                      </span>
                    )}

                    {record.status === 'CONFIRMED' && (
                      <Link href={`/ticket/${record.booking_id}`} style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600, textDecoration: 'underline' }}>
                        View Voucher
                      </Link>
                    )}

                    {record.status === 'PENDING' && (
                      <Link href={`/payment/${record.booking_id}`} style={{ fontSize: '12px', color: 'var(--accent-vip)', fontWeight: 600, textDecoration: 'underline' }}>
                        Complete Payment
                      </Link>
                    )}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
