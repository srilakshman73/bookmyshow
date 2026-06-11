'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSocket } from '../../../context/SocketContext';
import { useAuth } from '../../../context/AuthContext';
import { apiFetch } from '../../../utils/api';
import SeatGrid from '../../../components/SeatGrid';
import { Clock, Eye, AlertTriangle, ShieldCheck } from 'lucide-react';

interface Seat {
  id: string;
  row: string;
  number: number;
  type: 'STANDARD' | 'PREMIUM' | 'VIP';
  price: number;
  status: 'available' | 'locked' | 'booked';
  lockedBy: string | null;
  expiresAt: number | null;
}

interface Show {
  id: string;
  startTime: string;
  endTime: string;
  movieTitle: string;
  moviePoster: string;
  screenName: string;
  theatreName: string;
  basePrice: number;
}

export default function BookingPage() {
  const { showId } = useParams();
  const router = useRouter();
  const { socket, joinShow, leaveShow } = useSocket();
  const { user } = useAuth();
  
  const [show, setShow] = useState<Show | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  const [viewersCount, setViewersCount] = useState<number>(1);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Use refs to avoid stale state in Socket event listeners
  const seatsRef = useRef<Seat[]>([]);
  seatsRef.current = seats;

  useEffect(() => {
    if (showId) {
      fetchLayout();
      
      // Join Socket IO Room for real-time broadcasts
      joinShow(showId as string);

      return () => {
        leaveShow(showId as string);
      };
    }
  }, [showId]);

  useEffect(() => {
    if (!socket) return;

    // Listen to real-time seat lock broadcasts
    socket.on('seats_locked', (payload: { showId: string; seatIds: string[]; userId: string; expiresAt: number }) => {
      if (payload.showId !== showId) return;
      console.log('Real-time Event: Seats locked', payload.seatIds);

      setSeats((prevSeats) =>
        prevSeats.map((seat) => {
          if (payload.seatIds.includes(seat.id)) {
            return {
              ...seat,
              status: 'locked',
              lockedBy: payload.userId,
              expiresAt: payload.expiresAt,
            };
          }
          return seat;
        })
      );

      // Deselect seats if they were locked by another user while in selection
      if (payload.userId !== user?.id) {
        setSelectedSeats((prevSelected) =>
          prevSelected.filter((s) => !payload.seatIds.includes(s.id))
        );
      }
    });

    // Listen to real-time seat release broadcasts
    socket.on('seats_released', (payload: { showId: string; seatIds: string[] }) => {
      if (payload.showId !== showId) return;
      console.log('Real-time Event: Seats released', payload.seatIds);

      setSeats((prevSeats) =>
        prevSeats.map((seat) => {
          if (payload.seatIds.includes(seat.id)) {
            return {
              ...seat,
              status: 'available',
              lockedBy: null,
              expiresAt: null,
            };
          }
          return seat;
        })
      );
    });

    // Listen to real-time seat book broadcasts
    socket.on('seats_booked', (payload: { showId: string; seatIds: string[] }) => {
      if (payload.showId !== showId) return;
      console.log('Real-time Event: Seats booked', payload.seatIds);

      setSeats((prevSeats) =>
        prevSeats.map((seat) => {
          if (payload.seatIds.includes(seat.id)) {
            return {
              ...seat,
              status: 'booked',
              lockedBy: null,
              expiresAt: null,
            };
          }
          return seat;
        })
      );

      // Ensure they are removed from selected
      setSelectedSeats((prevSelected) =>
        prevSelected.filter((s) => !payload.seatIds.includes(s.id))
      );
    });

    // Listen to viewer count broadcasts
    socket.on('active_viewers', (payload: { showId: string; count: number }) => {
      if (payload.showId !== showId) return;
      setViewersCount(payload.count);
    });

    return () => {
      socket.off('seats_locked');
      socket.off('seats_released');
      socket.off('seats_booked');
      socket.off('active_viewers');
    };
  }, [socket, showId, user?.id]);

  const fetchLayout = async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`/api/movies/shows/${showId}/layout`);
      setShow(data.show);
      setSeats(data.seats);
    } catch (err: any) {
      console.error('Error fetching layout:', err);
      setErrorMsg('Failed to load seat layout.');
    } finally {
      setLoading(false);
    }
  };

  const handleSeatClick = (seat: Seat) => {
    setErrorMsg('');
    const isSelected = selectedSeats.some((s) => s.id === seat.id);

    if (isSelected) {
      setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id));
    } else {
      if (selectedSeats.length >= 10) {
        setErrorMsg('You can select a maximum of 10 seats per booking.');
        return;
      }
      setSelectedSeats((prev) => [...prev, seat]);
    }
  };

  const handleReserve = async () => {
    if (selectedSeats.length === 0) {
      setErrorMsg('Please select at least one seat to reserve.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const seatIds = selectedSeats.map((s) => s.id);
      const resData = await apiFetch('/api/bookings/lock', {
        method: 'POST',
        body: JSON.stringify({ showId, seatIds }),
      });

      // Redirect to payment page with reservation detail token
      router.push(`/payment/${resData.bookingId}`);
    } catch (err: any) {
      console.error('Lock reservation error:', err);
      setErrorMsg(err.message || 'Failed to lock seats. Some might have been reserved just now. Please try again.');
      // Refresh layout to update dynamic locks
      fetchLayout();
      setSelectedSeats([]);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', fontSize: '16px', color: 'var(--text-secondary)' }}>
        Mapping auditorium layout...
      </div>
    );
  }

  if (errorMsg && !show) {
    return (
      <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: '#ef4444' }}>
        {errorMsg}
      </div>
    );
  }

  const totalPrice = selectedSeats.reduce((acc, curr) => acc + curr.price, 0);

  return (
    <div className="animate-slideup" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* 1. Header Ticket Widget */}
      {show && (
        <div 
          className="glass-panel" 
          style={{
            padding: '20px 32px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            borderRadius: '16px',
            background: 'rgba(255, 255, 255, 0.02)'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#fff' }}>{show.movieTitle}</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              {show.theatreName} ({show.screenName}) | {new Date(show.startTime).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })},{' '}
              {new Date(show.startTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              padding: '6px 14px',
              borderRadius: '30px',
              color: 'var(--accent-selected)',
              fontSize: '13px',
              fontWeight: 600
            }}>
              <Eye size={16} />
              <span>{viewersCount} active viewers</span>
            </div>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              padding: '6px 14px',
              borderRadius: '30px',
              color: 'var(--accent-standard)',
              fontSize: '13px',
              fontWeight: 600
            }}>
              <ShieldCheck size={16} />
              <span>Double-Booking Protection Active</span>
            </div>
          </div>
        </div>
      )}

      {/* 2. Seat Matrix Container */}
      <div 
        className="glass-panel" 
        style={{
          padding: '40px',
          borderRadius: '24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}
      >
        {errorMsg && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            padding: '12px 24px',
            borderRadius: '8px',
            color: '#ef4444',
            fontSize: '14px',
            marginBottom: '20px',
            width: '100%',
            maxWidth: '600px'
          }}>
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <SeatGrid 
          seats={seats} 
          selectedSeatIds={selectedSeats.map((s) => s.id)} 
          onSeatClick={handleSeatClick} 
          currentUserId={user?.id}
        />
      </div>

      {/* 3. Dynamic Selection Control Checkout Bar */}
      {selectedSeats.length > 0 && (
        <div 
          className="glass-panel" 
          style={{
            position: 'sticky',
            bottom: '24px',
            padding: '24px 40px',
            borderRadius: '20px',
            background: 'rgba(18, 18, 23, 0.95)',
            border: '1px solid rgba(248, 68, 100, 0.2)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '20px',
            boxShadow: '0 -10px 30px rgba(0, 0, 0, 0.6)',
            zIndex: 90
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Selected Seats ({selectedSeats.length})
            </span>
            <span style={{ fontSize: '18px', fontWeight: 800, color: '#fff' }}>
              {selectedSeats.map((s) => `${s.row}-${s.number}`).join(', ')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'right' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Total Cost
              </span>
              <span style={{ fontSize: '22px', fontWeight: 800, color: 'var(--accent-selected)' }}>
                ₹{totalPrice.toFixed(2)}
              </span>
            </div>

            <button 
              onClick={handleReserve}
              disabled={submitting}
              className="gradient-button"
              style={{
                padding: '14px 32px',
                borderRadius: '30px',
                fontSize: '15px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {submitting ? 'Reserving...' : (
                <>
                  <Clock size={16} />
                  <span>Reserve & Pay</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
