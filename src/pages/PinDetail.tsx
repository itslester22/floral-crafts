import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Heart, MessageSquare, Star, ShoppingCart, Calendar, CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { usePin, useBoards, useCart, useFollow, sendMessage, sendBookingRequest, updatePin, deletePin } from '../services/db';
import { PinDetailSkeleton } from '../components/Skeleton';

export const PinDetail: React.FC = () => {
  const { pinId } = useParams<{ pinId: string }>();
  const navigate = useNavigate();
  const { pin, addComment, toggleLike, refreshPin } = usePin(pinId || '');
  const { boards, createBoard, savePinToBoard } = useBoards();
  const { addToCart } = useCart();
  const { following, toggleFollow } = useFollow(pin?.creator?.id || '');

  // Save to Board state
  const [showSaveSheet, setShowSaveSheet] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [showNewBoardForm, setShowNewBoardForm] = useState(false);
  const [showEditListing, setShowEditListing] = useState(false);
  const [showDeleteListing, setShowDeleteListing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editSellable, setEditSellable] = useState(false);
  const [editBookable, setEditBookable] = useState(false);
  const [editError, setEditError] = useState('');
  const [savingListing, setSavingListing] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deletingListing, setDeletingListing] = useState(false);

  // Booking & Purchase state
  const [selectedSlot, setSelectedSlot] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [buyerNotes, setBuyerNotes] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingRequested, setBookingRequested] = useState(false);
  const [bookingLoading] = useState(false);

  // Comment Form state
  const [commentText, setCommentText] = useState('');
  const [rating, setRating] = useState<number>(5);

  // Order confirmation modal state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmType, setConfirmType] = useState<'buy' | 'book'>('buy');
  const [confirming, setConfirming] = useState(false);

  const currentUserId = localStorage.getItem('profile_active_uid') || '';

  if (!pin) {
    return (
      <div className="page-content animate-fade-in">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
          <button type="button" className="pin-icon-btn" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} />
          </button>
        </div>
        <PinDetailSkeleton />
      </div>
    );
  }

  const isOwnPin = currentUserId === pin.creator.id;

  const handleLike = () => {
    toggleLike();
  };

  const openEditListing = () => {
    setEditTitle(pin.title);
    setEditDescription(pin.description);
    setEditPrice(String(pin.price || pin.bookingStartingRate || ''));
    setEditSellable(Boolean(pin.isSellable));
    setEditBookable(Boolean(pin.isBookable));
    setEditError('');
    setShowEditListing(true);
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = editTitle.trim();
    const description = editDescription.trim();
    if (!title) {
      setEditError('Add a title that describes the photo.');
      return;
    }
    const price = Number(editPrice);
    if ((editSellable || editBookable) && (!Number.isFinite(price) || price < 1)) {
      setEditError('Enter a price of at least ₱1.');
      return;
    }
    setSavingListing(true);
    setEditError('');
    try {
      await updatePin(pin.id, {
        title,
        description,
        ...(editSellable || editBookable ? { price } : {}),
        isSellable: editSellable,
        isBookable: editBookable,
        itemType: editBookable ? 'service' : 'product',
        bookingStartingRate: editBookable ? price : undefined,
      });
      await refreshPin();
      setShowEditListing(false);
    } catch (error) {
      console.error(error);
      setEditError('Could not save the listing. Please try again.');
    } finally {
      setSavingListing(false);
    }
  };

  const handleDeleteListing = async () => {
    setDeletingListing(true);
    setDeleteError('');
    try {
      await deletePin(pin.id);
      navigate('/', { replace: true });
    } catch (error) {
      console.error(error);
      setDeleteError('Could not delete the listing. Please try again.');
    } finally {
      setDeletingListing(false);
    }
  };

  const handleChatCreator = async () => {
    if (!currentUserId) {
      alert('Please log in to chat with creators!');
      return;
    }
    if (isOwnPin) return;
    await sendMessage(
      currentUserId,
      pin.creator.id,
      `Hi! I saw your post "${pin.title}" and would like to ask about it.`,
      'text'
    );
    navigate('/inbox');
  };

  // Book appointment — opens confirmation modal
  const handleBookAppointment = async () => {
    if (!currentUserId) {
      alert('Please log in to book an appointment!');
      return;
    }
    if (isOwnPin) return;
    openBookingConfirm();
  };

  // Buy Now — add to cart and go to cart
  const handleAddToCart = () => {
    if (!pin.isSellable) return;
    addToCart({
      pinId: pin.id,
      title: pin.title,
      price: pin.price,
      imageUrl: pin.imageUrl,
      quantity,
      sellerId: pin.creator.id || pin.sellerId,
      itemType: 'product',
    });
    alert(`"${pin.title}" added to cart!`);
  };

  // Show confirmation modal for buy
  const handleBuyNow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.isSellable) return;
    setConfirmType('buy');
    setShowConfirmModal(true);
  };

  // Actually place the buy order after confirmation
  const confirmBuyNow = async () => {
    if (!pin) return;
    setConfirming(true);
    addToCart({
      pinId: pin.id,
      title: pin.title,
      price: pin.price,
      imageUrl: pin.imageUrl,
      quantity,
      sellerId: pin.creator.id || pin.sellerId,
      itemType: 'product',
    });
    // Small delay for UX feel
    await new Promise(r => setTimeout(r, 500));
    setConfirming(false);
    setShowConfirmModal(false);
    navigate('/cart');
  };

  // Show confirmation modal for booking
  const openBookingConfirm = () => {
    if (!pin?.isBookable) return;
    setConfirmType('book');
    setShowConfirmModal(true);
  };

  // Actually place booking after confirmation
  const confirmBooking = async () => {
    if (!pin) return;
    setConfirming(true);
    try {
      await sendBookingRequest(
        currentUserId,
        pin.creator.id,
        pin.title,
        pin.id,
        pin.imageUrl,
        pin.price,
        selectedSlot || undefined,
        bookingNotes || undefined
      );
      setBookingRequested(true);
    } catch (e) {
      console.error(e);
      alert('Failed to send booking request. Please try again.');
    }
    setConfirming(false);
    setShowConfirmModal(false);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(commentText.trim(), pin.isShoppable ? rating : undefined);
    setCommentText('');
    alert('Review submitted!');
  };

  const handleFollow = async () => {
    await toggleFollow();
    alert(following ? `Unfollowed ${pin.creator.name}` : `Following ${pin.creator.name}!`);
  };

  return (
    <div className="page-content animate-fade-in" style={{ paddingBottom: '32px' }}>
      {/* Top Header Back Button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', justifyContent: 'space-between' }}>
        <button type="button" className="pin-icon-btn" onClick={() => navigate(-1)} title="Back">
          <ArrowLeft size={20} />
        </button>
        <div style={{ display: 'flex', gap: '8px' }}>
          {isOwnPin && (
            <>
              <button
                type="button"
                className="secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '12px' }}
                onClick={openEditListing}
              >
                <Pencil size={14} />
                Edit listing
              </button>
              <button
                type="button"
                className="secondary"
                aria-label="Delete listing"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '12px', color: 'var(--pinterest-red)' }}
                onClick={() => { setDeleteError(''); setShowDeleteListing(true); }}
              >
                <Trash2 size={14} />
                Delete listing
              </button>
            </>
          )}
          <button
            type="button"
            className="secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '12px' }}
            onClick={() => setShowSaveSheet(true)}
          >
            Save
          </button>
        </div>
      </div>

      {showEditListing && (
        <div className="save-sheet-backdrop" onClick={() => !savingListing && setShowEditListing(false)}>
          <form
            className="save-sheet-content"
            aria-label="Edit listing details"
            onSubmit={handleSaveListing}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '440px', padding: '24px', borderRadius: '20px' }}
          >
            <h2 style={{ margin: '0 0 6px', fontSize: '20px', color: 'var(--text-primary)' }}>Edit listing</h2>
            <p style={{ margin: '0 0 18px', fontSize: '13px', color: 'var(--text-secondary)' }}>
              Match the title and description to the photo buyers see.
            </p>
            {editError && <div className="auth-error" role="alert">{editError}</div>}
            <div className="form-group">
              <label htmlFor="listing-edit-title">Title</label>
              <input
                id="listing-edit-title"
                className="form-input"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                maxLength={80}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="listing-edit-description">Description</label>
              <textarea
                id="listing-edit-description"
                className="form-textarea"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                maxLength={500}
                rows={4}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', margin: '4px 0 12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                <input type="checkbox" checked={editSellable} onChange={(e) => setEditSellable(e.target.checked)} />
                Sell product
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                <input type="checkbox" checked={editBookable} onChange={(e) => setEditBookable(e.target.checked)} />
                Accept booking requests
              </label>
              {(editSellable || editBookable) && (
                <div className="form-group" style={{ margin: 0 }}>
                  <label htmlFor="listing-edit-price">Price (₱)</label>
                  <input
                    id="listing-edit-price"
                    className="form-input"
                    type="number"
                    min="1"
                    step="1"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    required
                  />
                </div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
              <button type="button" className="secondary" disabled={savingListing} onClick={() => setShowEditListing(false)}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={savingListing}>
                {savingListing ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showDeleteListing && isOwnPin && (
        <div className="save-sheet-backdrop" onClick={() => !deletingListing && setShowDeleteListing(false)}>
          <div
            className="save-sheet-content"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-listing-title"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '420px', padding: '24px', borderRadius: '20px' }}
          >
            <h2 id="delete-listing-title" style={{ margin: '0 0 8px', fontSize: '20px', color: 'var(--text-primary)' }}>
              Delete this listing?
            </h2>
            <p style={{ margin: '0 0 18px', fontSize: '13px', color: 'var(--text-secondary)' }}>
              “{pin.title}” will be removed from your listings. This can’t be undone.
            </p>
            {deleteError && <div className="auth-error" role="alert">{deleteError}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
              <button type="button" className="secondary" disabled={deletingListing} onClick={() => setShowDeleteListing(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                disabled={deletingListing}
                onClick={handleDeleteListing}
                style={{ backgroundColor: 'var(--pinterest-red)' }}
              >
                {deletingListing ? 'Deleting…' : 'Delete listing'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Pin Media (Image or Video) */}
        <div style={{ borderRadius: '16px', overflow: 'hidden', maxHeight: '480px', backgroundColor: '#000' }}>
          {(pin.mediaType === 'video' || pin.videoUrl) ? (
            <video
              src={pin.videoUrl || pin.imageUrl}
              poster={pin.imageUrl}
              controls
              autoPlay
              loop
              style={{ width: '100%', objectFit: 'cover', maxHeight: '480px', display: 'block' }}
            />
          ) : (
            <img
              src={pin.imageUrl}
              alt={pin.title}
              style={{ width: '100%', objectFit: 'cover', maxHeight: '480px', display: 'block' }}
            />
          )}
        </div>

        <div style={{ textAlign: 'left' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 'bold', margin: '0 0 8px', lineHeight: '1.2' }}>{pin.title}</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5', margin: '0 0 12px' }}>{pin.description}</p>

          {/* Tags: category + type badges */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
            <span style={{ fontSize: '11px', backgroundColor: 'var(--bg-secondary)', padding: '3px 8px', borderRadius: '12px', color: 'var(--text-secondary)' }}>
              {pin.category}
            </span>
            {pin.isSellable && (
              <span style={{ fontSize: '11px', backgroundColor: '#fff3cd', color: '#856404', padding: '3px 8px', borderRadius: '12px' }}>
                🛍️ For Sale
              </span>
            )}
            {pin.isBookable && (
              <span style={{ fontSize: '11px', backgroundColor: '#d1ecf1', color: '#0c5460', padding: '3px 8px', borderRadius: '12px' }}>
                📅 Bookable
              </span>
            )}
          </div>

          {/* Like + Save count */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <button
              type="button"
              className="secondary"
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '12px' }}
              onClick={handleLike}
            >
              <Heart size={14} fill="var(--pinterest-red)" stroke="var(--pinterest-red)" />
              Like ({pin.likes})
            </button>
            <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
              Saved {pin.savedCount} times
            </span>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '16px 0' }} />

          {/* Creator Profile */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <Link
              to={pin.creator.isStore && (pin.storeId || pin.creator.storeId) ? `/store/${pin.storeId || pin.creator.storeId}` : `/profile`}
              style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'inherit' }}
            >
              <img
                src={pin.creator.avatar}
                alt={pin.creator.name}
                style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }}
              />
              <div>
                <div style={{ fontSize: '14px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {pin.creator.name}
                  {pin.creator.isStore && (
                    <span style={{ fontSize: '10px', padding: '2px 6px', backgroundColor: '#e7f5ff', color: '#1971c2', borderRadius: '10px', fontWeight: 'bold' }}>
                      🏪 Store
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>@{pin.creator.username}</div>
              </div>
            </Link>
            {!isOwnPin && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className={following ? 'secondary active' : 'primary'}
                  style={{ padding: '8px 14px', fontSize: '13px' }}
                  onClick={handleFollow}
                >
                  {following ? 'Following' : 'Follow'}
                </button>
                <button
                  type="button"
                  className="secondary"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '13px' }}
                  onClick={handleChatCreator}
                >
                  <MessageSquare size={14} />
                  Message
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ─── SELL SECTION ─── */}
        {pin.isSellable && (
          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '16px', borderRadius: '16px', textAlign: 'left', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>
                🛍️ Buy This Product
              </span>
              <span style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--pinterest-red)' }}>
                ₱{pin.price.toFixed(2)}
              </span>
            </div>

            {!isOwnPin && (
              <form onSubmit={handleBuyNow} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label htmlFor="purchase-qty" style={{ fontSize: '12px' }}>Quantity</label>
                  <input
                    type="number"
                    id="purchase-qty"
                    className="form-input"
                    style={{ backgroundColor: 'var(--bg-primary)' }}
                    min="1"
                    max={pin.stockCount || 100}
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value, 10))}
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label htmlFor="buy-notes" style={{ fontSize: '12px' }}>Special requests (optional)</label>
                  <input
                    type="text"
                    id="buy-notes"
                    className="form-input"
                    style={{ backgroundColor: 'var(--bg-primary)' }}
                    placeholder="e.g. color preferences, sizing..."
                    value={buyerNotes}
                    onChange={(e) => setBuyerNotes(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="secondary"
                    onClick={handleAddToCart}
                    style={{ flex: 1, padding: '10px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', borderRadius: '24px', fontWeight: 'bold' }}
                  >
                    <ShoppingCart size={14} />
                    Add to Cart
                  </button>
                  <button
                    type="submit"
                    className="primary"
                    style={{ flex: 1, padding: '10px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', borderRadius: '24px', fontWeight: 'bold' }}
                  >
                    <ShoppingCart size={14} />
                    Buy Now
                  </button>
                </div>
              </form>
            )}
            {isOwnPin && (
              <p style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>This is your listing.</p>
            )}
          </div>
        )}

        {/* ─── BOOKING SECTION ─── */}
        {pin.isBookable && (
          <div style={{ backgroundColor: 'var(--booking-bg)', padding: '16px', borderRadius: '16px', textAlign: 'left', border: '1px solid var(--booking-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--booking-text)' }}>
                📅 Book an Appointment
              </span>
              {pin.bookingStartingRate ? (
                <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--booking-text)' }}>
                  Rates start at ₱{pin.bookingStartingRate.toFixed(2)}
                </span>
              ) : pin.isSellable ? null : (
                <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                  Pricing via chat
                </span>
              )}
            </div>
            <p style={{ fontSize: '12px', color: 'var(--booking-instruction)', marginBottom: '12px' }}>
              Request an appointment and the seller will reach out to confirm details through chat.
            </p>

            {!isOwnPin && (
              bookingRequested ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-secondary)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <CheckCircle2 size={16} color="var(--booking-text)" />
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--booking-text)' }}>Booking Request Sent!</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>The seller has been notified.</div>
                  </div>
                  <button
                    type="button"
                    className="secondary"
                    style={{ marginLeft: 'auto', fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                    onClick={() => navigate('/inbox')}
                  >
                    <MessageSquare size={12} />
                    Open Chat
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* Slot selection if available */}
                  {pin.bookingSlots && pin.bookingSlots.length > 0 && (
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '6px', color: 'var(--booking-text)' }}>
                        Preferred Time Slot (optional):
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '6px' }}>
                        {pin.bookingSlots.map((slot: string) => {
                          const isSelected = selectedSlot === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setSelectedSlot(isSelected ? '' : slot)}
                              style={{
                                padding: '8px 6px',
                                borderRadius: '8px',
                                border: isSelected ? '2px solid var(--booking-text)' : '1px solid var(--booking-border)',
                                backgroundColor: isSelected ? 'var(--bg-secondary)' : 'var(--bg-primary)',
                                color: isSelected ? 'var(--booking-text)' : 'var(--text-primary)',
                                fontWeight: isSelected ? 'bold' : 'normal',
                                cursor: 'pointer',
                                fontSize: '11px',
                                textAlign: 'center',
                                transition: 'all 0.2s',
                              }}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px', color: 'var(--booking-text)' }}>
                      Message / Notes (optional):
                    </label>
                    <textarea
                      className="form-textarea"
                      placeholder="e.g. preferred style, occasion, special requirements..."
                      rows={2}
                      style={{ fontSize: '12px', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                      value={bookingNotes}
                      onChange={(e) => setBookingNotes(e.target.value)}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleBookAppointment}
                    disabled={bookingLoading}
                    style={{
                      backgroundColor: 'var(--booking-text)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '24px',
                      padding: '12px',
                      fontSize: '14px',
                      fontWeight: 'bold',
                      cursor: bookingLoading ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      opacity: bookingLoading ? 0.7 : 1,
                      transition: 'all 0.2s',
                    }}
                  >
                    <Calendar size={16} />
                    {bookingLoading ? 'Sending Request...' : 'Request Appointment'}
                  </button>
                </div>
              )
            )}
            {isOwnPin && (
              <p style={{ fontSize: '12px', color: 'var(--booking-text)' }}>Clients can request bookings on this pin.</p>
            )}
          </div>
        )}

        {/* Reviews and Comments Section */}
        <div style={{ textAlign: 'left', marginTop: '12px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
            <MessageSquare size={16} />
            Comments &amp; Reviews ({pin.comments.length})
          </h3>

          {/* Add review form */}
          <form onSubmit={handleAddComment} style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
            <textarea
              className="form-textarea"
              placeholder="Leave a comment or review..."
              rows={2}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              required
            />

            {pin.isShoppable && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Rating:</span>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      style={{ background: 'none', padding: 0, color: star <= rating ? '#fcc419' : 'var(--text-tertiary)' }}
                      onClick={() => setRating(star)}
                    >
                      <Star size={18} fill={star <= rating ? '#fcc419' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button type="submit" className="secondary" style={{ alignSelf: 'flex-end', fontSize: '12px', padding: '6px 12px' }}>
              Post
            </button>
          </form>

          {/* List of comments */}
          {pin.comments.length === 0 ? (
            <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', textAlign: 'center', padding: '12px 0' }}>
              No comments yet. Be the first to share your thoughts!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {pin.comments.map((com: any) => (
                <div key={com.id} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <img
                    src={com.userAvatar}
                    alt={com.userName}
                    style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <div style={{ flex: 1, backgroundColor: 'var(--bg-secondary)', padding: '10px', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 'bold' }}>{com.userName}</span>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>{com.timestamp}</span>
                    </div>
                    {com.rating && (
                      <div style={{ display: 'flex', gap: '2px', marginBottom: '4px' }}>
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            size={10}
                            fill={idx < com.rating! ? '#fcc419' : 'none'}
                            color={idx < com.rating! ? '#fcc419' : 'var(--text-tertiary)'}
                          />
                        ))}
                      </div>
                    )}
                    <p style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.4' }}>
                      {com.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Save to Board Bottom-sheet Drawer */}
      {showSaveSheet && (
        <div className="save-sheet-backdrop" onClick={() => { setShowSaveSheet(false); setShowNewBoardForm(false); setNewBoardName(''); }}>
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
              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!newBoardName.trim()) return;
                const newB = await createBoard(newBoardName.trim());
                await savePinToBoard(pin.id, newB.id);
                alert(`Created board "${newB.name}" and saved pin!`);
                setShowSaveSheet(false);
                setShowNewBoardForm(false);
                setNewBoardName('');
              }} style={{ marginBottom: '16px' }}>
                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label htmlFor="board-name-detail">Board Name</label>
                  <input
                    type="text"
                    id="board-name-detail"
                    className="form-input"
                    placeholder='e.g., "Inspiration"'
                    value={newBoardName}
                    onChange={(e) => setNewBoardName(e.target.value)}
                    required
                    autoFocus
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
                  boards.map((board: any) => (
                    <div
                      key={board.id}
                      className="save-sheet-item"
                      onClick={async () => {
                        await savePinToBoard(pin.id, board.id);
                        alert(`Saved "${pin.title}" to board!`);
                        setShowSaveSheet(false);
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <img
                          src={board.coverUrl || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f3f5"/></svg>'}
                          alt={board.name}
                          className="save-sheet-thumb"
                        />
                        <div className="save-sheet-info">
                          <div className="save-sheet-name">{board.name}</div>
                          <div className="save-sheet-details">{board.pinIds.length} Pins</div>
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

      {/* ─── ORDER CONFIRMATION MODAL ─── */}
      {showConfirmModal && pin && (
        <div className="save-sheet-backdrop" onClick={() => !confirming && setShowConfirmModal(false)}>
          <div
            className="save-sheet-content"
            style={{ maxWidth: '360px', maxHeight: '80vh', padding: '24px', borderRadius: '20px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>
                {confirmType === 'buy' ? '🛒' : '📅'}
              </div>
              <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                {confirmType === 'buy' ? 'Confirm Your Order' : 'Confirm Booking Request'}
              </h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {confirmType === 'buy'
                  ? 'Please review your order details below before proceeding to checkout.'
                  : 'Please review your booking request below. The seller will confirm availability via chat.'}
              </p>
            </div>

            {/* Order Summary Card */}
            <div style={{
              backgroundColor: 'var(--bg-primary)',
              borderRadius: '12px',
              padding: '14px',
              marginBottom: '20px',
              border: '1px solid var(--border-color)'
            }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <img
                  src={pin.imageUrl}
                  alt={pin.title}
                  style={{ width: '56px', height: '56px', borderRadius: '10px', objectFit: 'cover' }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 'bold', fontSize: '14px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {pin.title}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    by {pin.creator.name || pin.storeName}
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '12px', paddingTop: '12px' }}>
                {confirmType === 'buy' ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      <span>Unit Price</span>
                      <span>₱{pin.price.toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      <span>Quantity</span>
                      <span>{quantity}</span>
                    </div>
                    {buyerNotes && (
                      <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '6px' }}>
                        Note: "{buyerNotes}"
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '16px', color: 'var(--text-primary)', borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '4px' }}>
                      <span>Total</span>
                      <span style={{ color: 'var(--pinterest-red)' }}>₱{(pin.price * quantity).toFixed(2)}</span>
                    </div>
                  </>
                ) : (
                  <>
                    {selectedSlot && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                        <span>Preferred Date/Time</span>
                        <span>{selectedSlot}</span>
                      </div>
                    )}
                    {bookingNotes && (
                      <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                        Note: "{bookingNotes}"
                      </div>
                    )}
                    {!selectedSlot && !bookingNotes && (
                      <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', textAlign: 'center' }}>
                        No additional details provided.
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="secondary"
                disabled={confirming}
                onClick={() => setShowConfirmModal(false)}
                style={{ flex: 1, padding: '12px', borderRadius: '24px', fontWeight: 'bold', fontSize: '14px' }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                disabled={confirming}
                onClick={confirmType === 'buy' ? confirmBuyNow : confirmBooking}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '24px',
                  fontWeight: 'bold',
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {confirming ? (
                  <>
                    <span className="spinner" style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                    Processing...
                  </>
                ) : (
                  confirmType === 'buy' ? `Pay ₱${(pin.price * quantity).toFixed(2)}` : 'Send Request'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
