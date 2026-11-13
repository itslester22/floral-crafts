import React, { useState } from 'react';
import { Search as SearchIcon, X } from 'lucide-react';
import { MasonryGrid } from '../components/MasonryGrid';
import { usePins } from '../services/db';
import { MasonrySkeletonLoader } from '../components/Skeleton';

export const SearchPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Fetch pins filtered by category and search keyword query
  const { pins, loading } = usePins(
    selectedCategory || undefined,
    searchQuery || undefined
  );

  // Fetch all pins to dynamically populate search suggestions from user posts
  const { pins: allPins } = usePins(undefined, undefined);

  const categories = [
    { name: 'Flowers', label: 'Flowers' },
    { name: 'Crochet', label: 'Crochet' },
    { name: 'Plush', label: 'Teddy Bears' },
    { name: 'Candles', label: 'Candles & Craft' },
    { name: 'Photography', label: 'Photo Services' },
  ];

  // Extract unique suggestions from live user posts
  const userSuggestions = Array.from(new Set(allPins.map(p => p.title)))
    .slice(0, 10)
    .map(title => ({
      name: title,
      label: title
    }));

  const handleCategoryClick = (categoryName: string) => {
    setSelectedCategory(categoryName);
  };

  const handleClear = () => {
    setSearchQuery('');
    setSelectedCategory(null);
  };

  const showResults = searchQuery !== '' || selectedCategory !== null;

  return (
    <div className="page-content" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Sticky Header with Search Input */}
      <div className="search-header">
        <div className="search-bar-container">
          <SearchIcon size={18} color="var(--text-tertiary)" />
          <input
            type="text"
            className="search-input"
            placeholder="Search flowers, crochet, teddy bears, photo services..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {showResults && (
            <button
              type="button"
              onClick={handleClear}
              style={{
                background: 'none',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                color: 'var(--text-secondary)',
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Selected Category Pill */}
        {selectedCategory && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span
              style={{
                backgroundColor: 'var(--pinterest-red)',
                color: 'white',
                padding: '6px 14px',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              Category: {selectedCategory}
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                style={{
                  background: 'none',
                  color: 'white',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <X size={12} strokeWidth={3} />
              </button>
            </span>
          </div>
        )}
      </div>

      {/* Main content body */}
      {!showResults ? (
        <div className="animate-fade-in">
          <h3 className="category-section-title" style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '12px' }}>
            Explore Categories
          </h3>
          <div className="category-chips-container" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '24px' }}>
            {categories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                className="category-chip"
                onClick={() => handleCategoryClick(cat.name)}
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  padding: '10px 20px',
                  borderRadius: '24px',
                  fontSize: '14px',
                  fontWeight: '600',
                  border: '1px solid var(--border-color)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-secondary)';
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {userSuggestions.length > 0 && (
            <div style={{ marginBottom: '24px' }}>
              <h3 className="category-section-title" style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '12px' }}>
                Trending Suggestions
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {userSuggestions.map((sug, idx) => (
                  <button
                    key={`${sug.name}-${idx}`}
                    type="button"
                    onClick={() => setSearchQuery(sug.name)}
                    style={{
                      backgroundColor: 'var(--bg-primary)',
                      color: 'var(--text-secondary)',
                      padding: '8px 16px',
                      borderRadius: '20px',
                      fontSize: '13px',
                      fontWeight: '500',
                      border: '1px solid var(--border-color)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.borderColor = 'var(--text-secondary)';
                      e.currentTarget.style.color = 'var(--text-primary)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                      e.currentTarget.style.color = 'var(--text-secondary)';
                    }}
                  >
                    🔍 {sug.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div
            style={{
              padding: '24px 16px',
              borderRadius: '16px',
              backgroundColor: 'var(--bg-secondary)',
              textAlign: 'center',
              marginTop: '12px',
            }}
          >
            <h4 style={{ fontSize: '15px', marginBottom: '6px', fontWeight: 'bold' }}>
              Looking for custom orders?
            </h4>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
              Chat with sellers and click on their items to make booking reservations and review item status in real-time.
            </p>
          </div>
        </div>
      ) : (
        <div className="animate-fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>
              Search Results ({pins.length})
            </h3>
          </div>
          {pins.length === 0 && !loading ? (
            <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '40px 0' }}>
              <p>No matches found. Try searching for "Spring", "Tulip", "Crochet" or "Candle".</p>
            </div>
          ) : loading ? (
            <MasonrySkeletonLoader count={6} />
          ) : (
            <MasonryGrid pins={pins} />
          )}
        </div>
      )}
    </div>
  );
};
