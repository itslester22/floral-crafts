import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, ShoppingBag, Package, Star, Calendar, CheckCircle2, AlertCircle, LogOut, Camera, Loader2, Store as StoreIcon, Plus, ExternalLink } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import {
  getOrdersByBuyerId,
  getOrdersBySellerId,
  updateOrderStatus,
  createReview,
  getUserById,
  getPins,
  getReviewsBySellerId,
  getBoardsByUserId,
  getFollowers,
  getFollowing,
  updateUserProfile,
  getLikedPins,
  useStores
} from '../services/db';
import type { User as DBUser, Order, Review, Store } from '../services/db';
import { MasonryGrid } from '../components/MasonryGrid';
import { ProfileHeaderSkeleton, OrderItemSkeleton, MasonrySkeletonLoader } from '../components/Skeleton';
import { CreateStoreModal } from '../components/CreateStoreModal';

interface ProfilePageProps {
  showSettingsModal?: boolean;
  setShowSettingsModal?: (v: boolean) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ showSettingsModal: showSettingsModalProp, setShowSettingsModal: setShowSettingsModalProp }) => {
  const navigate = useNavigate();
  const [activeUserId, setActiveUserId] = useState<string>(() => {
    return auth?.currentUser?.uid || localStorage.getItem('profile_active_uid') || '';
  });
  
  const [user, setUser] = useState<DBUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [pinsList, setPinsList] = useState<any[]>([]);
  const [likedPinsList, setLikedPinsList] = useState<any[]>([]);
  const [boardsList, setBoardsList] = useState<any[]>([]);
  const [buyerOrders, setBuyerOrders] = useState<any[]>([]);
  const [sellerOrders, setSellerOrders] = useState<any[]>([]);
  const [sellerReviews, setSellerReviews] = useState<Review[]>([]);
  
  // Stores
  const { stores, refreshStores } = useStores(activeUserId);
  const [showCreateStoreModal, setShowCreateStoreModal] = useState(false);

  // View states
  const [activeTab, setActiveTab] = useState<'created' | 'saved' | 'liked' | 'stores' | 'orders'>('saved');
  const [showBuyerOrders, setShowBuyerOrders] = useState(false);
  const [showSellerDashboard, setShowSellerDashboard] = useState(false);

  // Profile vs Store view toggle
  const [profileView, setProfileView] = useState<'profile' | 'store'>('profile');
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setActiveUserId(firebaseUser.uid);
      } else {
        setActiveUserId('');
      }
    });
    return unsubscribe;
  }, []);

  const handleLogOut = async () => {
    if (window.confirm('Are you sure you want to log out?')) {
      try {
        await auth?.signOut();
        navigate('/');
      } catch (e) {
        console.error(e);
      }
    }
  };
  
  // Review submission state
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Followers & Following modal state
  const [followModalOpen, setFollowModalOpen] = useState(false);
  const [followModalType, setFollowModalType] = useState<'followers' | 'following'>('followers');
  const [followUsersList, setFollowUsersList] = useState<DBUser[]>([]);
  const [loadingFollowList, setLoadingFollowList] = useState(false);

  // Photo upload state
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Settings modal states
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editStoreName, setEditStoreName] = useState('');
  const [editTheme, setEditTheme] = useState<'light' | 'dark'>('light');
  const [editSafeArea, setEditSafeArea] = useState<'default' | 'compact' | 'extra'>('default');
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    if (user) {
      setEditName(user.name || '');
      setEditUsername(user.username || '');
      setEditBio(user.bio || '');
      setEditStoreName(user.storeName || '');
      const savedTheme = (localStorage.getItem('theme') as 'light' | 'dark') || 
        (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      setEditTheme(savedTheme);
      const savedSafeArea = (localStorage.getItem('safeArea') as 'default' | 'compact' | 'extra') || 'default';
      setEditSafeArea(savedSafeArea);
    }
  }, [user]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeUserId) return;
    setSavingSettings(true);
    try {
      localStorage.setItem('theme', editTheme);
      document.documentElement.setAttribute('data-theme', editTheme);

      localStorage.setItem('safeArea', editSafeArea);
      document.documentElement.setAttribute('data-safe-area', editSafeArea);

      const updates: Partial<DBUser> = {
        name: editName.trim(),
        username: editUsername.trim().toLowerCase(),
        bio: editBio.trim(),
        storeName: editStoreName.trim(),
      };

      await updateUserProfile(activeUserId, updates);

      setUser({
        ...user,
        ...updates
      });

      alert('Settings saved successfully!');
      setShowSettingsModalProp?.(false);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };


  const uploadToCloudinary = async (file: File): Promise<string> => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
    const apiKey = import.meta.env.VITE_CLOUDINARY_API_KEY || '';
    const apiSecret = import.meta.env.VITE_CLOUDINARY_API_SECRET || '';
    const timestamp = Math.round(Date.now() / 1000).toString();
    const folder = 'floralcrafts/profiles';
    const signatureStringToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const utf8 = new TextEncoder().encode(signatureStringToSign);
    const hashBuffer = await crypto.subtle.digest('SHA-1', utf8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', apiKey);
    formData.append('timestamp', timestamp);
    formData.append('folder', folder);
    formData.append('signature', signature);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: formData });
    if (!res.ok) { const err = await res.json(); throw new Error(err.error?.message || 'Upload failed'); }
    const data = await res.json();
    return data.secure_url;
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeUserId) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadToCloudinary(file);
      if (db) await updateDoc(doc(db, 'users', activeUserId), { avatar: url });
      setUser(prev => prev ? { ...prev, avatar: url } : prev);
    } catch (err) {
      console.error(err);
      alert('Avatar upload failed. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeUserId) return;
    setUploadingCover(true);
    try {
      const url = await uploadToCloudinary(file);
      if (db) await updateDoc(doc(db, 'users', activeUserId), { coverPhoto: url });
      setUser(prev => prev ? { ...prev, coverPhoto: url } as any : prev);
    } catch (err) {
      console.error(err);
      alert('Cover photo upload failed. Please try again.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleOpenFollowModal = async (type: 'followers' | 'following') => {
    if (!user) return;
    setFollowModalType(type);
    setFollowModalOpen(true);
    setLoadingFollowList(true);
    try {
      const list = type === 'followers'
        ? await getFollowers(user.id)
        : await getFollowing(user.id);
      setFollowUsersList(list);
    } catch (e) {
      console.error(e);
      setFollowUsersList([]);
    } finally {
      setLoadingFollowList(false);
    }
  };

  const loadProfileData = async (uid: string) => {
    if (!uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      let u = await getUserById(uid);
      if (!u && uid) {
        // Automatically scaffold user doc for logged-in user if missing in Firestore
        const firebaseUser = auth?.currentUser;
        if (firebaseUser && firebaseUser.uid === uid) {
          const fallbackUser: DBUser = {
            id: uid,
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'New User',
            username: firebaseUser.email?.split('@')[0]?.replace(/[^a-zA-Z0-9]/g, '') || 'user',
            email: firebaseUser.email || '',
            avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`,
            bio: 'Craft lover & art collector.',
            followersCount: 0,
            followingCount: 0,
            isSeller: false
          };
          
          if (db) {
            await setDoc(doc(db, 'users', uid), fallbackUser);
          }
          u = fallbackUser;
        }
      }
      setUser(u || null);

      // Fetch pins & boards
      const allPins = await getPins();
      const filteredPins = allPins
        .filter(p => p.sellerId === uid)
        .map(p => ({
          ...p,
          likes: p.likesCount,
          isShoppable: true,
          isBookable: p.itemType === 'service',
          creator: { id: uid, name: u?.name || 'Creator', avatar: u?.avatar || '', username: u?.username || '' }
        }));
      setPinsList(filteredPins);

      const allBoards = await getBoardsByUserId(uid);
      const decoratedBoards = allBoards.map(b => {
        const firstPin = allPins.find(p => b.pins.includes(p.id));
        return {
          id: b.id,
          name: b.name,
          pinIds: b.pins,
          coverUrl: firstPin ? firstPin.imageUrl : 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f3f5"/></svg>'
        };
      });
      setBoardsList(decoratedBoards);

      // Fetch liked pins
      const liked = await getLikedPins(uid);
      setLikedPinsList(liked);

      // Fetch buyer orders
      const bOrders = await getOrdersByBuyerId(uid);
      const decoratedBOrders = bOrders.map(o => {
        const pinObj = allPins.find(p => p.id === o.itemId);
        return {
          ...o,
          pinTitle: o.itemTitle,
          pinImageUrl: pinObj ? pinObj.imageUrl : 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f8f9fa"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="10" fill="%23dee2e6">Image</text></svg>',
          price: o.itemPrice,
          bookingSlot: o.bookingSlot || o.bookingDate
        };
      });
      setBuyerOrders(decoratedBOrders);

      // If user is a seller, fetch incoming orders and reviews
      if (u?.isSeller) {
        const sOrders = await getOrdersBySellerId(uid);
        const decoratedSOrders = sOrders.map(o => {
          const pinObj = allPins.find(p => p.id === o.itemId);
          return {
            ...o,
            pinTitle: o.itemTitle,
            pinImageUrl: pinObj ? pinObj.imageUrl : 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f8f9fa"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="10" fill="%23dee2e6">Image</text></svg>',
            price: o.itemPrice,
            bookingSlot: o.bookingSlot || o.bookingDate
          };
        });
        setSellerOrders(decoratedSOrders);

        const sReviews = await getReviewsBySellerId(uid);
        setSellerReviews(sReviews);
      } else {
        setSellerOrders([]);
        setSellerReviews([]);
      }
    } catch (err) {
      console.error('Error loading profile data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!activeUserId) {
      setLoading(false);
      return;
    }
    localStorage.setItem('profile_active_uid', activeUserId);
    loadProfileData(activeUserId);
  }, [activeUserId]);

  const handleUpdateStatus = async (orderId: string, newStatus: Order['status']) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      alert(`Order status updated to: ${newStatus.replace('_', ' ')}`);
      loadProfileData(activeUserId);
    } catch (e) {
      console.error(e);
      alert('Failed to update status.');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent, order: any) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;

    setSubmittingReview(true);
    try {
      await createReview({
        orderId: order.id,
        buyerId: activeUserId,
        rating: reviewRating,
        comment: reviewComment.trim()
      });
      alert('Review submitted successfully!');
      setReviewOrderId(null);
      setReviewComment('');
      setReviewRating(5);
      loadProfileData(activeUserId);
    } catch (err) {
      console.error(err);
      alert('Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending': return { bg: '#fff9e6', text: '#b28900' };
      case 'accepted': return { bg: '#e6fcf5', text: '#0ca678' };
      case 'in_progress': return { bg: '#e7f5ff', text: '#1971c2' };
      case 'completed': return { bg: '#f4fce3', text: '#5c7f12' };
      case 'cancelled': return { bg: '#fff5f5', text: '#fa5252' };
      default: return { bg: 'var(--bg-secondary)', text: 'var(--text-secondary)' };
    }
  };

  return (
    <div className="page-content">

      {loading || !user ? (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
          <ProfileHeaderSkeleton />
          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '24px' }}>
            <OrderItemSkeleton />
            <OrderItemSkeleton />
            <OrderItemSkeleton />
          </div>
          <div style={{ padding: '0 16px' }}>
            <MasonrySkeletonLoader count={6} />
          </div>
        </div>
      ) : (
        <div className="profile-container animate-fade-in">
          {/* Cover image & Profile Info */}
          <div
            className="profile-cover"
            style={{
              background: (user as any).coverPhoto ? 'none' : (user.isSeller ? 'linear-gradient(135deg, #ffe3e3, #dbe4ff)' : 'linear-gradient(135deg, #ffe5e5, #e6d3f2)'),
              backgroundImage: (user as any).coverPhoto ? `url(${(user as any).coverPhoto})` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              position: 'relative',
              cursor: 'pointer',
            }}
            onClick={() => document.getElementById('cover-upload-input')?.click()}
            title="Click to change cover photo"
          >
            <label
              htmlFor="cover-upload-input"
              style={{
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                backgroundColor: uploadingCover ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0)',
                transition: 'background 0.2s', cursor: 'pointer', color: 'white', gap: '6px',
                fontSize: '13px', fontWeight: 'bold',
              }}
              onMouseOver={(e) => { if (!uploadingCover) e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.25)'; }}
              onMouseOut={(e) => { if (!uploadingCover) e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0)'; }}
            >
              {uploadingCover ? <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} /> : <><Camera size={18} /> Change Cover</>}
            </label>
            <input id="cover-upload-input" type="file" accept="image/*" style={{ display: 'none' }} onChange={handleCoverUpload} disabled={uploadingCover} />
          </div>
          <div className="profile-avatar-container" style={{ position: 'relative' }}>
            <img
              src={user.avatar}
              alt={user.name}
              className="profile-avatar"
              style={{ cursor: 'pointer' }}
            />
            <label
              htmlFor="avatar-upload-input"
              style={{
                position: 'absolute', bottom: '4px', right: '4px',
                backgroundColor: 'white', borderRadius: '50%', padding: '4px',
                cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: '26px', height: '26px',
              }}
              title="Change profile photo"
            >
              {uploadingAvatar
                ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite', color: 'var(--pinterest-red)' }} />
                : <Camera size={13} color="var(--pinterest-red)" />
              }
            </label>
            <input id="avatar-upload-input" type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} disabled={uploadingAvatar} />
          </div>

          <h1 className="profile-name">
            {user.name}
            {user.isSeller && <span style={{ fontSize: '12px', backgroundColor: 'var(--pinterest-red)', color: 'white', padding: '2px 8px', borderRadius: '12px', marginLeft: '8px', verticalAlign: 'middle', fontWeight: 'normal' }}>Seller</span>}
          </h1>
          <div className="profile-handle">@{user.username}</div>
          
          {user.isSeller && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', justifyContent: 'center' }}>
              <Star size={14} fill="#fcc419" color="#fcc419" />
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{user.rating || 5.0}</span>
              <span>({user.reviewsCount || 0} reviews)</span>
              {user.storeName && (
                <>
                  <span>•</span>
                  <span>Store: <strong>{user.storeName}</strong></span>
                </>
              )}
            </div>
          )}

          <div className="profile-stats">
            <span
              onClick={() => handleOpenFollowModal('followers')}
              style={{ cursor: 'pointer', transition: 'color 0.2s' }}
              onMouseOver={(e) => e.currentTarget.style.color = 'var(--pinterest-red)'}
              onMouseOut={(e) => e.currentTarget.style.color = 'inherit'}
            >
              <strong>{user.followersCount}</strong> followers
            </span>
            <span>•</span>
            <span
              onClick={() => handleOpenFollowModal('following')}
              style={{ cursor: 'pointer', transition: 'color 0.2s' }}
              onMouseOver={(e) => e.currentTarget.style.color = 'var(--pinterest-red)'}
              onMouseOut={(e) => e.currentTarget.style.color = 'inherit'}
            >
              <strong>{user.followingCount}</strong> following
            </span>
          </div>

          {user.bio && (
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '400px', margin: '8px auto 16px', lineHeight: '1.4' }}>
              {user.bio}
            </p>
          )}

          {/* Store / Profile View Switcher */}
          {stores.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', width: '100%', maxWidth: '400px', margin: '0 auto 16px' }}>
              <button
                type="button"
                style={{
                  flex: 1,
                  padding: '10px',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  borderRadius: '12px',
                  border: profileView === 'profile' ? '2px solid var(--pinterest-red)' : '1px solid var(--border-color)',
                  backgroundColor: profileView === 'profile' ? 'rgba(230, 0, 35, 0.08)' : 'var(--bg-secondary)',
                  color: profileView === 'profile' ? 'var(--pinterest-red)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onClick={() => setProfileView('profile')}
              >
                👤 Profile
              </button>
              <button
                type="button"
                style={{
                  flex: 1,
                  padding: '10px',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  borderRadius: '12px',
                  border: profileView === 'store' ? '2px solid var(--pinterest-red)' : '1px solid var(--border-color)',
                  backgroundColor: profileView === 'store' ? 'rgba(230, 0, 35, 0.08)' : 'var(--bg-secondary)',
                  color: profileView === 'store' ? 'var(--pinterest-red)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onClick={() => {
                  setProfileView('store');
                  if (!selectedStoreId && stores.length > 0) {
                    setSelectedStoreId(stores[0].id);
                  }
                }}
              >
                🏪 Store ({stores.length})
              </button>
            </div>
          )}

          {/* Action buttons */}
          <div className="profile-actions" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
            {/* Buyer Purchases button */}
            <button
              type="button"
              className={`secondary ${showBuyerOrders ? 'active' : ''}`}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', borderRadius: '24px' }}
              onClick={() => {
                setShowBuyerOrders(!showBuyerOrders);
                setShowSellerDashboard(false);
              }}
            >
              <ShoppingBag size={16} />
              {showBuyerOrders ? 'Hide Purchases' : 'Order History'}
            </button>

            {/* Seller dashboard button */}
            {user.isSeller && (
              <button
                type="button"
                className={`secondary ${showSellerDashboard ? 'active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', borderRadius: '24px', backgroundColor: showSellerDashboard ? 'var(--bg-hover)' : '' }}
                onClick={() => {
                  setShowSellerDashboard(!showSellerDashboard);
                  setShowBuyerOrders(false);
                }}
              >
                <Package size={16} />
                {showSellerDashboard ? 'Hide Store' : 'Seller Dashboard'}
              </button>
            )}
            
            <button
              type="button"
              className="secondary"
              style={{ padding: '10px', borderRadius: '50%' }}
              onClick={() => setShowSettingsModalProp?.(true)}
              title="Settings"
            >
              <Settings size={18} />
            </button>

            <button
              type="button"
              className="secondary"
              style={{ padding: '10px', borderRadius: '50%', color: 'var(--pinterest-red)' }}
              onClick={handleLogOut}
              title="Log Out"
            >
              <LogOut size={18} />
            </button>
          </div>

          {/* Order History View for Buyers */}
          {showBuyerOrders && (
            <div
              className="animate-fade-in"
              style={{
                width: '100%',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: '16px',
                padding: '16px',
                textAlign: 'left',
                marginBottom: '24px'
              }}
            >
              <h3 style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Package size={16} />
                Recent Purchases & Bookings
              </h3>

              {buyerOrders.length === 0 ? (
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', padding: '12px 0' }}>
                  You haven't made any purchases yet. Click "Buy Now" or "Book Now" on shoppable pins!
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {buyerOrders.map((order: any) => {
                    const colors = getStatusColor(order.status);
                    return (
                      <div
                        key={order.id}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                          padding: '12px',
                          borderRadius: '12px',
                          backgroundColor: 'var(--bg-primary)',
                          border: '1px solid var(--border-color)'
                        }}
                      >
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <img
                            src={order.pinImageUrl}
                            alt={order.pinTitle}
                            style={{ width: '54px', height: '54px', objectFit: 'cover', borderRadius: '8px' }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {order.pinTitle}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                              Order ID: #{order.id} • Qty: {order.quantity}
                            </div>
                            {order.bookingSlot && (
                              <div style={{ fontSize: '11px', color: 'var(--pinterest-red)', fontWeight: 'bold', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Calendar size={12} />
                                <span>Booked for: {order.bookingSlot}</span>
                              </div>
                            )}
                          </div>
                          
                          <div style={{ textAlign: 'right' }}>
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: 'bold',
                                padding: '3px 8px',
                                borderRadius: '12px',
                                backgroundColor: colors.bg,
                                color: colors.text,
                                border: `1px solid ${colors.text}22`
                              }}
                            >
                              {order.status.toUpperCase()}
                            </span>
                            <div style={{ fontSize: '13px', fontWeight: 'bold', marginTop: '6px', color: 'var(--pinterest-red)' }}>
                              ₱{(order.price * order.quantity).toFixed(2)}
                            </div>
                          </div>
                        </div>

                        {/* Order Notes / Shipping Info */}
                        {order.notes && (
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', padding: '6px 8px', backgroundColor: 'var(--bg-secondary)', borderRadius: '6px' }}>
                            <strong>Buyer Details:</strong> {order.notes}
                          </div>
                        )}

                        {/* Buyer Review Submission Logic */}
                        {order.status === 'completed' && !order.reviewId && (
                          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '4px' }}>
                            {reviewOrderId === order.id ? (
                              <form onSubmit={(e) => handleReviewSubmit(e, order)} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Rating:</span>
                                  <div style={{ display: 'flex', gap: '4px' }}>
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <button
                                        key={star}
                                        type="button"
                                        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: star <= reviewRating ? '#fcc419' : 'var(--text-tertiary)' }}
                                        onClick={() => setReviewRating(star)}
                                      >
                                        <Star size={16} fill={star <= reviewRating ? '#fcc419' : 'none'} />
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                
                                <textarea
                                  className="form-textarea"
                                  placeholder="Write a feedback review for this purchase..."
                                  rows={2}
                                  style={{ fontSize: '12px' }}
                                  value={reviewComment}
                                  onChange={(e) => setReviewComment(e.target.value)}
                                  required
                                />

                                <div style={{ display: 'flex', gap: '8px', alignSelf: 'flex-end' }}>
                                  <button
                                    type="button"
                                    className="secondary"
                                    style={{ fontSize: '11px', padding: '6px 12px' }}
                                    onClick={() => setReviewOrderId(null)}
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="submit"
                                    className="primary"
                                    disabled={submittingReview}
                                    style={{ fontSize: '11px', padding: '6px 12px' }}
                                  >
                                    Submit Review
                                  </button>
                                </div>
                              </form>
                            ) : (
                              <button
                                type="button"
                                className="primary"
                                style={{ fontSize: '12px', padding: '6px 12px', borderRadius: '16px' }}
                                onClick={() => {
                                  setReviewOrderId(order.id);
                                  setReviewRating(5);
                                  setReviewComment('');
                                }}
                              >
                                Write a Seller Review
                              </button>
                            )}
                          </div>
                        )}

                        {order.reviewId && (
                          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '4px', fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Star size={12} fill="#fcc419" color="#fcc419" />
                            <span>You left a review rating for this purchase. Review recorded!</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Seller Dashboard (Incoming Orders list) */}
          {showSellerDashboard && user.isSeller && (
            <div
              className="animate-fade-in"
              style={{
                width: '100%',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: '16px',
                padding: '16px',
                textAlign: 'left',
                marginBottom: '24px'
              }}
            >
              <h3 style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Package size={16} />
                Incoming Orders & Bookings Received
              </h3>

              {sellerOrders.length === 0 ? (
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', padding: '12px 0' }}>
                  No orders or service bookings received from buyers yet.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {sellerOrders.map((order: any) => {
                    const colors = getStatusColor(order.status);
                    return (
                      <div
                        key={order.id}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                          padding: '12px',
                          borderRadius: '12px',
                          backgroundColor: 'var(--bg-primary)',
                          border: '1px solid var(--border-color)'
                        }}
                      >
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <img
                            src={order.pinImageUrl}
                            alt={order.pinTitle}
                            style={{ width: '54px', height: '54px', objectFit: 'cover', borderRadius: '8px' }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {order.pinTitle}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                              Order ID: #{order.id} • Buyer ID: {order.buyerId} • Qty: {order.quantity}
                            </div>
                            {order.bookingSlot && (
                              <div style={{ fontSize: '11px', color: 'var(--pinterest-red)', fontWeight: 'bold', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Calendar size={12} />
                                <span>Service Slot: {order.bookingSlot}</span>
                              </div>
                            )}
                          </div>
                          
                          <div style={{ textAlign: 'right' }}>
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: 'bold',
                                padding: '3px 8px',
                                borderRadius: '12px',
                                backgroundColor: colors.bg,
                                color: colors.text,
                                border: `1px solid ${colors.text}22`
                              }}
                            >
                              {order.status.toUpperCase()}
                            </span>
                            <div style={{ fontSize: '13px', fontWeight: 'bold', marginTop: '6px', color: 'var(--text-primary)' }}>
                              ₱{(order.price * order.quantity).toFixed(2)}
                            </div>
                          </div>
                        </div>

                        {order.notes && (
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', padding: '6px 8px', backgroundColor: 'var(--bg-secondary)', borderRadius: '6px' }}>
                            <strong>Shipping/Booking info:</strong> {order.notes}
                          </div>
                        )}

                        {/* Status Update Actions */}
                        <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '4px' }}>
                          {order.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                className="primary"
                                style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '16px' }}
                                onClick={() => handleUpdateStatus(order.id, 'accepted')}
                              >
                                Accept Booking/Order
                              </button>
                              <button
                                type="button"
                                className="secondary"
                                style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '16px', color: 'var(--pinterest-red)' }}
                                onClick={() => handleUpdateStatus(order.id, 'cancelled')}
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          
                          {order.status === 'accepted' && (
                            <>
                              <button
                                type="button"
                                className="primary"
                                style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '16px' }}
                                onClick={() => handleUpdateStatus(order.id, 'in_progress')}
                              >
                                Mark "In Progress"
                              </button>
                              <button
                                type="button"
                                className="secondary"
                                style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '16px', color: 'var(--pinterest-red)' }}
                                onClick={() => handleUpdateStatus(order.id, 'cancelled')}
                              >
                                Cancel
                              </button>
                            </>
                          )}

                          {order.status === 'in_progress' && (
                            <button
                              type="button"
                              className="primary"
                              style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '16px', backgroundColor: '#5c7f12', border: '1px solid #5c7f12' }}
                              onClick={() => handleUpdateStatus(order.id, 'completed')}
                            >
                              Mark "Completed"
                            </button>
                          )}

                          {order.status === 'completed' && (
                            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <CheckCircle2 size={14} color="#5c7f12" /> Order Completed successfully!
                            </span>
                          )}

                          {order.status === 'cancelled' && (
                            <span style={{ fontSize: '11px', color: '#fa5252', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <AlertCircle size={14} /> Order Cancelled
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Seller Reviews List */}
              <div style={{ marginTop: '20px', borderTop: '1px solid var(--border-color)', paddingTop: '15px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Star size={14} fill="#fcc419" color="#fcc419" />
                  <span>Store Customer Reviews ({sellerReviews.length})</span>
                </h4>
                {sellerReviews.length === 0 ? (
                  <p style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>No reviews received yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {sellerReviews.map((rev) => (
                      <div key={rev.id} style={{ fontSize: '12px', padding: '8px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontWeight: 'bold' }}>Buyer: {rev.buyerId}</span>
                          <div style={{ display: 'flex', gap: '2px' }}>
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} size={10} fill={i < rev.rating ? '#fcc419' : 'none'} color={i < rev.rating ? '#fcc419' : 'var(--text-tertiary)'} />
                            ))}
                          </div>
                        </div>
                        <p style={{ color: 'var(--text-secondary)' }}>{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab Navigation */}
          <div className="profile-tabs">
            {profileView === 'profile' ? (
              <>
                <button
                  type="button"
                  className={`profile-tab-btn ${activeTab === 'created' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('created');
                    setShowBuyerOrders(false);
                    setShowSellerDashboard(false);
                  }}
                >
                  {user.isSeller ? 'Shop Products' : 'Created'}
                </button>
                <button
                  type="button"
                  className={`profile-tab-btn ${activeTab === 'saved' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('saved');
                    setShowBuyerOrders(false);
                    setShowSellerDashboard(false);
                  }}
                >
                  Saved Boards
                </button>
                <button
                  type="button"
                  className={`profile-tab-btn ${activeTab === 'liked' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('liked');
                    setShowBuyerOrders(false);
                    setShowSellerDashboard(false);
                  }}
                >
                  ❤️ Liked
                </button>
                <button
                  type="button"
                  className={`profile-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('orders');
                    setShowBuyerOrders(false);
                    setShowSellerDashboard(false);
                  }}
                >
                  📦 Orders
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={`profile-tab-btn ${activeTab === 'created' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('created');
                    setShowBuyerOrders(false);
                    setShowSellerDashboard(false);
                  }}
                >
                  Store Products
                </button>
                <button
                  type="button"
                  className={`profile-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('orders');
                    setShowBuyerOrders(false);
                    setShowSellerDashboard(false);
                  }}
                >
                  📦 Orders
                </button>
              </>
            )}
            <button
              type="button"
              className={`profile-tab-btn ${activeTab === 'stores' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('stores');
                setShowBuyerOrders(false);
                setShowSellerDashboard(false);
              }}
            >
              🏪 Stores
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'created' ? (
            <div style={{ width: '100%' }}>
              {pinsList.length === 0 ? (
                <div style={{ padding: '40px 0', color: 'var(--text-tertiary)' }}>
                  <p style={{ fontSize: '14px', marginBottom: '8px' }}>No creations published yet.</p>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => navigate('/create')}
                  >
                    Create one now
                  </button>
                </div>
              ) : (
                <MasonryGrid pins={pinsList} />
              )}
            </div>
          ) : activeTab === 'saved' ? (
            <div className="boards-grid animate-fade-in" style={{ width: '100%' }}>
              {boardsList.map((board: any) => (
                <div
                  key={board.id}
                  className="board-card"
                  onClick={() => navigate(`/board/${board.id}`)}
                >
                  {board.coverUrl ? (
                    <div
                      className="board-cover"
                      style={{ backgroundImage: `url(${board.coverUrl})` }}
                    />
                  ) : (
                    <div className="board-cover-placeholder">
                      <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>Empty Board</span>
                    </div>
                  )}
                  <div className="board-title">{board.name}</div>
                  <div className="board-pin-count">{board.pinIds?.length || 0} Pins</div>
                </div>
              ))}
            </div>
          ) : activeTab === 'liked' ? (
            <div style={{ width: '100%' }}>
              {likedPinsList.length === 0 ? (
                <div style={{ padding: '40px 0', color: 'var(--text-tertiary)', textAlign: 'center' }}>
                  <p style={{ fontSize: '14px', marginBottom: '8px' }}>No liked pins yet.</p>
                  <p style={{ fontSize: '12px' }}>Tap the heart on any pin to see it here!</p>
                </div>
              ) : (
                <MasonryGrid pins={likedPinsList} />
              )}
            </div>
          ) : activeTab === 'orders' ? (
            /* Orders Tab Content */
            <div className="animate-fade-in" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Buyer Orders Section */}
              <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', padding: '16px', textAlign: 'left' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShoppingBag size={16} />
                  My Purchases ({buyerOrders.length})
                </h3>
                {buyerOrders.length === 0 ? (
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', padding: '16px 0' }}>
                    You haven't made any purchases yet. Browse pins and tap "Buy Now"!
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {buyerOrders.map((order: any) => {
                      const colors = getStatusColor(order.status);
                      return (
                        <div
                          key={order.id}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            padding: '12px',
                            borderRadius: '12px',
                            backgroundColor: 'var(--bg-primary)',
                            border: '1px solid var(--border-color)'
                          }}
                        >
                          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                            <img
                              src={order.pinImageUrl}
                              alt={order.pinTitle}
                              style={{ width: '54px', height: '54px', objectFit: 'cover', borderRadius: '8px' }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {order.pinTitle}
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                                Order #{order.id} • Qty: {order.quantity}
                              </div>
                              {order.bookingSlot && (
                                <div style={{ fontSize: '11px', color: 'var(--pinterest-red)', fontWeight: 'bold', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <Calendar size={12} />
                                  <span>Booked: {order.bookingSlot}</span>
                                </div>
                              )}
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 'bold',
                                  padding: '3px 8px',
                                  borderRadius: '12px',
                                  backgroundColor: colors.bg,
                                  color: colors.text,
                                  border: `1px solid ${colors.text}22`
                                }}
                              >
                                {order.status.toUpperCase()}
                              </span>
                              <div style={{ fontSize: '13px', fontWeight: 'bold', marginTop: '6px', color: 'var(--pinterest-red)' }}>
                                ₱{(order.price * order.quantity).toFixed(2)}
                              </div>
                            </div>
                          </div>
                          {order.notes && (
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', padding: '6px 8px', backgroundColor: 'var(--bg-secondary)', borderRadius: '6px' }}>
                              <strong>Details:</strong> {order.notes}
                            </div>
                          )}
                          {/* Review for completed orders */}
                          {order.status === 'completed' && !order.reviewId && (
                            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '4px' }}>
                              {reviewOrderId === order.id ? (
                                <form onSubmit={(e) => handleReviewSubmit(e, order)} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Rating:</span>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                      {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                          key={star}
                                          type="button"
                                          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: star <= reviewRating ? '#fcc419' : 'var(--text-tertiary)' }}
                                          onClick={() => setReviewRating(star)}
                                        >
                                          <Star size={16} fill={star <= reviewRating ? '#fcc419' : 'none'} />
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <textarea
                                    className="form-textarea"
                                    placeholder="Write a review..."
                                    rows={2}
                                    style={{ fontSize: '12px' }}
                                    value={reviewComment}
                                    onChange={(e) => setReviewComment(e.target.value)}
                                    required
                                  />
                                  <div style={{ display: 'flex', gap: '8px', alignSelf: 'flex-end' }}>
                                    <button type="button" className="secondary" style={{ fontSize: '11px', padding: '6px 12px' }} onClick={() => setReviewOrderId(null)}>Cancel</button>
                                    <button type="submit" className="primary" disabled={submittingReview} style={{ fontSize: '11px', padding: '6px 12px' }}>Submit</button>
                                  </div>
                                </form>
                              ) : (
                                <button
                                  type="button"
                                  className="primary"
                                  style={{ fontSize: '12px', padding: '6px 12px', borderRadius: '16px' }}
                                  onClick={() => { setReviewOrderId(order.id); setReviewRating(5); setReviewComment(''); }}
                                >
                                  Write a Review
                                </button>
                              )}
                            </div>
                          )}
                          {order.reviewId && (
                            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '4px', fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Star size={12} fill="#fcc419" color="#fcc419" />
                              Review submitted for this purchase.
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Seller Incoming Orders Section */}
              {user.isSeller && (
                <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', padding: '16px', textAlign: 'left' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Package size={16} />
                    Incoming Orders ({sellerOrders.length})
                  </h3>
                  {sellerOrders.length === 0 ? (
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', padding: '16px 0' }}>
                      No incoming orders or bookings yet.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {sellerOrders.map((order: any) => {
                        const colors = getStatusColor(order.status);
                        return (
                          <div
                            key={order.id}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '10px',
                              padding: '12px',
                              borderRadius: '12px',
                              backgroundColor: 'var(--bg-primary)',
                              border: '1px solid var(--border-color)'
                            }}
                          >
                            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                              <img
                                src={order.pinImageUrl}
                                alt={order.pinTitle}
                                style={{ width: '54px', height: '54px', objectFit: 'cover', borderRadius: '8px' }}
                              />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {order.pinTitle}
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                                  #{order.id} • From: {order.buyerId} • Qty: {order.quantity}
                                </div>
                                {order.bookingSlot && (
                                  <div style={{ fontSize: '11px', color: 'var(--pinterest-red)', fontWeight: 'bold', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Calendar size={12} />
                                    <span>Slot: {order.bookingSlot}</span>
                                  </div>
                                )}
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <span
                                  style={{
                                    fontSize: '10px',
                                    fontWeight: 'bold',
                                    padding: '3px 8px',
                                    borderRadius: '12px',
                                    backgroundColor: colors.bg,
                                    color: colors.text,
                                    border: `1px solid ${colors.text}22`
                                  }}
                                >
                                  {order.status.toUpperCase()}
                                </span>
                                <div style={{ fontSize: '13px', fontWeight: 'bold', marginTop: '6px', color: 'var(--text-primary)' }}>
                                  ₱{(order.price * order.quantity).toFixed(2)}
                                </div>
                              </div>
                            </div>
                            {order.notes && (
                              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', padding: '6px 8px', backgroundColor: 'var(--bg-secondary)', borderRadius: '6px' }}>
                                <strong>Info:</strong> {order.notes}
                              </div>
                            )}
                            {/* Status actions */}
                            <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '4px' }}>
                              {order.status === 'pending' && (
                                <>
                                  <button type="button" className="primary" style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '16px' }} onClick={() => handleUpdateStatus(order.id, 'accepted')}>Accept</button>
                                  <button type="button" className="secondary" style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '16px', color: 'var(--pinterest-red)' }} onClick={() => handleUpdateStatus(order.id, 'cancelled')}>Cancel</button>
                                </>
                              )}
                              {order.status === 'accepted' && (
                                <>
                                  <button type="button" className="primary" style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '16px' }} onClick={() => handleUpdateStatus(order.id, 'in_progress')}>Mark In Progress</button>
                                  <button type="button" className="secondary" style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '16px', color: 'var(--pinterest-red)' }} onClick={() => handleUpdateStatus(order.id, 'cancelled')}>Cancel</button>
                                </>
                              )}
                              {order.status === 'in_progress' && (
                                <button type="button" className="primary" style={{ fontSize: '11px', padding: '6px 12px', borderRadius: '16px', backgroundColor: '#5c7f12', border: '1px solid #5c7f12' }} onClick={() => handleUpdateStatus(order.id, 'completed')}>Mark Completed</button>
                              )}
                              {order.status === 'completed' && (
                                <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <CheckCircle2 size={14} color="#5c7f12" /> Completed!
                                </span>
                              )}
                              {order.status === 'cancelled' && (
                                <span style={{ fontSize: '11px', color: '#fa5252', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <AlertCircle size={14} /> Cancelled
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Stores Tab Content */
            <div className="animate-fade-in" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>
                  Your Stores ({stores.length})
                </span>
                <button
                  type="button"
                  className="primary"
                  style={{ padding: '8px 16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={() => setShowCreateStoreModal(true)}
                >
                  <Plus size={16} />
                  Create a Store
                </button>
              </div>

              {stores.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px' }}>
                  <StoreIcon size={40} style={{ color: 'var(--text-tertiary)', marginBottom: '8px' }} />
                  <h3 style={{ margin: '0 0 4px', fontSize: '16px' }}>No Stores Created Yet</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', margin: '0 0 16px' }}>
                    Create a store profile to publish Pins under a brand name!
                  </p>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => setShowCreateStoreModal(true)}
                  >
                    + Create Your Store
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                  {stores.map((st: Store) => (
                    <div
                      key={st.id}
                      style={{
                        border: '1px solid var(--border-color)',
                        borderRadius: '16px',
                        padding: '16px',
                        backgroundColor: 'var(--bg-primary)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                          <img
                            src={st.logoUrl}
                            alt={st.name}
                            style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }}
                          />
                          <div>
                            <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 'bold' }}>{st.name}</h4>
                            <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>@{st.username}</span>
                          </div>
                        </div>
                        <span style={{ fontSize: '11px', padding: '2px 8px', backgroundColor: '#e7f5ff', color: '#1971c2', borderRadius: '10px', fontWeight: 'bold', display: 'inline-block', marginBottom: '8px' }}>
                          {st.category}
                        </span>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 12px' }}>
                          {st.description}
                        </p>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', marginTop: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
                        <button
                          type="button"
                          className="secondary"
                          style={{ flex: 1, padding: '8px', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                          onClick={() => navigate(`/store/${st.id}`)}
                        >
                          <ExternalLink size={14} />
                          View Store
                        </button>
                        <button
                          type="button"
                          className="primary"
                          style={{ flex: 1, padding: '8px', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                          onClick={() => navigate(`/create?storeId=${st.id}`)}
                        >
                          <Plus size={14} />
                          Post as Store
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Followers & Following Modal */}
      {followModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-primary)',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '400px',
            maxHeight: '80vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            border: '1px solid var(--border-color)',
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.12)'
          }}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 20px',
              borderBottom: '1px solid var(--border-color)'
            }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold', textTransform: 'capitalize' }}>
                {followModalType}
              </h3>
              <button
                type="button"
                onClick={() => setFollowModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '20px',
                  cursor: 'pointer',
                  color: 'var(--text-secondary)'
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
              {loadingFollowList ? (
                <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-tertiary)' }}>
                  Loading list...
                </div>
              ) : followUsersList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-tertiary)', fontSize: '13px' }}>
                  No users found.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {followUsersList.map((u: any) => (
                    <div
                      key={u.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        padding: '6px',
                        borderRadius: '8px',
                        transition: 'background-color 0.2s'
                      }}
                      onClick={() => {
                        setFollowModalOpen(false);
                        localStorage.setItem('profile_active_uid', u.id);
                        window.location.reload();
                      }}
                      onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                      onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img
                          src={u.avatar}
                          alt={u.name}
                          style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }}
                        />
                        <div style={{ textAlign: 'left' }}>
                          <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                            {u.name}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                            @{u.username}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showSettingsModalProp && (
        <div className="save-sheet-backdrop" onClick={() => setShowSettingsModalProp?.(false)}>
          <div className="save-sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
            <div className="save-sheet-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
              <span className="save-sheet-title">Profile Settings</span>
              <button
                type="button"
                className="secondary"
                style={{ padding: '6px 12px', fontSize: '12px' }}
                onClick={() => setShowSettingsModalProp?.(false)}
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '16px 0', overflowY: 'auto', textAlign: 'left' }}>
              
              {/* Theme Settings Selector */}
              <div className="form-group">
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '8px' }}>App Theme</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setEditTheme('light')}
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: editTheme === 'light' ? '2px solid var(--pinterest-red)' : '1px solid var(--border-color)',
                      backgroundColor: editTheme === 'light' ? 'var(--bg-primary)' : 'var(--bg-secondary)',
                      color: editTheme === 'light' ? 'var(--pinterest-red)' : 'var(--text-primary)',
                      fontWeight: editTheme === 'light' ? 'bold' : 'normal',
                      cursor: 'pointer',
                      fontSize: '13px'
                    }}
                  >
                    ☀️ Light Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditTheme('dark')}
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: editTheme === 'dark' ? '2px solid var(--pinterest-red)' : '1px solid var(--border-color)',
                      backgroundColor: editTheme === 'dark' ? 'var(--bg-primary)' : 'var(--bg-secondary)',
                      color: editTheme === 'dark' ? 'var(--pinterest-red)' : 'var(--text-primary)',
                      fontWeight: editTheme === 'dark' ? 'bold' : 'normal',
                      cursor: 'pointer',
                      fontSize: '13px'
                    }}
                  >
                    🌙 Dark Mode
                  </button>
                </div>
              </div>

              {/* Safe Area Settings Selector */}
              <div className="form-group">
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '4px' }}>Safe Area</label>
                <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '8px' }}>
                  Adjust if the Dynamic Island or notch covers the header on your iPhone.
                </p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[
                    { value: 'default' as const, label: 'Default', desc: 'Standard spacing' },
                    { value: 'compact' as const, label: 'Compact', desc: 'Less top padding' },
                    { value: 'extra' as const, label: 'Extra', desc: 'More top padding' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setEditSafeArea(opt.value)}
                      style={{
                        flex: 1,
                        padding: '10px 10px',
                        borderRadius: '10px',
                        border: editSafeArea === opt.value ? '2px solid var(--pinterest-red)' : '1px solid var(--border-color)',
                        backgroundColor: editSafeArea === opt.value ? 'var(--bg-primary)' : 'var(--bg-secondary)',
                        color: editSafeArea === opt.value ? 'var(--pinterest-red)' : 'var(--text-primary)',
                        fontWeight: editSafeArea === opt.value ? 'bold' : 'normal',
                        cursor: 'pointer',
                        fontSize: '12px',
                        lineHeight: '1.3',
                      }}
                    >
                      <div>{opt.label}</div>
                      <div style={{ fontSize: '10px', fontWeight: 'normal', opacity: 0.7, marginTop: '2px' }}>{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Full Name input */}
              <div className="form-group">
                <label htmlFor="settings-name">Full Name</label>
                <input
                  type="text"
                  id="settings-name"
                  className="form-input"
                  placeholder="Enter your name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>

              {/* Handle input */}
              <div className="form-group">
                <label htmlFor="settings-username">Username Handle</label>
                <input
                  type="text"
                  id="settings-username"
                  className="form-input"
                  placeholder="e.g. lilygreen"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  required
                />
              </div>

              {/* Store Name input */}
              {user?.isSeller && (
                <div className="form-group">
                  <label htmlFor="settings-store">Store Name</label>
                  <input
                    type="text"
                    id="settings-store"
                    className="form-input"
                    placeholder="e.g. Lily's Blooms"
                    value={editStoreName}
                    onChange={(e) => setEditStoreName(e.target.value)}
                  />
                </div>
              )}

              {/* Bio input */}
              <div className="form-group">
                <label htmlFor="settings-bio">About Me (Bio)</label>
                <textarea
                  id="settings-bio"
                  className="form-textarea"
                  placeholder="Tell others about yourself..."
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                />
              </div>

              {/* Submit button */}
              <button
                type="submit"
                className="primary"
                disabled={savingSettings}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '24px',
                  fontWeight: 'bold',
                  marginTop: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {savingSettings && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Create Store Modal */}
      <CreateStoreModal
        isOpen={showCreateStoreModal}
        onClose={() => setShowCreateStoreModal(false)}
        onStoreCreated={() => {
          refreshStores();
          setActiveTab('stores');
        }}
        activeUserId={activeUserId}
      />
    </div>
  );
};
