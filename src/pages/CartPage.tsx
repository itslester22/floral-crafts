import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trash2, Plus, Minus, CreditCard, Calendar, CheckCircle, ShoppingBag } from 'lucide-react';
import { useCart, useOrders } from '../services/db';
import { CartItemSkeleton } from '../components/Skeleton';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { cartItems, removeFromCart, updateQuantity, clearCart } = useCart();
  const { createOrder } = useOrders();

  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'checkout' | 'success'>('cart');

  // Checkout form state
  const [email, setEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [checkoutNotes, setCheckoutNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [screenLoading, setScreenLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setScreenLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);


  // Calculations
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.08;
  const hasPhysical = cartItems.some(i => i.itemType === 'product');
  const shipping = hasPhysical ? (subtotal > 50 ? 0 : 4.99) : 0;
  const total = subtotal + tax + shipping;

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    const formatted = value.match(/.{1,4}/g)?.join(' ') || value;
    setCardNumber(formatted.slice(0, 19));
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 2) {
      setCardExpiry(value);
    } else {
      setCardExpiry(`${value.slice(0, 2)}/${value.slice(2, 4)}`);
    }
  };

  const handleCvcChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setCardCvc(value.slice(0, 4));
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) return;

    setLoading(true);

    try {
      // Loop through cart items and place individual orders in DB
      for (const item of cartItems) {
        const orderNotes = [
          checkoutNotes,
          item.itemType === 'product' ? `Shipping Address: ${shippingAddress}` : `Service Booking Slot: ${item.bookingSlot}`,
          `Payment info: Card ending in ${cardNumber.slice(-4)}`
        ].filter(Boolean).join(' | ');

        await createOrder(
          {
            id: item.pinId,
            title: item.title,
            price: item.price,
            imageUrl: item.imageUrl,
            creator: { id: item.sellerId }
          } as any,
          item.itemType === 'service' ? 'book' : 'buy',
          item.bookingSlot,
          orderNotes,
          item.quantity
        );
      }

      clearCart();
      setCheckoutStep('success');
    } catch (err) {
      console.error(err);
      alert('Checkout failed, please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (checkoutStep === 'success') {
    return (
      <div className="page-content animate-fade-in" style={{ textAlign: 'center', padding: '40px 16px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'rgba(46, 204, 113, 0.1)', color: '#2ecc71', marginBottom: '20px' }}>
          <CheckCircle size={36} />
        </div>
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>Thank You for Your Order!</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginBottom: '24px', maxWidth: '400px', margin: '0 auto 24px' }}>
          Your purchase has been placed successfully. You can track its progress and leave reviews under the Order History section of your profile.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxWidth: '280px', margin: '0 auto' }}>
          <button type="button" className="primary" onClick={() => navigate('/profile')} style={{ borderRadius: '24px', padding: '12px' }}>
            Go to Order History
          </button>
          <button type="button" className="secondary" onClick={() => navigate('/')} style={{ borderRadius: '24px', padding: '12px' }}>
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content animate-fade-in" style={{ paddingBottom: '40px' }}>
      {/* Top Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <button
          type="button"
          className="pin-icon-btn"
          onClick={() => {
            if (checkoutStep === 'checkout') {
              setCheckoutStep('cart');
            } else {
              navigate(-1);
            }
          }}
          title="Back"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>
          {checkoutStep === 'cart' ? 'Shopping Cart' : 'Checkout'}
        </h1>
      </div>

      {screenLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <CartItemSkeleton />
          <CartItemSkeleton />
          <CartItemSkeleton />
        </div>
      ) : cartItems.length === 0 && checkoutStep === 'cart' ? (
        <div style={{ textAlign: 'center', padding: '60px 16px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-tertiary)', marginBottom: '16px' }}>
            <ShoppingBag size={28} />
          </div>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '6px' }}>Your Cart is Empty</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
            Explore flowers, crochet, plushies, and custom creations to fill it up!
          </p>
          <button type="button" className="primary" onClick={() => navigate('/')} style={{ borderRadius: '24px', padding: '10px 24px' }}>
            Explore Creations
          </button>
        </div>
      ) : checkoutStep === 'cart' ? (
        /* Cart View */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {cartItems.map((item) => (
              <div
                key={`${item.pinId}-${item.bookingSlot || ''}`}
                style={{
                  display: 'flex',
                  gap: '12px',
                  backgroundColor: 'var(--bg-secondary)',
                  padding: '12px',
                  borderRadius: '16px',
                  alignItems: 'flex-start'
                }}
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  style={{ width: '70px', height: '70px', borderRadius: '12px', objectFit: 'cover' }}
                />
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: 'bold', margin: '0 0 4px', color: 'var(--text-primary)' }}>
                    {item.title}
                  </h3>
                  
                  {item.itemType === 'service' && item.bookingSlot && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', backgroundColor: 'var(--bg-primary)', padding: '4px 8px', borderRadius: '6px', fontSize: '11px', color: 'var(--pinterest-red)', marginBottom: '8px', border: '1px solid rgba(230, 0, 35, 0.1)' }}>
                      <Calendar size={12} />
                      <span>{item.bookingSlot}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                    <span style={{ fontWeight: 'bold', color: 'var(--pinterest-red)', fontSize: '14px' }}>
                      ₱{(item.price * item.quantity).toFixed(2)}
                    </span>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {/* Quantity Controls */}
                      {item.itemType === 'product' && (
                        <div style={{ display: 'flex', alignItems: 'center', backgroundColor: 'var(--bg-primary)', borderRadius: '20px', padding: '2px' }}>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.pinId, item.quantity - 1, item.bookingDate, item.bookingSlot)}
                            style={{ background: 'none', border: 'none', padding: '4px', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Minus size={12} />
                          </button>
                          <span style={{ fontSize: '12px', fontWeight: 'bold', padding: '0 8px', minWidth: '16px', textAlign: 'center' }}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.pinId, item.quantity + 1, item.bookingDate, item.bookingSlot)}
                            style={{ background: 'none', border: 'none', padding: '4px', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      )}
                      
                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.pinId, item.bookingDate, item.bookingSlot)}
                        style={{ background: 'none', border: 'none', padding: '4px', color: 'var(--text-secondary)', cursor: 'pointer' }}
                        title="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pricing Summary */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', padding: '16px', textAlign: 'left' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '12px' }}>Order Summary</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal</span>
                <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>₱{subtotal.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Estimated Tax (8%)</span>
                <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>₱{tax.toFixed(2)}</span>
              </div>
              {hasPhysical && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Shipping</span>
                  <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>
                    {shipping === 0 ? 'FREE' : `₱${shipping.toFixed(2)}`}
                  </span>
                </div>
              )}
              <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                <span>Total</span>
                <span style={{ color: 'var(--pinterest-red)' }}>₱{total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="primary"
            onClick={() => setCheckoutStep('checkout')}
            style={{ borderRadius: '24px', padding: '12px', fontWeight: 'bold', fontSize: '15px' }}
          >
            Proceed to Checkout
          </button>
        </div>
      ) : (
        /* Checkout View */
        <form onSubmit={handleCheckoutSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'left' }}>
          
          {/* Items Summary in Checkout */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', padding: '16px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShoppingBag size={16} />
              Review Items
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {cartItems.map((item) => (
                <div key={`${item.pinId}-${item.bookingSlot || ''}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-primary)' }}>
                    {item.title} <span style={{ color: 'var(--text-tertiary)' }}>x{item.quantity}</span>
                  </span>
                  <span style={{ fontWeight: 'bold' }}>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            
            {/* Show booked service slots */}
            {cartItems.some(i => i.itemType === 'service') && (
              <div style={{ marginTop: '14px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
                <h4 style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                  Scheduled Booking Slots:
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {cartItems.filter(i => i.itemType === 'service').map((item) => (
                    <div key={`${item.pinId}-${item.bookingSlot}`} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--pinterest-red)', backgroundColor: 'var(--bg-primary)', padding: '6px 10px', borderRadius: '6px' }}>
                      <Calendar size={12} />
                      <span>{item.title}: <strong>{item.bookingSlot}</strong></span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Form details */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 'bold', margin: '0 0 4px' }}>Delivery & Contact Information</h3>
            
            <div className="form-group">
              <label htmlFor="checkout-email" style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Email Address</label>
              <input
                type="email"
                id="checkout-email"
                className="form-input"
                style={{ backgroundColor: 'var(--bg-primary)', fontSize: '13px' }}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {hasPhysical && (
              <div className="form-group">
                <label htmlFor="checkout-address" style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Shipping Address</label>
                <input
                  type="text"
                  id="checkout-address"
                  className="form-input"
                  style={{ backgroundColor: 'var(--bg-primary)', fontSize: '13px' }}
                  placeholder="Street Address, Apt/Suite, City, ZIP Code"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="checkout-notes" style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Special Requests or Delivery Notes</label>
              <input
                type="text"
                id="checkout-notes"
                className="form-input"
                style={{ backgroundColor: 'var(--bg-primary)', fontSize: '13px' }}
                placeholder="Optional notes for creators"
                value={checkoutNotes}
                onChange={(e) => setCheckoutNotes(e.target.value)}
              />
            </div>
          </div>

          {/* Mock Card Payment Details */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 'bold', margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CreditCard size={18} />
              Secure Payment Method
            </h3>
            
            <div className="form-group">
              <label htmlFor="card-name" style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Cardholder Name</label>
              <input
                type="text"
                id="card-name"
                className="form-input"
                style={{ backgroundColor: 'var(--bg-primary)', fontSize: '13px' }}
                placeholder="John Doe"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="card-number" style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Card Number</label>
              <input
                type="text"
                id="card-number"
                className="form-input"
                style={{ backgroundColor: 'var(--bg-primary)', fontSize: '13px' }}
                placeholder="0000 0000 0000 0000"
                value={cardNumber}
                onChange={handleCardNumberChange}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label htmlFor="card-expiry" style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Expiration Date</label>
                <input
                  type="text"
                  id="card-expiry"
                  className="form-input"
                  style={{ backgroundColor: 'var(--bg-primary)', fontSize: '13px' }}
                  placeholder="MM/YY"
                  value={cardExpiry}
                  onChange={handleExpiryChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="card-cvc" style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>CVV / CVC</label>
                <input
                  type="text"
                  id="card-cvc"
                  className="form-input"
                  style={{ backgroundColor: 'var(--bg-primary)', fontSize: '13px' }}
                  placeholder="123"
                  value={cardCvc}
                  onChange={handleCvcChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Pricing Totals Details in Checkout */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Subtotal</span>
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>₱{subtotal.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Tax</span>
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>₱{tax.toFixed(2)}</span>
            </div>
            {hasPhysical && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Shipping</span>
                <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>
                  {shipping === 0 ? 'FREE' : `₱${shipping.toFixed(2)}`}
                </span>
              </div>
            )}
            <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              <span>Grand Total</span>
              <span style={{ color: 'var(--pinterest-red)' }}>₱{total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            className="primary"
            disabled={loading}
            style={{
              borderRadius: '24px',
              padding: '12px',
              fontWeight: 'bold',
              fontSize: '15px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              opacity: loading ? 0.7 : 1
            }}
          >
            {loading ? 'Processing...' : `Pay & Place Order (₱${total.toFixed(2)})`}
          </button>
        </form>
      )}
    </div>
  );
};
