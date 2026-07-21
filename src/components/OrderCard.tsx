import React, { useState } from 'react';
import { Package, MapPin, Calendar, Star, ChevronDown, ChevronUp } from 'lucide-react';
import { OrderStatusTracker } from './OrderStatusTracker';
import type { Order } from '../services/db';

interface OrderCardProps {
  order: any; // decorated order with pinImageUrl, pinTitle, etc.
  role: 'buyer' | 'seller';
  onUpdateStatus?: (orderId: string, status: Order['status'], extra?: { trackingNumber?: string; cancelReason?: string }) => void;
  onReview?: (orderId: string) => void;
  reviewOrderId?: string | null;
  reviewRating?: number;
  reviewComment?: string;
  setReviewRating?: (r: number) => void;
  setReviewComment?: (c: string) => void;
  onSubmitReview?: (e: React.FormEvent) => void;
  submittingReview?: boolean;
}

const statusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: '#fff9e6', text: '#e67700' },
  confirmed: { bg: '#e7f5ff', text: '#1971c2' },
  shipped: { bg: '#f3f0ff', text: '#7048e8' },
  in_progress: { bg: '#e7f5ff', text: '#1971c2' },
  delivered: { bg: '#f4fce3', text: '#5c7f12' },
  completed: { bg: '#f4fce3', text: '#5c7f12' },
  cancelled: { bg: '#fff5f5', text: '#e03131' },
};

const statusLabels: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  in_progress: 'In Progress',
  delivered: 'Delivered',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  role,
  onUpdateStatus,
  onReview,
  reviewOrderId,
  reviewRating = 5,
  reviewComment = '',
  setReviewRating,
  setReviewComment,
  onSubmitReview,
  submittingReview = false,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [showShipForm, setShowShipForm] = useState(false);
  const [trackingNum, setTrackingNum] = useState('');
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const colors = statusColors[order.status] || statusColors.pending;
  const isProduct = order.itemType === 'product';
  const isService = order.itemType === 'service';

  const formatPrice = (price: number, qty: number) => `₱${(price * qty).toFixed(2)}`;
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div style={{
      backgroundColor: 'var(--bg-primary)',
      borderRadius: '16px',
      border: '1px solid var(--border-color)',
      overflow: 'hidden',
      transition: 'box-shadow 0.2s',
    }}>
      {/* Card Header: Order ID + Status */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 16px',
        borderBottom: '1px solid var(--border-color)',
        backgroundColor: 'var(--bg-secondary)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Package size={14} color="var(--text-secondary)" />
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            Order #{order.id}
          </span>
          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>•</span>
          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
            {formatDate(order.createdAt)}
          </span>
        </div>
        <span style={{
          fontSize: '10px',
          fontWeight: 'bold',
          padding: '3px 10px',
          borderRadius: '12px',
          backgroundColor: colors.bg,
          color: colors.text,
          border: `1px solid ${colors.text}22`,
          textTransform: 'uppercase',
          letterSpacing: '0.3px',
        }}>
          {statusLabels[order.status] || order.status}
        </span>
      </div>

      {/* Product/Service Info */}
      <div style={{ padding: '14px 16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
        <img
          src={order.pinImageUrl || order.imageUrl || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" fill="%23f1f3f5"/></svg>'}
          alt={order.pinTitle || order.itemTitle}
          style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '10px', border: '1px solid var(--border-color)' }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {order.pinTitle || order.itemTitle}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            {isProduct ? `${order.quantity} × ₱${order.itemPrice.toFixed(2)}` : 'Service Booking'}
          </div>
          {isProduct && (
            <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--pinterest-red)', marginTop: '4px' }}>
              {formatPrice(order.itemPrice, order.quantity)}
            </div>
          )}
          {isService && order.bookingSlot && (
            <div style={{ fontSize: '11px', color: 'var(--pinterest-red)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={12} />
              {order.bookingSlot}
            </div>
          )}
        </div>
      </div>

      {/* Status Tracker */}
      <div style={{ padding: '8px 16px 16px' }}>
        <OrderStatusTracker order={order} />
      </div>

      {/* Shipping Address */}
      {order.shippingAddress && (
        <div style={{
          margin: '0 16px 12px',
          padding: '10px 12px',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: '10px',
          fontSize: '11px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '8px',
        }}>
          <MapPin size={14} color="var(--pinterest-red)" style={{ marginTop: '1px', flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '2px' }}>Shipping Address</div>
            <div style={{ color: 'var(--text-secondary)' }}>{order.shippingAddress}</div>
          </div>
        </div>
      )}

      {/* Notes */}
      {order.notes && (
        <div style={{
          margin: '0 16px 12px',
          padding: '10px 12px',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: '10px',
          fontSize: '11px',
        }}>
          <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>Note: </span>
          <span style={{ color: 'var(--text-secondary)' }}>{order.notes}</span>
        </div>
      )}

      {/* Expand/Collapse Details */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '4px',
          width: '100%',
          padding: '8px',
          border: 'none',
          borderTop: '1px solid var(--border-color)',
          backgroundColor: 'transparent',
          color: 'var(--text-secondary)',
          fontSize: '12px',
          cursor: 'pointer',
        }}
      >
        {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        {expanded ? 'Hide Details' : 'View Details'}
      </button>

      {expanded && (
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11px' }}>
            <div>
              <span style={{ color: 'var(--text-tertiary)' }}>Type:</span>{' '}
              <span style={{ fontWeight: 'bold' }}>{isProduct ? 'Product' : 'Service'}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-tertiary)' }}>Qty:</span>{' '}
              <span style={{ fontWeight: 'bold' }}>{order.quantity}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-tertiary)' }}>Unit Price:</span>{' '}
              <span style={{ fontWeight: 'bold' }}>₱{order.itemPrice.toFixed(2)}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-tertiary)' }}>Total:</span>{' '}
              <span style={{ fontWeight: 'bold', color: 'var(--pinterest-red)' }}>₱{(order.itemPrice * order.quantity).toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {/* ===== SELLER ACTIONS ===== */}
        {role === 'seller' && (
          <>
            {order.status === 'pending' && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="primary"
                  style={{ flex: 1, padding: '10px', borderRadius: '24px', fontSize: '13px', fontWeight: 'bold' }}
                  onClick={() => onUpdateStatus?.(order.id, 'confirmed')}
                >
                  ✅ Confirm Order
                </button>
                <button
                  type="button"
                  className="secondary"
                  style={{ flex: 1, padding: '10px', borderRadius: '24px', fontSize: '13px', fontWeight: 'bold', color: '#e03131' }}
                  onClick={() => setShowCancelForm(true)}
                >
                  ✕ Cancel
                </button>
              </div>
            )}

            {order.status === 'confirmed' && isProduct && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {!showShipForm ? (
                  <button
                    type="button"
                    className="primary"
                    style={{ width: '100%', padding: '10px', borderRadius: '24px', fontSize: '13px', fontWeight: 'bold' }}
                    onClick={() => setShowShipForm(true)}
                  >
                    📦 Ship Order
                  </button>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Tracking Number</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. J&T Express 123456789"
                      value={trackingNum}
                      onChange={(e) => setTrackingNum(e.target.value)}
                      style={{ fontSize: '13px' }}
                    />
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="secondary"
                        style={{ flex: 1, padding: '8px', borderRadius: '16px', fontSize: '12px' }}
                        onClick={() => { setShowShipForm(false); setTrackingNum(''); }}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="primary"
                        style={{ flex: 1, padding: '8px', borderRadius: '16px', fontSize: '12px' }}
                        onClick={() => {
                          if (!trackingNum.trim()) { alert('Please enter a tracking number'); return; }
                          onUpdateStatus?.(order.id, 'shipped', { trackingNumber: trackingNum.trim() });
                          setShowShipForm(false);
                          setTrackingNum('');
                        }}
                      >
                        Confirm Ship
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {order.status === 'confirmed' && isService && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="primary"
                  style={{ flex: 1, padding: '10px', borderRadius: '24px', fontSize: '13px', fontWeight: 'bold' }}
                  onClick={() => onUpdateStatus?.(order.id, 'in_progress')}
                >
                  🔧 Start Service
                </button>
                <button
                  type="button"
                  className="secondary"
                  style={{ flex: 1, padding: '10px', borderRadius: '24px', fontSize: '13px', fontWeight: 'bold', color: '#e03131' }}
                  onClick={() => setShowCancelForm(true)}
                >
                  ✕ Cancel
                </button>
              </div>
            )}

            {order.status === 'in_progress' && (
              <button
                type="button"
                className="primary"
                style={{ width: '100%', padding: '10px', borderRadius: '24px', fontSize: '13px', fontWeight: 'bold', backgroundColor: '#5c7f12', border: '1px solid #5c7f12' }}
                onClick={() => onUpdateStatus?.(order.id, 'completed')}
              >
                ✅ Mark Completed
              </button>
            )}

            {order.status === 'shipped' && (
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center', padding: '4px 0' }}>
                Waiting for buyer to confirm delivery...
              </div>
            )}
          </>
        )}

        {/* ===== BUYER ACTIONS ===== */}
        {role === 'buyer' && (
          <>
            {order.status === 'pending' && (
              <button
                type="button"
                className="secondary"
                style={{ width: '100%', padding: '10px', borderRadius: '24px', fontSize: '13px', fontWeight: 'bold', color: '#e03131' }}
                onClick={() => setShowCancelForm(true)}
              >
                ✕ Cancel Order
              </button>
            )}

            {order.status === 'shipped' && (
              <button
                type="button"
                className="primary"
                style={{ width: '100%', padding: '10px', borderRadius: '24px', fontSize: '13px', fontWeight: 'bold' }}
                onClick={() => onUpdateStatus?.(order.id, 'delivered')}
              >
                📬 Confirm Receipt
              </button>
            )}

            {order.status === 'completed' && !order.reviewId && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {reviewOrderId === order.id ? (
                  <form onSubmit={onSubmitReview} style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Rating:</span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                            onClick={() => setReviewRating?.(star)}
                          >
                            <Star size={18} fill={star <= reviewRating ? '#fcc419' : 'none'} color={star <= reviewRating ? '#fcc419' : '#dee2e6'} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      className="form-textarea"
                      placeholder="Write a review for this order..."
                      rows={2}
                      style={{ fontSize: '12px' }}
                      value={reviewComment}
                      onChange={(e) => setReviewComment?.(e.target.value)}
                      required
                    />
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button type="button" className="secondary" style={{ flex: 1, padding: '8px', borderRadius: '16px', fontSize: '12px' }} onClick={() => onReview?.('')}>Cancel</button>
                      <button type="submit" className="primary" disabled={submittingReview} style={{ flex: 1, padding: '8px', borderRadius: '16px', fontSize: '12px' }}>Submit</button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="primary"
                    style={{ width: '100%', padding: '10px', borderRadius: '24px', fontSize: '13px', fontWeight: 'bold' }}
                    onClick={() => onReview?.(order.id)}
                  >
                    ⭐ Write a Review
                  </button>
                )}
              </div>
            )}

            {order.status === 'completed' && order.reviewId && (
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textAlign: 'center', padding: '4px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <Star size={12} fill="#fcc419" color="#fcc419" /> Review submitted
              </div>
            )}

            {(order.status === 'confirmed' || order.status === 'delivered') && (
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center', padding: '4px 0' }}>
                {order.status === 'confirmed' && 'Seller has confirmed. Waiting for shipment...'}
                {order.status === 'delivered' && 'Delivery confirmed! Waiting for seller to finalize...'}
              </div>
            )}
          </>
        )}

        {/* Cancel Form (shared) */}
        {showCancelForm && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px', backgroundColor: '#fff5f5', borderRadius: '12px', border: '1px solid #ffc9c9' }}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#e03131' }}>Cancel Reason</label>
            <input
              type="text"
              className="form-input"
              placeholder="Why are you cancelling?"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              style={{ fontSize: '13px' }}
            />
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="secondary"
                style={{ flex: 1, padding: '8px', borderRadius: '16px', fontSize: '12px' }}
                onClick={() => { setShowCancelForm(false); setCancelReason(''); }}
              >
                Go Back
              </button>
              <button
                type="button"
                className="primary"
                style={{ flex: 1, padding: '8px', borderRadius: '16px', fontSize: '12px', backgroundColor: '#e03131', border: '1px solid #e03131' }}
                onClick={() => {
                  if (!cancelReason.trim()) { alert('Please provide a reason'); return; }
                  onUpdateStatus?.(order.id, 'cancelled', { cancelReason: cancelReason.trim() });
                  setShowCancelForm(false);
                  setCancelReason('');
                }}
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
