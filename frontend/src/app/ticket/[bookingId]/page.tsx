'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '../../../utils/api';
import { Check, Calendar, MapPin, Film, Printer, Home } from 'lucide-react';

interface TicketDetails {
  bookingId: string;
  movieTitle: string;
  moviePoster: string;
  theatreName: string;
  screenName: string;
  seats: string;
  startTime: string;
  totalAmount: number;
}

export default function TicketPage() {
  const { bookingId } = useParams();
  const router = useRouter();
  const [ticket, setTicket] = useState<TicketDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (bookingId) {
      fetchTicket();
    }
  }, [bookingId]);

  const fetchTicket = async () => {
    try {
      const history = await apiFetch('/api/bookings/history');
      const currentBooking = history.find((b: any) => b.booking_id === bookingId);

      if (!currentBooking) {
        throw new Error('Ticket not found.');
      }

      setTicket({
        bookingId: currentBooking.booking_id,
        movieTitle: currentBooking.movie_title,
        moviePoster: currentBooking.movie_poster,
        theatreName: currentBooking.theatre_name,
        screenName: currentBooking.screen_name,
        seats: currentBooking.seats,
        startTime: currentBooking.start_time,
        totalAmount: parseFloat(currentBooking.total_amount),
      });
    } catch (err) {
      console.error('Error fetching ticket details:', err);
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', fontSize: '16px', color: 'var(--text-secondary)' }}>
        Generating secure ticket...
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Ticket not found.
      </div>
    );
  }

  const timeString = new Date(ticket.startTime).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const dateString = new Date(ticket.startTime).toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="animate-slideup" style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '640px', margin: '20px auto', alignItems: 'center' }}>
      
      {/* 1. Ticket Confirmation Header Badge */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', textAlign: 'center' }}>
        <div style={{
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          background: 'rgba(16, 185, 129, 0.15)',
          border: '2px solid var(--accent-selected)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 20px rgba(16, 185, 129, 0.3)',
          marginBottom: '8px'
        }}>
          <Check size={28} color="var(--accent-selected)" />
        </div>
        <h1 style={{ fontSize: '26px', fontWeight: 800, color: '#fff' }}>Booking Confirmed!</h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Your seat locks are permanent. Enjoy the movie!</p>
      </div>

      {/* 2. Stylized Movie Ticket Card Layout */}
      <div 
        className="glass-panel ticket-card" 
        style={{
          width: '100%',
          overflow: 'hidden',
          borderRadius: '24px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: 'var(--shadow-glow)',
          background: 'rgba(18, 18, 23, 0.85)'
        }}
      >
        {/* Poster & Header */}
        <div style={{
          display: 'flex',
          gap: '20px',
          padding: '28px',
          borderBottom: '1px dashed rgba(255,255,255,0.08)',
          background: 'linear-gradient(180deg, rgba(248, 68, 100, 0.05) 0%, rgba(0,0,0,0) 100%)'
        }}>
          <img 
            src={ticket.moviePoster} 
            alt={ticket.movieTitle}
            style={{ width: '80px', height: '110px', objectFit: 'cover', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', justifyContent: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              E-Ticket Voucher
            </span>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>{ticket.movieTitle}</h2>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>ID: {ticket.bookingId.substring(0, 8).toUpperCase()}</span>
          </div>
        </div>

        {/* Detailed Metadata Grid */}
        <div style={{
          padding: '28px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '24px',
          borderBottom: '1px dashed rgba(255,255,255,0.08)'
        }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
            <Calendar size={18} color="var(--primary)" style={{ marginTop: '2px' }} />
            <div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Date & Time</span>
              <span style={{ fontSize: '14px', color: '#fff', fontWeight: 600 }}>{dateString}</span>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>{timeString}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
            <MapPin size={18} color="var(--primary)" style={{ marginTop: '2px' }} />
            <div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Theatre</span>
              <span style={{ fontSize: '14px', color: '#fff', fontWeight: 600 }}>{ticket.theatreName}</span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>{ticket.screenName}</span>
            </div>
          </div>

          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Seats reserved</span>
            <span style={{ fontSize: '18px', color: 'var(--accent-selected)', fontWeight: 800 }}>{ticket.seats}</span>
          </div>

          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Amount Paid</span>
            <span style={{ fontSize: '18px', color: '#fff', fontWeight: 800 }}>₹{ticket.totalAmount.toFixed(2)}</span>
          </div>
        </div>

        {/* Premium SVG QR Code Scanner */}
        <div style={{
          padding: '28px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
          background: 'rgba(255, 255, 255, 0.01)'
        }}>
          {/* Custom Stylized QR Code using SVG grid pattern */}
          <div style={{
            width: '140px',
            height: '140px',
            background: '#fff',
            padding: '10px',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <svg width="120" height="120" viewBox="0 0 29 29" style={{ shapeRendering: 'crispEdges' }}>
              {/* Draw classic three finder patterns on corners */}
              {/* Top-Left */}
              <rect x="0" y="0" width="7" height="7" fill="#000" />
              <rect x="1" y="1" width="5" height="5" fill="#fff" />
              <rect x="2" y="2" width="3" height="3" fill="#000" />
              
              {/* Top-Right */}
              <rect x="22" y="0" width="7" height="7" fill="#000" />
              <rect x="23" y="1" width="5" height="5" fill="#fff" />
              <rect x="24" y="2" width="3" height="3" fill="#000" />

              {/* Bottom-Left */}
              <rect x="0" y="22" width="7" height="7" fill="#000" />
              <rect x="1" y="23" width="5" height="5" fill="#fff" />
              <rect x="2" y="24" width="3" height="3" fill="#000" />

              {/* Draw random pixel dots to simulate complex data blocks */}
              <rect x="9" y="1" width="2" height="1" fill="#000" /><rect x="14" y="0" width="1" height="2" fill="#000" />
              <rect x="18" y="2" width="3" height="1" fill="#000" /><rect x="10" y="4" width="1" height="3" fill="#000" />
              <rect x="15" y="5" width="2" height="2" fill="#000" /><rect x="20" y="6" width="1" height="1" fill="#000" />
              <rect x="8" y="10" width="4" height="2" fill="#000" /><rect x="13" y="9" width="2" height="4" fill="#000" />
              <rect x="17" y="10" width="3" height="1" fill="#000" /><rect x="21" y="8" width="4" height="2" fill="#000" />
              <rect x="9" y="15" width="1" height="3" fill="#000" /><rect x="12" y="17" width="3" height="2" fill="#000" />
              <rect x="16" y="15" width="2" height="3" fill="#000" /><rect x="23" y="14" width="2" height="1" fill="#000" />
              <rect x="26" y="16" width="3" height="2" fill="#000" /><rect x="9" y="24" width="2" height="2" fill="#000" />
              <rect x="14" y="22" width="3" height="1" fill="#000" /><rect x="19" y="25" width="2" height="3" fill="#000" />
              <rect x="24" y="23" width="4" height="1" fill="#000" /><rect x="15" y="27" width="3" height="2" fill="#000" />
            </svg>
          </div>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>Scan QR Code at Theatre Gates</span>
        </div>
      </div>

      {/* 3. Action Buttons */}
      <div style={{ display: 'flex', gap: '16px', width: '100%' }}>
        <button 
          onClick={handlePrint}
          style={{
            flex: 1,
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid var(--border-glass)',
            color: '#fff',
            fontWeight: 600,
            padding: '12px',
            borderRadius: '30px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'var(--transition-smooth)'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)')}
        >
          <Printer size={16} />
          <span>Print Ticket</span>
        </button>

        <button 
          onClick={() => router.push('/')}
          className="gradient-button"
          style={{
            flex: 1,
            padding: '12px',
            borderRadius: '30px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
        >
          <Home size={16} />
          <span>Home</span>
        </button>
      </div>

      <style jsx global>{`
        @media print {
          body {
            background: #fff !important;
            color: #000 !important;
          }
          nav, button {
            display: none !important;
          }
          .ticket-card {
            border: 2px solid #000 !important;
            box-shadow: none !important;
            background: #fff !important;
            color: #000 !important;
          }
          span, h1, h2, h3 {
            color: #000 !important;
          }
        }
      `}</style>
    </div>
  );
}
