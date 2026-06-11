'use client';

import React, { useEffect, useState } from 'react';
import { Timer as TimerIcon } from 'lucide-react';

interface TimerProps {
  expiresAt: string;
  onExpire: () => void;
}

export default function Timer({ expiresAt, onExpire }: TimerProps) {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = new Date(expiresAt).getTime() - Date.now();
      return Math.max(0, Math.floor(difference / 1000));
    };

    setTimeLeft(calculateTimeLeft());

    const interval = setInterval(() => {
      const rem = calculateTimeLeft();
      setTimeLeft(rem);

      if (rem <= 0) {
        clearInterval(interval);
        onExpire();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const isLowTime = timeLeft < 120; // less than 2 minutes

  return (
    <div 
      className="glass-panel" 
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '10px 16px',
        borderRadius: '30px',
        border: `1px solid ${isLowTime ? 'rgba(248, 68, 100, 0.4)' : 'var(--border-glass)'}`,
        background: isLowTime ? 'rgba(248, 68, 100, 0.08)' : 'rgba(255, 255, 255, 0.02)',
        animation: isLowTime ? 'pulseGlow 2s infinite' : 'none',
        transition: 'var(--transition-smooth)'
      }}
    >
      <TimerIcon size={16} color={isLowTime ? 'var(--primary)' : 'var(--text-secondary)'} />
      <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 500 }}>
        Session Expires:
      </span>
      <span style={{ 
        fontFamily: 'monospace', 
        fontSize: '16px', 
        fontWeight: 700, 
        color: isLowTime ? 'var(--primary)' : 'var(--accent-selected)' 
      }}>
        {formattedTime}
      </span>
    </div>
  );
}
