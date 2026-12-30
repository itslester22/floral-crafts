import React, { useState } from 'react';
import { MasonryGrid } from '../components/MasonryGrid';
import { usePins } from '../services/db';
import { MasonrySkeletonLoader } from '../components/Skeleton';

export const HomeFeed: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  
  // Fetch pins filtered by category (if category !== 'All')
  const { pins, loading } = usePins(activeCategory === 'All' ? undefined : activeCategory);

  const categories = [
    { value: 'All', label: 'All' },
    { value: 'Flowers', label: 'Flowers' },
    { value: 'Crochet', label: 'Crochet' },
    { value: 'Plush', label: 'Teddy Bears' },
    { value: 'Candles', label: 'Candles' },
    { value: 'Photography', label: 'Photo Services' },
  ];

  return (
    <div className="page-content home-feed-page">
      {/* Pinterest-style Logo Header */}
      <header className="home-feed-header" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '16px', gap: '12px' }}>
        <div className="home-feed-brand" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img
            src="./favicon.png"
            alt="Floral Crafts"
            width="32"
            height="32"
            style={{ borderRadius: '8px', display: 'block' }}
          />
          <span style={{ fontSize: '20px', fontWeight: 'bold', letterSpacing: '-0.5px' }}>
            Floral Crafts
          </span>
        </div>

        {/* Categories Horizontal Scroll Pill Selection */}
        <div
          className="home-feed-categories"
          aria-label="Browse craft categories"
          style={{
            display: 'flex',
            gap: '8px',
            width: '100%',
            overflowX: 'auto',
            padding: '4px 0 8px',
            scrollBehavior: 'smooth',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {categories.map((cat) => (
            <button
              key={cat.value}
              type="button"
              className={activeCategory === cat.value ? 'primary' : 'secondary'}
              style={{
                whiteSpace: 'nowrap',
                padding: '8px 16px',
                fontSize: '13px',
                borderRadius: '20px',
              }}
              onClick={() => setActiveCategory(cat.value)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </header>

      {/* Pins Grid */}
      {loading ? (
        <MasonrySkeletonLoader count={10} />
      ) : pins.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '40px 0' }}>
          <p>No pins found in this category yet.</p>
        </div>
      ) : (
        <MasonryGrid pins={pins} />
      )}
    </div>
  );
};
