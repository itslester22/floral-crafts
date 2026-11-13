import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useBoards, usePins } from '../services/db';

interface MasonryGridProps {
  pins: any[];
}

export const MasonryGrid: React.FC<MasonryGridProps> = ({ pins }) => {
  const { toggleLikePin } = usePins();
  const { boards, createBoard, savePinToBoard } = useBoards();
  
  // State for the Save Sheet Modal
  const [selectedPin, setSelectedPin] = useState<any | null>(null);
  const [newBoardName, setNewBoardName] = useState('');
  const [showNewBoardForm, setShowNewBoardForm] = useState(false);

  // Responsive column count calculation
  const [colsCount, setColsCount] = useState(2);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      if (w < 600) {
        setColsCount(2);
      } else if (w < 900) {
        setColsCount(3);
      } else if (w < 1200) {
        setColsCount(4);
      } else if (w < 1600) {
        setColsCount(5);
      } else if (w < 2000) {
        setColsCount(6);
      } else {
        setColsCount(7);
      }
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Split pins into N columns
  const columns: any[][] = Array.from({ length: colsCount }, () => []);
  pins.forEach((pin, index) => {
    columns[index % colsCount].push(pin);
  });

  const handleOpenSaveSheet = (e: React.MouseEvent, pin: any) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedPin(pin);
  };

  const handleCloseSaveSheet = () => {
    setSelectedPin(null);
    setShowNewBoardForm(false);
    setNewBoardName('');
  };

  const handleSaveToBoard = async (boardId: string) => {
    if (!selectedPin) return;
    await savePinToBoard(selectedPin.id, boardId);
    alert(`Saved "${selectedPin.title}" to board!`);
    handleCloseSaveSheet();
  };

  const handleCreateAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim() || !selectedPin) return;
    const newBoard = await createBoard(newBoardName.trim());
    await savePinToBoard(selectedPin.id, newBoard.id);
    alert(`Created board "${newBoard.name}" and saved pin!`);
    handleCloseSaveSheet();
  };

  const handleLike = (e: React.MouseEvent, pinId: string) => {
    e.preventDefault();
    e.stopPropagation();
    toggleLikePin(pinId);
  };

  return (
    <div className="masonry-wrapper">
      <div className="masonry-grid">
        {columns.map((col, colIdx) => (
          <div key={colIdx} className="masonry-col">
            {col.map((pin) => (
              <div key={pin.id} className="pin-card animate-fade-in">
                <Link to={`/pin/${pin.id}`}>
                  <div className="pin-image-container">
                    <img
                      src={pin.imageUrl}
                      alt={pin.title}
                      className="pin-image"
                      loading="lazy"
                    />
                    <div className="pin-overlay">
                      <div className="pin-overlay-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                        {(pin.mediaType === 'video' || pin.videoUrl) ? (
                          <span style={{ backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            🎥 Reel
                          </span>
                        ) : <span />}
                        <button
                          type="button"
                          className="pin-save-btn"
                          onClick={(e) => handleOpenSaveSheet(e, pin)}
                        >
                          Save
                        </button>
                      </div>
                      <div className="pin-overlay-bottom">
                        <button
                          type="button"
                          className="pin-icon-btn"
                          onClick={(e) => handleLike(e, pin.id)}
                          title="Like Pin"
                        >
                          <Heart size={16} fill="var(--pinterest-red)" stroke="var(--pinterest-red)" />
                        </button>
                        <span style={{ fontSize: '12px', fontWeight: 'bold' }}>
                          ❤️ {pin.likes}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="pin-info">
                    <span className="pin-title-line">{pin.title}</span>
                    
                    <div className="pin-creator-line">
                      <img
                        src={pin.creator.avatar}
                        alt={pin.creator.name}
                        className="pin-creator-avatar"
                      />
                      <span className="pin-creator-name">{pin.creator.name}</span>
                    </div>

                    {pin.price !== undefined && (
                      <span className="pin-price-tag">
                        ₱{pin.price.toFixed(2)}
                        {pin.isBookable && ' (Booking)'}
                      </span>
                    )}
                  </div>
                </Link>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Save to Board Bottom-sheet Drawer */}
      {selectedPin && (
        <div className="save-sheet-backdrop" onClick={handleCloseSaveSheet}>
          <div className="save-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="save-sheet-header">
              <span className="save-sheet-title">Save to Board</span>
              <button
                type="button"
                className="secondary"
                style={{ padding: '6px 12px', fontSize: '12px' }}
                onClick={() => setShowNewBoardForm(!showNewBoardForm)}
              >
                {showNewBoardForm ? 'Cancel' : 'Create Board'}
              </button>
            </div>

            {showNewBoardForm ? (
              <form onSubmit={handleCreateAndSave} style={{ marginBottom: '16px' }}>
                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label htmlFor="board-name">Board Name</label>
                  <input
                    type="text"
                    id="board-name"
                    className="form-input"
                    placeholder='e.g., "Inspiration"'
                    value={newBoardName}
                    onChange={(e) => setNewBoardName(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                <button type="submit" className="primary" style={{ width: '100%' }}>
                  Create & Save
                </button>
              </form>
            ) : (
              <div className="save-sheet-list">
                {boards.length === 0 ? (
                  <p style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '20px 0' }}>
                    No boards found. Click Create Board above.
                  </p>
                ) : (
                  boards.map((board: any) => (
                    <div
                      key={board.id}
                      className="save-sheet-item"
                      onClick={() => handleSaveToBoard(board.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <img
                          src={board.coverUrl || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f3f5"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="12" fill="%23adb5bd">Board</text></svg>'}
                          alt={board.name}
                          className="save-sheet-thumb"
                        />
                        <div className="save-sheet-info">
                          <div className="save-sheet-name">{board.name}</div>
                          <div className="save-sheet-details">
                            {board.pinIds.length} Pins
                          </div>
                        </div>
                      </div>
                      <button type="button" className="primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                        Save
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
