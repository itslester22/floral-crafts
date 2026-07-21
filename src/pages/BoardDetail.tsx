import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useBoard } from '../services/db';
import { MasonryGrid } from '../components/MasonryGrid';
import { MasonrySkeletonLoader } from '../components/Skeleton';

export const BoardDetail: React.FC = () => {
  const { boardId } = useParams<{ boardId: string }>();
  const navigate = useNavigate();
  const { board, boardPins, loading } = useBoard(boardId || '');

  if (loading) {
    return (
      <div className="page-content">
        <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '8px' }}>
          <button type="button" className="pin-icon-btn" onClick={() => navigate('/profile')}>
            <ArrowLeft size={18} />
          </button>
        </div>
        <MasonrySkeletonLoader count={6} />
      </div>
    );
  }

  if (!board) {
    return (
      <div className="page-content" style={{ textAlign: 'center', padding: '40px 0' }}>
        <p>Board not found.</p>
        <button
          type="button"
          className="primary"
          style={{ marginTop: '12px' }}
          onClick={() => navigate('/profile')}
        >
          Back to Profile
        </button>
      </div>
    );
  }

  return (
    <div className="page-content">
      {/* Board Detail Header */}
      <div className="board-detail-header animate-fade-in">
        <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '8px' }}>
          <button
            type="button"
            className="pin-icon-btn"
            onClick={() => navigate('/profile')}
            title="Back to Profile"
          >
            <ArrowLeft size={18} />
          </button>
        </div>
        <h2 className="board-detail-title">{board.name}</h2>
        {board.description && <p className="board-detail-desc">{board.description}</p>}
        <span className="board-detail-count">{boardPins.length} Pins</span>
      </div>

      {/* Board Saved Pins Masonry Feed */}
      {boardPins.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '40px 0' }}>
          <p>No pins saved to this board yet.</p>
          <button
            type="button"
            className="primary"
            style={{ marginTop: '12px' }}
            onClick={() => navigate('/')}
          >
            Explore Pins
          </button>
        </div>
      ) : (
        <MasonryGrid pins={boardPins} />
      )}
    </div>
  );
};
