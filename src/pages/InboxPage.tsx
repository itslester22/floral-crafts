import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, Send, ShoppingBag, CheckCircle2, RefreshCw, Calendar } from 'lucide-react';
import { useNotifications, useChats, updateOrderStatus, getOrdersBySellerId } from '../services/db';
import { auth } from '../firebase';
import { NotifItemSkeleton, ChatItemSkeleton } from '../components/Skeleton';

export const InboxPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'notifications' | 'messages'>('notifications');
  const { notifications, loading: notifLoading, markAllAsRead } = useNotifications();
  const { chats, loading: chatsLoading, sendMessage, respondToProposal, respondToBooking, refreshChats } = useChats();
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentUserId = auth?.currentUser?.uid || localStorage.getItem('profile_active_uid') || '';
  const activeChat = chats.find((c: any) => c.id === activeChatId);

  // Custom Order Request Form State
  const [showCustomOrderForm, setShowCustomOrderForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customNotes, setCustomNotes] = useState('');

  // Seller "mark as complete" for booking orders
  const [sellerOrders, setSellerOrders] = useState<any[]>([]);
  const [markingComplete, setMarkingComplete] = useState<string | null>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages?.length]);

  // Refresh chats periodically when in chat view
  useEffect(() => {
    if (!activeChatId) return;
    const interval = setInterval(() => {
      refreshChats();
    }, 5000);
    return () => clearInterval(interval);
  }, [activeChatId]);

  // Load seller orders when showing messages tab
  useEffect(() => {
    const loadOrders = async () => {
      if (!currentUserId) return;
      const orders = await getOrdersBySellerId(currentUserId);
      setSellerOrders(orders.filter(o => o.status !== 'completed' && o.status !== 'cancelled'));
    };
    if (activeTab === 'messages') loadOrders();
  }, [activeTab, currentUserId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeChatId || sending) return;
    setSending(true);
    try {
      await sendMessage(activeChatId, chatInput.trim());
      setChatInput('');
      await refreshChats();
    } finally {
      setSending(false);
    }
  };

  const handleCreateCustomOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatId || !customTitle.trim() || !customPrice) return;

    await sendMessage(
      activeChatId,
      `Custom Order Request: ${customTitle.trim()}`,
      'custom_order',
      {
        itemTitle: customTitle.trim(),
        price: parseFloat(customPrice),
        status: 'pending',
        notes: customNotes.trim()
      }
    );

    setCustomTitle('');
    setCustomPrice('');
    setCustomNotes('');
    setShowCustomOrderForm(false);
  };

  const handleRespond = async (msgId: string, action: 'accept' | 'decline') => {
    if (!activeChatId || !activeChat) return;
    const msg = activeChat.messages.find((m: any) => m.id === msgId);
    if (msg?.bookingRequest) {
      await respondToBooking(activeChatId, msgId, action);
    } else {
      await respondToProposal(activeChatId, msgId, action);
    }
    if (action === 'accept') {
      await sendMessage(activeChatId, '✅ Appointment accepted! I will reach out to confirm the details shortly.');
    } else {
      await sendMessage(activeChatId, 'Sorry, I\'m unable to fulfil this request at the moment.');
    }
  };

  const handleMarkComplete = async (orderId: string) => {
    setMarkingComplete(orderId);
    try {
      await updateOrderStatus(orderId, 'completed');
      if (activeChatId) {
        await sendMessage(activeChatId, '✅ I\'ve marked this transaction as complete. Thank you for your business!');
      }
      setSellerOrders(prev => prev.filter(o => o.id !== orderId));
    } finally {
      setMarkingComplete(null);
    }
  };

  return (
    <div className="page-content" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* If inside active chat window, show chat. Else show inbox layout */}
      {activeChat ? (
        <div className="chat-window animate-fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          {/* Chat Window Header */}
          <div className="chat-window-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                className="pin-icon-btn"
                onClick={() => { setActiveChatId(null); setShowCustomOrderForm(false); }}
                title="Back"
              >
                <ChevronLeft size={20} />
              </button>
              <img
                src={activeChat.user.avatar}
                alt={activeChat.user.name}
                style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
              />
              <div>
                <div style={{ fontSize: '14px', fontWeight: 'bold' }}>{activeChat.user.name}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                  {activeChat.user.isSeller ? '🛍️ Seller' : 'Buyer'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <button
                type="button"
                className="pin-icon-btn"
                title="Refresh"
                onClick={() => refreshChats()}
              >
                <RefreshCw size={15} />
              </button>
              <button
                type="button"
                className="secondary"
                style={{ padding: '6px 10px', fontSize: '11px' }}
                onClick={() => setShowCustomOrderForm(!showCustomOrderForm)}
              >
                <ShoppingBag size={13} style={{ display: 'inline', marginRight: '4px' }} />
                {showCustomOrderForm ? 'Cancel' : 'Custom Order'}
              </button>
            </div>
          </div>

          {/* Floating Booking Card */}
          {activeChat.bookings && activeChat.bookings.length > 0 && (() => {
            const latestBooking = activeChat.bookings[activeChat.bookings.length - 1];
            return (
              <div style={{ margin: '0 12px 8px', borderRadius: '12px', border: '1px solid var(--booking-border, #d4edda)', backgroundColor: 'var(--booking-bg, #f0fdf4)', overflow: 'hidden', flexShrink: 0 }}>
                <div style={{ padding: '6px 10px', backgroundColor: 'var(--booking-border, #d4edda)', fontSize: '11px', fontWeight: 'bold', color: '#15803d', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={13} /> Booked Appointment
                </div>
                <div style={{ display: 'flex', gap: '10px', padding: '10px' }}>
                  <img
                    src={latestBooking.pinImageUrl}
                    alt={latestBooking.pinTitle}
                    style={{ width: '56px', height: '56px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {latestBooking.pinTitle}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--pinterest-red)', fontWeight: 'bold' }}>
                      ₱{latestBooking.pinPrice.toFixed(2)}
                    </div>
                    {latestBooking.slot && (
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '1px' }}>
                        Slot: {latestBooking.slot}
                      </div>
                    )}
                    {latestBooking.notes && (
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '1px' }}>
                        Note: "{latestBooking.notes}"
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'white', fontWeight: 'bold', color: '#16a34a', alignSelf: 'flex-start', flexShrink: 0 }}>
                    {latestBooking.status}
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Messages list */}
          <div
            className="chat-messages"
            style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}
          >
            {activeChat.messages.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '32px 0', fontSize: '13px' }}>
                No messages yet. Say hello! 👋
              </div>
            )}
            {activeChat.messages.map((msg: any) => (
              <div
                key={msg.id}
                className={`message-bubble ${msg.senderId === currentUserId ? 'me' : 'them'}`}
              >
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>{msg.text}</div>

                {msg.customOrderProposal && (
                  <div className="proposal-card" style={{ marginTop: '8px', padding: '10px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <div className="proposal-title" style={{ fontWeight: 'bold', fontSize: '12px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <ShoppingBag size={14} /> Custom Order Request
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 'bold', marginTop: '4px' }}>
                      {msg.customOrderProposal.itemTitle}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--pinterest-red)', fontWeight: 'bold' }}>
                      Price: ₱{msg.customOrderProposal.price.toFixed(2)}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '2px' }}>
                      Notes: "{msg.customOrderProposal.notes}"
                    </div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '6px' }}>
                      <span className={`proposal-status ${msg.customOrderProposal.status}`} style={{ fontSize: '10px', textTransform: 'uppercase', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'var(--bg-secondary)', fontWeight: 'bold' }}>
                        {msg.customOrderProposal.status}
                      </span>

                      {msg.customOrderProposal.status === 'pending' && msg.senderId !== currentUserId && (
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            style={{ fontSize: '10px', padding: '4px 8px', backgroundColor: '#40c057', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                            onClick={() => handleRespond(msg.id, 'accept')}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            style={{ fontSize: '10px', padding: '4px 8px', backgroundColor: '#fa5252', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                            onClick={() => handleRespond(msg.id, 'decline')}
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {msg.bookingRequest && (
                  <div style={{ marginTop: '8px', borderRadius: '10px', border: '1px solid var(--booking-border, #d4edda)', backgroundColor: 'var(--booking-bg, #f0fdf4)', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', gap: '10px', padding: '10px' }}>
                      <img
                        src={msg.bookingRequest.pinImageUrl}
                        alt={msg.bookingRequest.pinTitle}
                        style={{ width: '60px', height: '60px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 'bold', fontSize: '12px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={14} /> Appointment Request
                        </div>
                        <div style={{ fontSize: '12px', fontWeight: 'bold', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {msg.bookingRequest.pinTitle}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--pinterest-red)', fontWeight: 'bold' }}>
                          ₱{msg.bookingRequest.pinPrice.toFixed(2)}
                        </div>
                        {msg.bookingRequest.slot && (
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            Slot: {msg.bookingRequest.slot}
                          </div>
                        )}
                        {msg.bookingRequest.notes && (
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '2px' }}>
                            Note: "{msg.bookingRequest.notes}"
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ padding: '6px 10px', borderTop: '1px solid var(--booking-border, #d4edda)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <span style={{ fontSize: '10px', textTransform: 'uppercase', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'var(--bg-secondary)', fontWeight: 'bold', color: msg.bookingRequest.status === 'accepted' ? '#16a34a' : msg.bookingRequest.status === 'declined' ? '#dc2626' : 'var(--text-secondary)' }}>
                        {msg.bookingRequest.status}
                      </span>
                      {msg.bookingRequest.status === 'pending' && msg.senderId !== currentUserId && (
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            style={{ fontSize: '10px', padding: '4px 8px', backgroundColor: '#40c057', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                            onClick={() => handleRespond(msg.id, 'accept')}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            style={{ fontSize: '10px', padding: '4px 8px', backgroundColor: '#fa5252', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                            onClick={() => handleRespond(msg.id, 'decline')}
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '4px', textAlign: msg.senderId === currentUserId ? 'right' : 'left' }}>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Pending seller orders to mark complete */}
          {sellerOrders.filter(o => o.buyerId === activeChatId || o.sellerId === activeChatId).map(order => (
            <div key={order.id} style={{ margin: '0 12px 8px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#16a34a' }}>Pending: {order.itemTitle}</div>
                <div style={{ fontSize: '11px', color: '#15803d' }}>Status: {order.status}</div>
              </div>
              <button
                type="button"
                disabled={markingComplete === order.id}
                onClick={() => handleMarkComplete(order.id)}
                style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', padding: '6px 10px', backgroundColor: '#16a34a', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                <CheckCircle2 size={12} />
                {markingComplete === order.id ? 'Marking...' : 'Mark Complete'}
              </button>
            </div>
          ))}

          {/* Custom Order Form */}
          {showCustomOrderForm && (
            <div className="animate-fade-in" style={{ padding: '12px 16px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>
              <form onSubmit={handleCreateCustomOrder} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontWeight: 'bold', fontSize: '13px' }}>Send Custom Order Request</div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="custom-title" style={{ fontSize: '12px' }}>Item / Service Title</label>
                  <input
                    type="text"
                    id="custom-title"
                    className="form-input"
                    placeholder='e.g., "Custom Pink Woolen Scarf"'
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="custom-price" style={{ fontSize: '12px' }}>Proposed Price (₱)</label>
                  <input
                    type="number"
                    id="custom-price"
                    className="form-input"
                    placeholder="500"
                    min="1"
                    step="0.01"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="custom-notes" style={{ fontSize: '12px' }}>Details / Notes</label>
                  <textarea
                    id="custom-notes"
                    className="form-textarea"
                    placeholder="Describe the item, requirements, deadline..."
                    rows={2}
                    style={{ fontSize: '12px' }}
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                  />
                </div>
                <button type="submit" className="primary" style={{ fontSize: '13px', padding: '8px' }}>
                  Send Request
                </button>
              </form>
            </div>
          )}

          {/* Message input */}
          <form onSubmit={handleSendMessage} className="chat-input-bar" style={{ display: 'flex', gap: '8px', padding: '12px 16px', borderTop: '1px solid var(--border-color)' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Type a message..."
              style={{ flex: 1 }}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); } }}
            />
            <button
              type="submit"
              className="primary"
              disabled={!chatInput.trim() || sending}
              style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      ) : (
        /* ── INBOX LIST VIEW ── */
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', marginBottom: '16px', flexShrink: 0 }}>
            <button
              type="button"
              id="inbox-tab-notifications"
              className={`inbox-tab-btn ${activeTab === 'notifications' ? 'active' : ''}`}
              onClick={() => setActiveTab('notifications')}
            >
              Notifications
              {notifications.filter((n: any) => n.unread).length > 0 && (
                <span style={{ marginLeft: '6px', backgroundColor: 'var(--pinterest-red)', color: 'white', borderRadius: '10px', padding: '1px 6px', fontSize: '10px' }}>
                  {notifications.filter((n: any) => n.unread).length}
                </span>
              )}
            </button>
            <button
              type="button"
              id="inbox-tab-messages"
              className={`inbox-tab-btn ${activeTab === 'messages' ? 'active' : ''}`}
              onClick={() => setActiveTab('messages')}
            >
              Messages
              {chats.length > 0 && (
                <span style={{ marginLeft: '6px', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px', padding: '1px 6px', fontSize: '10px' }}>
                  {chats.length}
                </span>
              )}
            </button>
          </div>

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', fontWeight: 'bold' }}>Notifications</span>
                {notifications.some((n: any) => n.unread) && (
                  <button
                    type="button"
                    className="secondary"
                    style={{ fontSize: '12px', padding: '4px 10px' }}
                    onClick={markAllAsRead}
                  >
                    Mark All Read
                  </button>
                )}
              </div>

              {notifLoading ? (
                <>
                  <NotifItemSkeleton />
                  <NotifItemSkeleton />
                  <NotifItemSkeleton />
                  <NotifItemSkeleton />
                </>
              ) : notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-tertiary)' }}>
                  <p style={{ fontSize: '14px' }}>No notifications yet.</p>
                </div>
              ) : (
                notifications.map((notif: any) => (
                  <div
                    key={notif.id}
                    style={{
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start',
                      padding: '12px',
                      borderRadius: '12px',
                      backgroundColor: notif.unread ? 'var(--bg-secondary)' : 'transparent',
                      border: notif.unread ? '1px solid var(--border-color)' : '1px solid transparent',
                      transition: 'all 0.2s'
                    }}
                  >
                    <img
                      src={notif.user.avatar}
                      alt={notif.user.name}
                      style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <p style={{ fontSize: '13px', color: 'var(--text-primary)', margin: 0, lineHeight: '1.4' }}>
                          <strong>{notif.title}</strong> — {notif.text}
                        </p>
                        {notif.unread && (
                          <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--pinterest-red)', flexShrink: 0, marginTop: '4px' }} />
                        )}
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{notif.timestamp}</span>
                    </div>
                    {notif.pinImageUrl && (
                      <img
                        src={notif.pinImageUrl}
                        alt="Pin"
                        style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                      />
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Messages Tab */}
          {activeTab === 'messages' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', fontWeight: 'bold' }}>Messages</span>
                <button type="button" className="pin-icon-btn" title="Refresh" onClick={() => refreshChats()}>
                  <RefreshCw size={15} />
                </button>
              </div>

              {chatsLoading ? (
                <>
                  <ChatItemSkeleton />
                  <ChatItemSkeleton />
                  <ChatItemSkeleton />
                </>
              ) : chats.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-tertiary)' }}>
                  <p style={{ fontSize: '14px' }}>No messages yet.</p>
                  <p style={{ fontSize: '12px', marginTop: '4px' }}>Visit a pin and click "Message" to start a conversation!</p>
                </div>
              ) : (
                chats.map((chat: any) => {
                  const lastMsg = chat.messages[chat.messages.length - 1];
                  return (
                    <div
                      key={chat.id}
                      style={{
                        display: 'flex',
                        gap: '12px',
                        alignItems: 'center',
                        padding: '12px',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        border: '1px solid var(--border-color)',
                        marginBottom: '8px',
                        transition: 'background 0.2s'
                      }}
                      onClick={() => { setActiveChatId(chat.id); setShowCustomOrderForm(false); setChatInput(''); }}
                      onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                      onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <img
                        src={chat.user.avatar}
                        alt={chat.user.name}
                        style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-primary)' }}>{chat.user.name}</span>
                          {lastMsg && (
                            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                              {new Date(lastMsg.timestamp).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {lastMsg ? (lastMsg.senderId === currentUserId ? 'You: ' : '') + lastMsg.text : 'No messages'}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
