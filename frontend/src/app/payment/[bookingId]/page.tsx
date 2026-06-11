'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '../../../utils/api';
import Timer from '../../../components/Timer';
import { CreditCard, Shield, AlertTriangle, ArrowLeft, CheckCircle2 } from 'lucide-react';

interface BookingDetails {
  bookingId: string;
  totalAmount: number;
  expiresAt: string;
  movieTitle: string;
  theatreName: string;
  seats: string;
  showId: string;
}

export default function PaymentPage() {
  const { bookingId } = useParams();
  const router = useRouter();
  
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [processing, setProcessing] = useState(false);

  // Form states
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCVV, setCardCVV] = useState('');

  useEffect(() => {
    if (bookingId) {
      fetchBookingDetails();
    }
  }, [bookingId]);

  const fetchBookingDetails = async () => {
    try {
      // Get the details from the user's booking history (simplest way to fetch booking details by ID)
      const history = await apiFetch('/api/bookings/history');
      const currentBooking = history.find((b: any) => b.booking_id === bookingId);

      if (!currentBooking) {
        throw new Error('Booking not found or expired.');
      }

      // If it's not pending, redirect
      if (currentBooking.status !== 'PENDING') {
        router.push('/');
        return;
      }

      // Read expires_at (expires in 10 mins from created_at)
      const createdAt = new Date(currentBooking.created_at).getTime();
      const expiresAtDate = new Date(createdAt + 600000).toISOString(); // 10 minutes TTL

      setBooking({
        bookingId: currentBooking.booking_id,
        totalAmount: parseFloat(currentBooking.total_amount),
        expiresAt: expiresAtDate,
        movieTitle: currentBooking.movie_title,
        theatreName: currentBooking.theatre_name,
        seats: currentBooking.seats,
        showId: ''
      });
    } catch (err: any) {
      console.error('Error fetching booking details:', err);
      setErrorMsg('Your seat reservation has expired or is invalid. Please select seats again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName || !cardNumber || !cardExpiry || !cardCVV) {
      setErrorMsg('Please complete all card details.');
      return;
    }

    setProcessing(true);
    setErrorMsg('');

    try {
      const res = await apiFetch('/api/bookings/checkout', {
        method: 'POST',
        body: JSON.stringify({
          bookingId,
          paymentDetails: {
            cardName,
            cardNumber,
            cardExpiry,
            cardCVV
          }
        })
      });

      // Navigate to Ticket Confirmation Page
      router.push(`/ticket/${bookingId}`);
    } catch (err: any) {
      console.error('Payment checkout error:', err);
      setErrorMsg(err.message || 'Payment transaction rejected by bank gateway.');
      setProcessing(false);
    }
  };

  const handleExpiry = () => {
    setErrorMsg('Your seat reservation session has expired. The locked seats have been released.');
    setTimeout(() => {
      router.push('/');
    }, 4000);
  };

  const handleCancel = async () => {
    if (confirm('Are you sure you want to cancel payment? Your reserved seats will be released.')) {
      try {
        await apiFetch('/api/bookings/cancel', {
          method: 'POST',
          body: JSON.stringify({ bookingId })
        });
        router.push('/');
      } catch (err) {
        console.error('Error canceling reservation:', err);
        router.push('/');
      }
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', fontSize: '16px', color: 'var(--text-secondary)' }}>
        Contacting banking server...
      </div>
    );
  }

  if (errorMsg && !booking) {
    return (
      <div className="glass-panel animate-slideup" style={{ padding: '48px', textAlign: 'center', color: '#ef4444', maxWidth: '600px', margin: '40px auto', display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
        <AlertTriangle size={32} />
        <p style={{ fontSize: '16px', fontWeight: 600 }}>{errorMsg}</p>
        <button className="gradient-button" onClick={() => router.push('/')} style={{ padding: '10px 24px', borderRadius: '30px' }}>
          Back to Movies
        </button>
      </div>
    );
  }

  return (
    <div className="animate-slideup" style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '1000px', margin: '0 auto' }}>
      
      {/* 1. Header Back Arrow */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button 
          onClick={handleCancel}
          style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '15px', fontWeight: 600 }}
        >
          <ArrowLeft size={16} />
          <span>Cancel & Exit</span>
        </button>

        {booking && (
          <Timer expiresAt={booking.expiresAt} onExpire={handleExpiry} />
        )}
      </div>

      {booking && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '32px'
        }}>
          
          {/* A. Booking Ticket Summary */}
          <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px', height: 'fit-content' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#fff', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '16px' }}>
              Order Details
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Movie</span>
                <span style={{ fontSize: '16px', color: '#fff', fontWeight: 700, display: 'block', marginTop: '2px' }}>{booking.movieTitle}</span>
              </div>

              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Cinema</span>
                <span style={{ fontSize: '15px', color: '#fff', fontWeight: 600, display: 'block', marginTop: '2px' }}>{booking.theatreName}</span>
              </div>

              <div style={{ display: 'flex', gap: '24px' }}>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Seats</span>
                  <span style={{ fontSize: '15px', color: 'var(--primary)', fontWeight: 700, display: 'block', marginTop: '2px' }}>{booking.seats}</span>
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Tickets</span>
                  <span style={{ fontSize: '15px', color: '#fff', fontWeight: 600, display: 'block', marginTop: '2px' }}>{booking.seats.split(',').length}</span>
                </div>
              </div>
            </div>

            <div style={{
              marginTop: '12px',
              paddingTop: '20px',
              borderTop: '1px dashed rgba(255,255,255,0.1)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-secondary)' }}>Amount Payable</span>
              <span style={{ fontSize: '24px', fontWeight: 800, color: 'var(--accent-selected)' }}>₹{booking.totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {/* B. Secure Checkout Form */}
          <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <CreditCard size={20} color="var(--primary)" />
              <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#fff' }}>Secure Credit Card Payment</h2>
            </div>

            {errorMsg && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                padding: '12px',
                borderRadius: '8px',
                color: '#ef4444',
                fontSize: '13px'
              }}>
                <AlertTriangle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handlePayment} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Cardholder Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="JOHN DOE"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value.toUpperCase())}
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Card Number</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="4111 2222 3333 4444"
                  maxLength={19}
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/[^\d ]/g, ''))}
                  required
                />
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Tip: Entering card number starting with <b>4000</b> simulates transaction failure.
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Expiry Date</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="MM/YY"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>CVV</label>
                  <input 
                    type="password" 
                    className="input-field" 
                    placeholder="•••"
                    maxLength={3}
                    value={cardCVV}
                    onChange={(e) => setCardCVV(e.target.value.replace(/\D/g, ''))}
                    required
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="gradient-button"
                disabled={processing}
                style={{
                  padding: '14px',
                  borderRadius: '8px',
                  marginTop: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  fontSize: '15px'
                }}
              >
                {processing ? 'Processing Payment...' : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Pay ₹{booking.totalAmount.toFixed(2)} Now</span>
                  </>
                )}
              </button>
            </form>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              color: 'var(--text-muted)',
              fontSize: '12px',
              marginTop: '8px',
              borderTop: '1px solid rgba(255,255,255,0.05)',
              paddingTop: '16px'
            }}>
              <Shield size={14} />
              <span>SSL 256-bit Encrypted Transaction Gateway</span>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
