import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, MessageSquare, Bookmark, ShoppingBag, Calendar, Music, Plus, Play, Volume2, VolumeOff, Image as ImageIcon } from 'lucide-react';
import { usePins, useBoards, useCart, isPinLiked, likePin, unlikePin, getCommentsByPinId, addCommentToPin } from '../services/db';

export const VideoFeed: React.FC = () => {
  const navigate = useNavigate();
  const { pins, loading } = usePins();
  const { addToCart } = useCart();
  const { boards, createBoard, savePinToBoard } = useBoards();

  const [mediaFilter, setMediaFilter] = useState<'all' | 'video' | 'photo'>('all');
  const feedPins = useMemo(() => pins.filter((pin) => {
    const isVideo = pin.mediaType === 'video' || Boolean(pin.videoUrl);
    return mediaFilter === 'all' || (mediaFilter === 'video' ? isVideo : !isVideo);
  }), [pins, mediaFilter]);

  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);

  // Bottom sheets
  const [commentPinId, setCommentPinId] = useState<string | null>(null);
  const [commentsList, setCommentsList] = useState<any[]>([]);
  const [newCommentText, setNewCommentText] = useState('');

  const [savePinId, setSavePinId] = useState<string | null>(null);
  const [newBoardName, setNewBoardName] = useState('');
  const [showCreateBoard, setShowCreateBoard] = useState(false);

  // Likes map
  const [likesState, setLikesState] = useState<{ [pinId: string]: { count: number; liked: boolean } }>({});

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<{ [key: string]: HTMLVideoElement | null }>({});

  const activeUserId = localStorage.getItem('profile_active_uid') || '';

  // Initialize likes & video observers
  useEffect(() => {
    if (feedPins.length === 0) return;

    feedPins.forEach(async (p) => {
      if (activeUserId) {
        const liked = await isPinLiked(activeUserId, p.id);
        setLikesState(prev => ({ ...prev, [p.id]: { count: p.likes || 0, liked } }));
      } else {
        setLikesState(prev => ({ ...prev, [p.id]: { count: p.likes || 0, liked: false } }));
      }
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const pinId = entry.target.getAttribute('data-pin-id');
          if (entry.isIntersecting && pinId) {
            const videoEl = videoRefs.current[pinId];
            if (videoEl) {
              videoEl.play().catch(() => {});
              setIsPlaying(true);
            }
          } else if (pinId) {
            const videoEl = videoRefs.current[pinId];
            if (videoEl) {
              videoEl.pause();
            }
          }
        });
      },
      { threshold: 0.6 }
    );

    const videoElements = document.querySelectorAll('.video-snap-item');
    videoElements.forEach((el) => observer.observe(el));

    return () => {
      videoElements.forEach((el) => observer.unobserve(el));
    };
  }, [feedPins, activeUserId]);

  const togglePlayPause = (pinId: string) => {
    const videoEl = videoRefs.current[pinId];
    if (!videoEl) return;

    if (videoEl.paused) {
      videoEl.play();
      setIsPlaying(true);
    } else {
      videoEl.pause();
      setIsPlaying(false);
    }
  };

  const handleLike = async (pinId: string) => {
    if (!activeUserId) {
      alert('Please log in to like videos and photos!');
      return;
    }
    const current = likesState[pinId] || { count: 0, liked: false };
    if (current.liked) {
      await unlikePin(activeUserId, pinId);
      setLikesState(prev => ({
        ...prev,
        [pinId]: { count: Math.max(0, current.count - 1), liked: false }
      }));
    } else {
      await likePin(activeUserId, pinId);
      setLikesState(prev => ({
        ...prev,
        [pinId]: { count: current.count + 1, liked: true }
      }));
    }
  };

  const handleOpenComments = async (pinId: string) => {
    setCommentPinId(pinId);
    try {
      const c = await getCommentsByPinId(pinId);
      setCommentsList(c);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentPinId || !newCommentText.trim() || !activeUserId) return;
    try {
      const added = await addCommentToPin(commentPinId, activeUserId, newCommentText.trim());
      setCommentsList(prev => [...prev, added]);
      setNewCommentText('');
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveToBoard = async (boardId: string) => {
    if (!savePinId) return;
    await savePinToBoard(savePinId, boardId);
    alert('Saved to board!');
    setSavePinId(null);
  };

  const handleCreateAndSaveBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim() || !savePinId) return;
    const newB = await createBoard(newBoardName.trim());
    await savePinToBoard(savePinId, newB.id);
    alert(`Created board "${newB.name}" and saved pin!`);
    setSavePinId(null);
    setNewBoardName('');
    setShowCreateBoard(false);
  };

  const handleBuyNow = (pin: any) => {
    addToCart({
      pinId: pin.id,
      title: pin.title,
      price: pin.price,
      imageUrl: pin.imageUrl,
      itemType: pin.itemType || 'product',
      quantity: 1,
      sellerId: pin.creator.id || pin.sellerId,
    });
    navigate('/cart');
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#000', color: '#fff' }}>
        <Play size={40} className="animate-pulse" style={{ color: 'var(--pinterest-red)' }} />
        <p style={{ marginTop: '12px', fontSize: '14px' }}>Loading Feed...</p>
      </div>
    );
  }

  if (pins.length === 0) {
    return (
      <div className="page-content" style={{ textAlign: 'center', padding: '60px 20px' }}>
        <Play size={48} style={{ color: 'var(--text-tertiary)', marginBottom: '12px' }} />
        <h2>No Pins Available</h2>
        <p style={{ color: 'var(--text-tertiary)', marginBottom: '20px' }}>Be the first to post a photo or video Pin!</p>
        <button type="button" className="primary" onClick={() => navigate('/create')}>
          + Post a Pin
        </button>
      </div>
    );
  }

  if (feedPins.length === 0) {
    return (
      <div className="reels-empty-state">
        <ImageIcon size={38} aria-hidden="true" />
        <h2>No {mediaFilter === 'video' ? 'videos' : 'photos'} yet</h2>
        <p>Try another filter or share the first one.</p>
        <div className="reels-empty-actions">
          <button type="button" className="secondary" onClick={() => setMediaFilter('all')}>Show all</button>
          <button type="button" className="primary" onClick={() => navigate('/create')}>Create a pin</button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="reels-feed-container"
      style={{
        height: 'calc(100vh - 60px)',
        width: '100%',
        maxWidth: '500px',
        margin: '0 auto',
        backgroundColor: '#000',
        overflowY: 'scroll',
        scrollSnapType: 'y mandatory',
        position: 'relative',
        scrollbarWidth: 'none',
      }}
    >
      <div className="reel-filter-bar" role="tablist" aria-label="Filter reels by media type">
        {([
          { value: 'all', label: 'All' },
          { value: 'video', label: 'Video' },
          { value: 'photo', label: 'Photo' },
        ] as const).map((filter) => (
          <button
            key={filter.value}
            type="button"
            role="tab"
            aria-selected={mediaFilter === filter.value}
            className="reel-filter-button"
            onClick={() => {
              setMediaFilter(filter.value);
              containerRef.current?.scrollTo({ top: 0 });
            }}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Vertical Feed items (Videos + Photos) */}
      {feedPins.map((pin) => {
        const isVideo = pin.mediaType === 'video' || pin.videoUrl;
        const likeInfo = likesState[pin.id] || { count: pin.likes || 0, liked: false };
        const videoSrc = pin.videoUrl || 'https://assets.mixkit.co/videos/preview/mixkit-hands-making-a-flower-arrangement-41566-large.mp4';

        return (
          <div
            key={pin.id}
            className="video-snap-item"
            data-pin-id={pin.id}
            style={{
              height: 'calc(100vh - 60px)',
              width: '100%',
              scrollSnapAlign: 'start',
              position: 'relative',
              backgroundColor: '#000',
              overflow: 'hidden',
            }}
          >
            {/* Media Player: Video vs Photo */}
            {isVideo ? (
              <>
                <video
                  ref={(el) => { videoRefs.current[pin.id] = el; }}
                  src={videoSrc}
                  poster={pin.imageUrl}
                  loop
                  muted={isMuted}
                  playsInline
                  onClick={() => togglePlayPause(pin.id)}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    cursor: 'pointer',
                  }}
                />

                {!isPlaying && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      backgroundColor: 'rgba(0,0,0,0.5)',
                      borderRadius: '50%',
                      padding: '16px',
                      color: '#fff',
                      pointerEvents: 'none',
                    }}
                  >
                    <Play size={36} fill="#fff" />
                  </div>
                )}

                {/* Mute/Unmute toggle */}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setIsMuted((m) => !m); }}
                  style={{
                    position: 'absolute',
                    top: '16px',
                    right: '16px',
                    zIndex: 10,
                    background: 'rgba(0,0,0,0.45)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '40px',
                    height: '40px',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    cursor: 'pointer',
                    backdropFilter: 'blur(6px)',
                  }}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? <VolumeOff size={18} /> : <Volume2 size={18} />}
                </button>
              </>
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#050505',
                }}
              >
                {/* Blurred backdrop image */}
                <img
                  src={pin.imageUrl}
                  alt={pin.title}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: 'blur(20px) brightness(0.4)',
                    transform: 'scale(1.1)',
                  }}
                />
                {/* Main Image */}
                <img
                  src={pin.imageUrl}
                  alt={pin.title}
                  style={{
                    position: 'relative',
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    zIndex: 2,
                  }}
                />
              </div>
            )}

            {/* Bottom Gradient overlay */}
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: '45%',
                background: 'linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0.4), transparent)',
                pointerEvents: 'none',
                zIndex: 3,
              }}
            />

            {/* Right Action Bar Overlay */}
            <div
              style={{
                position: 'absolute',
                right: '12px',
                bottom: '100px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '18px',
                zIndex: 5,
                color: '#fff',
              }}
            >
              {/* Creator Avatar */}
              <Link
                to={pin.creator?.isStore ? `/store/${pin.creator.storeId}` : `/profile`}
                style={{ position: 'relative', textDecoration: 'none' }}
              >
                <img
                  src={pin.creator?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${pin.sellerId}`}
                  alt={pin.creator?.name || 'Creator'}
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    border: '2px solid #fff',
                    objectFit: 'cover',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: '-6px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: 'var(--pinterest-red)',
                    borderRadius: '50%',
                    width: '18px',
                    height: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                  }}
                >
                  <Plus size={12} />
                </div>
              </Link>

              {/* Like Button */}
              <button
                type="button"
                onClick={() => handleLike(pin.id)}
                style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}
              >
                <div
                  style={{
                    backgroundColor: 'rgba(0,0,0,0.4)',
                    borderRadius: '50%',
                    padding: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Heart size={24} fill={likeInfo.liked ? 'var(--pinterest-red)' : 'none'} stroke={likeInfo.liked ? 'var(--pinterest-red)' : '#fff'} />
                </div>
                <span style={{ fontSize: '12px', fontWeight: 'bold' }}>{likeInfo.count}</span>
              </button>

              {/* Comment Button */}
              <button
                type="button"
                onClick={() => handleOpenComments(pin.id)}
                style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}
              >
                <div
                  style={{
                    backgroundColor: 'rgba(0,0,0,0.4)',
                    borderRadius: '50%',
                    padding: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MessageSquare size={24} />
                </div>
                <span style={{ fontSize: '12px', fontWeight: 'bold' }}>{pin.commentsCount || 0}</span>
              </button>

              {/* Save Button */}
              <button
                type="button"
                onClick={() => setSavePinId(pin.id)}
                style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}
              >
                <div
                  style={{
                    backgroundColor: 'rgba(0,0,0,0.4)',
                    borderRadius: '50%',
                    padding: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Bookmark size={24} />
                </div>
                <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Save</span>
              </button>
            </div>

            {/* Bottom Details Overlay */}
            <div
              style={{
                position: 'absolute',
                bottom: '24px',
                left: '16px',
                right: '70px',
                zIndex: 5,
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              {/* Creator Name & Store Badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Link
                  to={pin.creator?.isStore ? `/store/${pin.creator.storeId}` : `/profile`}
                  style={{ fontSize: '15px', fontWeight: 'bold', color: '#fff', textDecoration: 'none' }}
                >
                  @{pin.creator?.username || 'creator'}
                </Link>
                {pin.creator?.isStore && (
                  <span style={{ fontSize: '10px', padding: '2px 8px', backgroundColor: '#e7f5ff', color: '#1971c2', borderRadius: '10px', fontWeight: 'bold' }}>
                    🏪 Store
                  </span>
                )}
                {!isVideo && (
                  <span style={{ fontSize: '10px', padding: '2px 8px', backgroundColor: 'rgba(255,255,255,0.2)', color: '#fff', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <ImageIcon size={10} /> Photo
                  </span>
                )}
              </div>

              {/* Title & Description */}
              <h3 style={{ fontSize: '14px', fontWeight: '600', margin: 0, textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>
                {pin.title}
              </h3>
              <p
                style={{
                  fontSize: '12px',
                  color: 'rgba(255,255,255,0.9)',
                  margin: 0,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  lineHeight: '1.4',
                }}
              >
                {pin.description}
              </p>

              {/* Shoppable / Bookable Product Banner */}
              {(pin.isSellable || pin.isBookable) && (
                <div
                  style={{
                    marginTop: '6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '10px',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    color: '#000',
                    padding: '8px 14px',
                    borderRadius: '24px',
                    backdropFilter: 'blur(8px)',
                    width: 'fit-content',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                  }}
                >
                  {pin.isSellable ? (
                    <>
                      <ShoppingBag size={16} style={{ color: 'var(--pinterest-red)' }} />
                      <span style={{ fontSize: '13px', fontWeight: 'bold' }}>
                        ₱{pin.price ? pin.price.toFixed(2) : '0.00'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleBuyNow(pin)}
                        style={{
                          backgroundColor: 'var(--pinterest-red)',
                          color: '#fff',
                          border: 'none',
                          padding: '4px 10px',
                          borderRadius: '14px',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        Buy Now
                      </button>
                    </>
                  ) : (
                    <>
                      <Calendar size={16} style={{ color: '#1971c2' }} />
                      <span style={{ fontSize: '12px', fontWeight: 'bold' }}>
                        {pin.bookingStartingRate ? `From ₱${pin.bookingStartingRate}` : 'Bookable Service'}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/pin/${pin.id}`)}
                        style={{
                          backgroundColor: '#1971c2',
                          color: '#fff',
                          border: 'none',
                          padding: '4px 10px',
                          borderRadius: '14px',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        Book
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Music Audio Bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'rgba(255,255,255,0.8)', marginTop: '2px' }}>
                <Music size={12} className={isVideo ? 'animate-spin' : ''} />
                <span>{isVideo ? `Original Audio - ${pin.creator?.name || 'Creator'}` : `Floral Crafts Showcase`}</span>
              </div>
            </div>
          </div>
        );
      })}

      {/* Comments Drawer Modal */}
      {commentPinId && (
        <div className="save-sheet-backdrop" onClick={() => setCommentPinId(null)}>
          <div
            className="save-sheet animate-fade-in"
            style={{ maxHeight: '60vh', display: 'flex', flexDirection: 'column' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="save-sheet-header">
              <span className="save-sheet-title">Comments ({commentsList.length})</span>
              <button type="button" className="secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => setCommentPinId(null)}>
                Close
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {commentsList.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '13px', padding: '20px 0' }}>
                  No comments yet. Be the first to comment!
                </p>
              ) : (
                commentsList.map((c: any) => (
                  <div key={c.id} style={{ display: 'flex', gap: '10px' }}>
                    <img src={c.userAvatar} alt={c.userName} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 'bold' }}>{c.userName}</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-primary)', marginTop: '2px' }}>{c.text || c.content}</div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '8px', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Add a comment..."
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                style={{ flex: 1 }}
              />
              <button type="submit" className="primary" style={{ padding: '8px 16px' }}>
                Post
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Save to Board Drawer Modal */}
      {savePinId && (
        <div className="save-sheet-backdrop" onClick={() => setSavePinId(null)}>
          <div className="save-sheet animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="save-sheet-header">
              <span className="save-sheet-title">Save to Board</span>
              <button type="button" className="secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => setShowCreateBoard(!showCreateBoard)}>
                {showCreateBoard ? 'Cancel' : 'Create Board'}
              </button>
            </div>

            {showCreateBoard ? (
              <form onSubmit={handleCreateAndSaveBoard} style={{ marginBottom: '16px' }}>
                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Board Name"
                    value={newBoardName}
                    onChange={(e) => setNewBoardName(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="primary" style={{ width: '100%' }}>
                  Create &amp; Save
                </button>
              </form>
            ) : (
              <div className="save-sheet-list">
                {boards.length === 0 ? (
                  <p style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '20px 0' }}>
                    No boards found. Click Create Board above.
                  </p>
                ) : (
                  boards.map((b: any) => (
                    <div key={b.id} className="save-sheet-item" onClick={() => handleSaveToBoard(b.id)}>
                      <div className="save-sheet-info">
                        <div className="save-sheet-name">{b.name}</div>
                        <div className="save-sheet-details">{b.pins?.length || 0} Pins</div>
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
