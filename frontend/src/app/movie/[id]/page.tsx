'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '../../../utils/api';
import { Star, Clock, Globe, Award, MapPin } from 'lucide-react';

interface Show {
  id: string;
  startTime: string;
  endTime: string;
  price: number;
  screen: {
    id: string;
    name: string;
  };
}

interface Theatre {
  id: string;
  name: string;
  city: string;
  address: string;
  shows: Show[];
}

interface Movie {
  id: string;
  title: string;
  description: string;
  duration_minutes: number;
  genre: string;
  language: string;
  rating: string;
  poster_url: string;
  banner_url: string;
  release_date: string;
}

export default function MovieDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [theatres, setTheatres] = useState<Theatre[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedDate, setSelectedDate] = useState<string>('');

  useEffect(() => {
    if (id) {
      fetchMovieDetails();
      fetchMovieShows();
    }
  }, [id, selectedDate]);

  const fetchMovieDetails = async () => {
    try {
      const data = await apiFetch(`/api/movies/${id}`);
      setMovie(data);
    } catch (err) {
      console.error('Error fetching movie details:', err);
    }
  };

  const fetchMovieShows = async () => {
    try {
      let endpoint = `/api/movies/${id}/shows`;
      if (selectedDate) {
        endpoint += `?date=${selectedDate}`;
      }
      const data = await apiFetch(endpoint);
      setTheatres(data);
    } catch (err) {
      console.error('Error fetching movie shows:', err);
    } finally {
      setLoading(false);
    }
  };

  // Generate dynamic date filters (today, tomorrow, day after)
  const getDateOptions = () => {
    const options = [];
    const today = new Date();
    for (let i = 0; i < 3; i++) {
      const date = new Date();
      date.setDate(today.getDate() + i);
      const isToday = i === 0;
      const isTomorrow = i === 1;

      let label = date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
      let subLabel = isToday ? 'TODAY' : isTomorrow ? 'TOMORROW' : date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
      
      const value = date.toISOString().split('T')[0];
      options.push({ label, subLabel, value });
    }
    return options;
  };

  const dates = getDateOptions();

  const handleShowClick = (showId: string) => {
    // Check if user is authenticated
    const token = localStorage.getItem('bms_token');
    if (!token) {
      router.push('/login');
    } else {
      router.push(`/booking/${showId}`);
    }
  };

  if (loading && !movie) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', fontSize: '16px', color: 'var(--text-secondary)' }}>
        Loading show details...
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Movie not found.
      </div>
    );
  }

  return (
    <div className="animate-slideup" style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
      
      {/* 1. Backdrop Glass Banner */}
      <div 
        style={{
          position: 'relative',
          borderRadius: '24px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          backgroundImage: `linear-gradient(0deg, rgba(10,10,12,1) 0%, rgba(10,10,12,0.6) 100%), url('${movie.banner_url}')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          border: '1px solid rgba(255,255,255,0.06)',
          padding: '48px',
          boxShadow: 'var(--shadow-glow)'
        }}
      >
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '32px',
          alignItems: 'center'
        }}>
          {/* Poster */}
          <div style={{ 
            width: '220px', 
            height: '320px', 
            borderRadius: '16px', 
            overflow: 'hidden',
            border: '2px solid rgba(255,255,255,0.1)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.8)'
          }}>
            <img src={movie.poster_url} alt={movie.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>

          {/* Details */}
          <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h1 style={{ fontSize: '38px', fontWeight: 800, color: '#fff' }}>{movie.title}</h1>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '14px', alignItems: 'center' }}>
              <span style={{ background: 'rgba(248, 68, 100, 0.15)', border: '1px solid rgba(248, 68, 100, 0.3)', padding: '4px 10px', borderRadius: '4px', color: 'var(--primary)', fontWeight: 700 }}>
                {movie.rating}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                <Clock size={16} />
                <span>{movie.duration_minutes} mins</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                <Globe size={16} />
                <span>{movie.language}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                <Star size={16} fill="#fbbf24" color="#fbbf24" />
                <span>9.2/10 Rating</span>
              </div>
            </div>

            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '15px' }}>{movie.description}</p>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <div>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Genre</span>
                <span style={{ fontSize: '15px', color: '#fff', fontWeight: 600 }}>{movie.genre}</span>
              </div>
              <div>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Release Date</span>
                <span style={{ fontSize: '15px', color: '#fff', fontWeight: 600 }}>{new Date(movie.release_date).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Shows Schedules & Theatre Listings */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Date Filters Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '16px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#fff' }}>Schedules & Showtimes</h2>
          
          <div style={{ display: 'flex', gap: '12px' }}>
            {dates.map((d) => (
              <button
                key={d.value}
                onClick={() => setSelectedDate(d.value === selectedDate ? '' : d.value)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '8px 20px',
                  borderRadius: '12px',
                  border: selectedDate === d.value ? '2px solid var(--primary)' : '1px solid var(--border-glass)',
                  background: selectedDate === d.value ? 'rgba(248, 68, 100, 0.08)' : 'rgba(255,255,255,0.01)',
                  cursor: 'pointer',
                  transition: 'var(--transition-smooth)'
                }}
              >
                <span style={{ fontSize: '14px', fontWeight: 700, color: selectedDate === d.value ? 'var(--primary)' : '#fff' }}>{d.label}</span>
                <span style={{ fontSize: '9px', fontWeight: 600, color: 'var(--text-muted)', marginTop: '2px', letterSpacing: '0.5px' }}>{d.subLabel}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Theatre & Shows */}
        {theatres.length === 0 ? (
          <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No shows scheduled for the selected date. Please try another day.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {theatres.map((t) => (
              <div 
                key={t.id} 
                className="glass-panel animate-slideup"
                style={{
                  padding: '28px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '24px',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start'
                }}
              >
                {/* Theatre Profile */}
                <div style={{ flex: '1 1 250px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#fff' }}>{t.name}</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={14} color="var(--primary)" />
                    <span>{t.address}</span>
                  </p>
                </div>

                {/* Showtimes Buttons */}
                <div style={{ flex: '2 1 350px', display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
                  {t.shows.map((show) => {
                    const timeString = new Date(show.startTime).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true
                    });

                    return (
                      <button
                        key={show.id}
                        onClick={() => handleShowClick(show.id)}
                        className="glass-panel"
                        style={{
                          padding: '14px 20px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          transition: 'var(--transition-smooth)',
                          background: 'rgba(255,255,255,0.02)',
                          minWidth: '100px'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'var(--primary)';
                          e.currentTarget.style.background = 'rgba(248, 68, 100, 0.04)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-glass)';
                          e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                        }}
                      >
                        <span style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>{timeString}</span>
                        <span style={{ fontSize: '11px', color: 'var(--accent-selected)', fontWeight: 600 }}>₹{show.price.toFixed(2)}</span>
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)', fontWeight: 500 }}>{show.screen.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

    </div>
  );
}
