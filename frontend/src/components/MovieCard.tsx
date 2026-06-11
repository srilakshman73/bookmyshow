'use client';

import React from 'react';
import Link from 'next/link';
import { Star, Clock } from 'lucide-react';

interface MovieCardProps {
  movie: {
    id: string;
    title: string;
    description: string;
    duration_minutes: number;
    genre: string;
    language: string;
    rating: string;
    poster_url: string;
  };
}

export default function MovieCard({ movie }: MovieCardProps) {
  return (
    <Link href={`/movie/${movie.id}`}>
      <div 
        className="glass-panel" 
        style={{
          overflow: 'hidden',
          cursor: 'pointer',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          display: 'flex',
          flexDirection: 'column',
          height: '100%'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-6px)';
          e.currentTarget.style.borderColor = 'rgba(248, 68, 100, 0.3)';
          e.currentTarget.style.boxShadow = '0 12px 24px rgba(248, 68, 100, 0.15)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.borderColor = 'var(--border-glass)';
          e.currentTarget.style.boxShadow = 'var(--shadow-glow)';
        }}
      >
        <div style={{ position: 'relative', width: '100%', height: '340px', background: '#1c1c24' }}>
          <img 
            src={movie.poster_url} 
            alt={movie.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            background: 'rgba(10, 10, 12, 0.85)',
            backdropFilter: 'blur(4px)',
            padding: '4px 8px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 700,
            border: '1px solid var(--border-glass)',
            color: 'var(--primary)'
          }}>
            {movie.rating}
          </div>
        </div>

        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1 }}>
          <span style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {movie.language}
          </span>
          
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', lineClamp: 1, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
            {movie.title}
          </h3>

          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            {movie.genre}
          </p>

          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between', 
            marginTop: 'auto', 
            paddingTop: '12px',
            borderTop: '1px solid rgba(255,255,255,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: 'var(--text-secondary)' }}>
              <Clock size={14} />
              <span>{movie.duration_minutes} mins</span>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: '#fbbf24', fontWeight: 600 }}>
              <Star size={14} fill="#fbbf24" />
              <span>9.2 <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>Rating</span></span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
