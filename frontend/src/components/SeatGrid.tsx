'use client';

import React from 'react';
import { ShieldCheck, Info } from 'lucide-react';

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

interface SeatGridProps {
  seats: Seat[];
  selectedSeatIds: string[];
  onSeatClick: (seat: Seat) => void;
  currentUserId?: string;
}

export default function SeatGrid({ seats, selectedSeatIds, onSeatClick, currentUserId }: SeatGridProps) {
  // Group seats by row
  const rowsMap: Record<string, Seat[]> = {};
  for (const seat of seats) {
    if (!rowsMap[seat.row]) {
      rowsMap[seat.row] = [];
    }
    rowsMap[seat.row].push(seat);
  }

  // Sort rows in reverse alphabetical order (A at bottom, H/VIP at top)
  const sortedRowKeys = Object.keys(rowsMap).sort((a, b) => b.localeCompare(a));

  const getSeatColor = (seat: Seat, isSelected: boolean) => {
    if (seat.status === 'booked') return 'var(--accent-booked)';
    if (seat.status === 'locked') {
      // Check if locked by current user (dynamic countdown timer helper)
      if (seat.lockedBy === currentUserId) {
        return 'rgba(16, 185, 129, 0.4)'; // Light Emerald for current user's locks
      }
      return 'rgba(239, 68, 68, 0.35)'; // Red for other locks
    }
    if (isSelected) return 'var(--accent-selected)';

    // Available color based on type
    if (seat.type === 'VIP') return 'rgba(245, 158, 11, 0.15)';
    if (seat.type === 'PREMIUM') return 'rgba(168, 85, 247, 0.15)';
    return 'rgba(59, 130, 246, 0.15)';
  };

  const getSeatBorderColor = (seat: Seat, isSelected: boolean) => {
    if (seat.status === 'booked') return 'transparent';
    if (seat.status === 'locked') {
      if (seat.lockedBy === currentUserId) return 'var(--accent-selected)';
      return 'var(--primary)';
    }
    if (isSelected) return 'var(--accent-selected)';
    
    if (seat.type === 'VIP') return 'var(--accent-vip)';
    if (seat.type === 'PREMIUM') return 'var(--accent-premium)';
    return 'var(--accent-standard)';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', padding: '24px 0' }}>
      
      {/* 1. Curved Screen Visualizer */}
      <div style={{ width: '100%', maxWidth: '600px', display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '48px' }}>
        <div style={{
          width: '100%',
          height: '12px',
          borderBottom: '4px solid #f84464',
          borderRadius: '50%',
          boxShadow: '0 10px 24px rgba(248, 68, 100, 0.35)',
          marginBottom: '8px'
        }} />
        <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '4px', textTransform: 'uppercase' }}>
          SCREEN THIS WAY
        </span>
      </div>

      {/* 2. Seat Rows Matrix */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '100%', overflowX: 'auto', paddingBottom: '16px' }}>
        {sortedRowKeys.map((rowLabel) => {
          // Sort seats by number
          const rowSeats = rowsMap[rowLabel].sort((a, b) => a.number - b.number);

          return (
            <div key={rowLabel} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minWidth: '640px' }}>
              {/* Left Row Label */}
              <div style={{ width: '24px', fontSize: '14px', fontWeight: 700, color: 'var(--text-secondary)', textAlign: 'center' }}>
                {rowLabel}
              </div>

              {/* Seats in the Row */}
              <div style={{ display: 'flex', gap: '8px' }}>
                {rowSeats.map((seat) => {
                  const isSelected = selectedSeatIds.includes(seat.id);
                  const isBooked = seat.status === 'booked';
                  const isLockedByOthers = seat.status === 'locked' && seat.lockedBy !== currentUserId;
                  const isDisabled = isBooked || isLockedByOthers;

                  // Add space in middle for walk aisle (after seat 6)
                  const isAisle = seat.number === 6;

                  return (
                    <React.Fragment key={seat.id}>
                      <button
                        onClick={() => !isDisabled && onSeatClick(seat)}
                        disabled={isDisabled}
                        title={
                          isBooked 
                            ? `Seat ${seat.row}-${seat.number} (Booked)` 
                            : isLockedByOthers 
                              ? `Seat ${seat.row}-${seat.number} (Locked temporarily)` 
                              : `Seat ${seat.row}-${seat.number} (${seat.type} - ₹${seat.price})`
                        }
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '6px',
                          border: `1px solid ${getSeatBorderColor(seat, isSelected)}`,
                          background: getSeatColor(seat, isSelected),
                          color: isBooked ? 'var(--text-muted)' : 'var(--text-primary)',
                          fontSize: '10px',
                          fontWeight: 700,
                          cursor: isDisabled ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                          boxShadow: isSelected ? '0 0 10px rgba(16, 185, 129, 0.4)' : 'none',
                          animation: isSelected ? 'seatSelect 0.2s ease-out' : 'none'
                        }}
                        onMouseEnter={(e) => {
                          if (!isDisabled && !isSelected) {
                            e.currentTarget.style.transform = 'scale(1.1)';
                            e.currentTarget.style.boxShadow = `0 0 8px ${getSeatBorderColor(seat, false)}`;
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isDisabled && !isSelected) {
                            e.currentTarget.style.transform = 'scale(1)';
                            e.currentTarget.style.boxShadow = 'none';
                          }
                        }}
                      >
                        {seat.number}
                      </button>
                      
                      {isAisle && <div style={{ width: '24px' }} />}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Right Row Label */}
              <div style={{ width: '24px', fontSize: '14px', fontWeight: 700, color: 'var(--text-secondary)', textAlign: 'center' }}>
                {rowLabel}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Color Legends */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '24px',
        marginTop: '36px',
        background: 'rgba(255, 255, 255, 0.02)',
        padding: '16px 24px',
        borderRadius: '12px',
        border: '1px solid var(--border-glass)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div style={{ width: '18px', height: '18px', borderRadius: '4px', border: '1px solid var(--accent-standard)', background: 'rgba(59, 130, 246, 0.15)' }} />
          <span>Standard</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div style={{ width: '18px', height: '18px', borderRadius: '4px', border: '1px solid var(--accent-premium)', background: 'rgba(168, 85, 247, 0.15)' }} />
          <span>Premium</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div style={{ width: '18px', height: '18px', borderRadius: '4px', border: '1px solid var(--accent-vip)', background: 'rgba(245, 158, 11, 0.15)' }} />
          <span>VIP</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div style={{ width: '18px', height: '18px', borderRadius: '4px', border: '1px solid var(--accent-selected)', background: 'var(--accent-selected)' }} />
          <span>Selected</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div style={{ width: '18px', height: '18px', borderRadius: '4px', border: '1px solid var(--primary)', background: 'rgba(239, 68, 68, 0.35)' }} />
          <span>Locked</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div style={{ width: '18px', height: '18px', borderRadius: '4px', background: 'var(--accent-booked)' }} />
          <span>Booked</span>
        </div>
      </div>
    </div>
  );
}
