'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';
import MovieCard from '../components/MovieCard';
import { Search, Film, Sparkles } from 'lucide-react';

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
}

export default function LandingPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGenre, setSelectedGenre] = useState<string>('');

  useEffect(() => {
    fetchMovies();
  }, [searchQuery, selectedGenre]);

  const fetchMovies = async () => {
    setLoading(true);
    try {
      let endpoint = '/api/movies';
      const queries: string[] = [];
      if (searchQuery) queries.push(`search=${encodeURIComponent(searchQuery)}`);
      if (selectedGenre) queries.push(`genre=${encodeURIComponent(selectedGenre)}`);

      if (queries.length > 0) {
        endpoint += `?${queries.join('&')}`;
      }

      const data = await apiFetch(endpoint);
      setMovies(data);
    } catch (err) {
      console.error('Error loading movies catalog:', err);
    } finally {
      setLoading(false);
    }
  };

  const genres = ['Action', 'Sci-Fi', 'Adventure', 'Drama', 'Biography', 'History'];

  return (
    <div className="animate-slideup" style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
      
      {/* 1. Hero Dynamic Spotlight Banner */}
      <div 
        className="glass-panel" 
        style={{
          position: 'relative',
          height: '380px',
          borderRadius: '24px',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          padding: '48px',
          backgroundImage: `linear-gradient(90deg, rgba(10,10,12,0.95) 0%, rgba(10,10,12,0.8) 50%, rgba(10,10,12,0) 100%), url('https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=1200&auto=format&fit=crop&q=80')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
          border: '1px solid rgba(255,255,255,0.06)'
        }}
      >
        <div style={{ maxWidth: '500px', display: 'flex', flexDirection: 'column', gap: '16px', zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(248, 68, 100, 0.15)', border: '1px solid rgba(248, 68, 100, 0.3)', padding: '6px 12px', borderRadius: '30px', width: 'fit-content' }}>
            <Sparkles size={14} color="var(--primary)" />
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '1px' }}>Spotlight Release</span>
          </div>
          
          <h1 style={{ fontSize: '42px', fontWeight: 800, lineHeight: 1.1, color: '#fff' }}>
            Dune: Part Two
          </h1>
          
          <p style={{ fontSize: '15px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.
          </p>

          <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
            <div style={{ fontSize: '14px', color: '#fff', fontWeight: 600 }}>Sci-Fi / Action</div>
            <div style={{ color: 'var(--text-muted)' }}>•</div>
            <div style={{ fontSize: '14px', color: '#fff', fontWeight: 600 }}>166 Mins</div>
          </div>
        </div>
      </div>

      {/* 2. Interactive Search & Filters */}
      <div 
        className="glass-panel" 
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '20px',
          padding: '20px 24px',
          borderRadius: '16px',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        {/* Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-glass)', padding: '8px 16px', borderRadius: '30px', width: '100%', maxWidth: '400px' }}>
          <Search size={18} color="var(--text-muted)" />
          <input 
            type="text" 
            placeholder="Search movies by title, details..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ background: 'transparent', border: 'none', color: '#fff', width: '100%', fontSize: '14px' }}
          />
        </div>

        {/* Genre Tags */}
        <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '4px' }}>
          <button 
            onClick={() => setSelectedGenre('')}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: selectedGenre === '' ? '1px solid var(--primary)' : '1px solid var(--border-glass)',
              background: selectedGenre === '' ? 'rgba(248, 68, 100, 0.1)' : 'rgba(255,255,255,0.02)',
              color: selectedGenre === '' ? 'var(--primary)' : 'var(--text-secondary)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'var(--transition-smooth)'
            }}
          >
            All Genres
          </button>
          {genres.map((g) => (
            <button
              key={g}
              onClick={() => setSelectedGenre(g)}
              style={{
                padding: '8px 16px',
                borderRadius: '20px',
                border: selectedGenre === g ? '1px solid var(--primary)' : '1px solid var(--border-glass)',
                background: selectedGenre === g ? 'rgba(248, 68, 100, 0.1)' : 'rgba(255,255,255,0.02)',
                color: selectedGenre === g ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'var(--transition-smooth)'
              }}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Movie Lists */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Film size={22} color="var(--primary)" />
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#fff' }}>Currently Showing</h2>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px', fontSize: '16px', color: 'var(--text-secondary)' }}>
            Loading movies catalog...
          </div>
        ) : movies.length === 0 ? (
          <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No movies found matching your filters.
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '28px'
          }}>
            {movies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
