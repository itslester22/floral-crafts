import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Store as StoreIcon, MessageSquare, Plus, Edit, ShieldCheck, ArrowLeft } from 'lucide-react';
import { getStoreById, getUserById, getPins, sendMessage, useFollow, type Store, type User } from '../services/db';
import { MasonryGrid } from '../components/MasonryGrid';
import { CreateStoreModal } from '../components/CreateStoreModal';
import { ProfileHeaderSkeleton } from '../components/Skeleton';

export const StorePage: React.FC = () => {
  const { storeId } = useParams<{ storeId: string }>();
  const navigate = useNavigate();

  const [store, setStore] = useState<Store | null>(null);
  const [owner, setOwner] = useState<User | null>(null);
  const [storePins, setStorePins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'products' | 'services'>('all');

  const [showEditModal, setShowEditModal] = useState(false);

  const activeUserId = localStorage.getItem('profile_active_uid') || '';
  const isOwner = store ? activeUserId === store.ownerId : false;

  const { following, toggleFollow } = useFollow(storeId ? `str_${storeId}` : '');

  const loadStoreData = async () => {
    if (!storeId) return;
    try {
      setLoading(true);
      const st = await getStoreById(storeId);
      if (!st) {
        setStore(null);
        return;
      }
      setStore(st);

      // Load store owner
      const ow = await getUserById(st.ownerId);
      setOwner(ow || null);

      // Load store pins
      const allPins = await getPins();

      const filtered = allPins
        .filter(p => p.storeId === storeId || (p.sellerId === st.ownerId && !p.storeId))
        .map(p => {
          const isSellable = (p as any).isSellable !== undefined ? (p as any).isSellable : p.itemType === 'product';
          const isBookable = (p as any).isBookable !== undefined ? (p as any).isBookable : p.itemType === 'service';
          return {
            ...p,
            likes: p.likesCount,
            isShoppable: isSellable || isBookable,
            isSellable,
            isBookable,
            creator: {
              id: st.id,
              name: st.name,
              avatar: st.logoUrl,
              username: st.username,
              isStore: true,
              storeId: st.id,
            }
          };
        });

      setStorePins(filtered);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStoreData();
  }, [storeId]);

  const handleMessageStore = async () => {
    if (!activeUserId) {
      alert('Please log in to message stores!');
      return;
    }
    if (!store || !owner) return;
    await sendMessage(
      activeUserId,
      store.ownerId,
      `Hi ${store.name}! I have an inquiry about your store products.`,
      'text'
    );
    navigate('/inbox');
  };

  if (loading) {
    return (
      <div className="page-content animate-fade-in">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
          <button type="button" className="pin-icon-btn" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} />
          </button>
        </div>
        <ProfileHeaderSkeleton />
      </div>
    );
  }

  if (!store) {
    return (
      <div className="page-content animate-fade-in" style={{ textAlign: 'center', padding: '60px 20px' }}>
        <StoreIcon size={48} style={{ color: 'var(--text-tertiary)', marginBottom: '12px' }} />
        <h2>Store Not Found</h2>
        <p style={{ color: 'var(--text-tertiary)' }}>This store doesn't exist or has been removed.</p>
        <button type="button" className="primary" style={{ marginTop: '16px' }} onClick={() => navigate('/')}>
          Return Home
        </button>
      </div>
    );
  }

  const displayedPins = storePins.filter(p => {
    if (activeTab === 'products') return p.isSellable;
    if (activeTab === 'services') return p.isBookable;
    return true;
  });

  return (
    <div className="page-content">
      <div className="profile-container animate-fade-in">
        {/* Navigation Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <button type="button" className="pin-icon-btn" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} />
          </button>
          <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>
            🏪 Store Profile
          </span>
          <div style={{ width: '36px' }} />
        </div>

        {/* Store Banner */}
        <div
          style={{
            height: '140px',
            borderRadius: '20px',
            backgroundColor: 'var(--bg-secondary)',
            backgroundImage: store.bannerUrl ? `url(${store.bannerUrl})` : 'linear-gradient(135deg, #ff8787 0%, #f783ac 50%, #da77f2 100%)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            position: 'relative',
            marginBottom: '40px',
          }}
        >
          {/* Store Logo */}
          <img
            src={store.logoUrl}
            alt={store.name}
            style={{
              width: '90px',
              height: '90px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '4px solid var(--bg-primary)',
              position: 'absolute',
              bottom: '-35px',
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: '#fff',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            }}
          />
        </div>

        {/* Store Header Info */}
        <div className="profile-header" style={{ paddingTop: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <h2 className="profile-name" style={{ margin: 0 }}>{store.name}</h2>
            <ShieldCheck size={20} style={{ color: '#228be6' }} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '4px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-tertiary)' }}>@{store.username}</span>
            <span style={{ fontSize: '12px', padding: '2px 8px', backgroundColor: '#e7f5ff', color: '#1971c2', borderRadius: '12px', fontWeight: '600' }}>
              {store.category || 'Store'}
            </span>
          </div>

          {owner && (
            <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '4px' }}>
              Managed by <Link to={`/profile`} style={{ color: 'var(--pinterest-red)', fontWeight: 'bold' }}>@{owner.username}</Link>
            </div>
          )}

          <p className="profile-bio" style={{ marginTop: '10px', maxWidth: '480px', marginLeft: 'auto', marginRight: 'auto' }}>
            {store.description}
          </p>

          {/* Stats Row */}
          <div className="profile-stats" style={{ justifyContent: 'center', gap: '24px', margin: '16px 0' }}>
            <div className="stat-item">
              <span className="stat-num">{storePins.length}</span>
              <span className="stat-label">Pins</span>
            </div>
            <div className="stat-item">
              <span className="stat-num" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                ⭐ {store.rating ? store.rating.toFixed(1) : '5.0'}
              </span>
              <span className="stat-label">{store.reviewsCount || 0} reviews</span>
            </div>
            <div className="stat-item">
              <span className="stat-num">{store.followersCount || 0}</span>
              <span className="stat-label">Followers</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {!isOwner ? (
              <>
                <button
                  type="button"
                  className={following ? 'secondary' : 'primary'}
                  style={{ padding: '10px 20px', borderRadius: '24px', fontSize: '14px' }}
                  onClick={toggleFollow}
                >
                  {following ? 'Following Store' : 'Follow Store'}
                </button>
                <button
                  type="button"
                  className="secondary"
                  style={{ padding: '10px 16px', borderRadius: '24px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={handleMessageStore}
                >
                  <MessageSquare size={16} />
                  Message
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="primary"
                  style={{ padding: '10px 20px', borderRadius: '24px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={() => navigate(`/create?storeId=${store.id}`)}
                >
                  <Plus size={16} />
                  Post Pin as Store
                </button>
                <button
                  type="button"
                  className="secondary"
                  style={{ padding: '10px 16px', borderRadius: '24px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={() => setShowEditModal(true)}
                >
                  <Edit size={16} />
                  Edit Store
                </button>
              </>
            )}
          </div>
        </div>

        {/* Store Tabs */}
        <div style={{ display: 'flex', justifyContent: 'center', borderBottom: '1px solid var(--border-color)', margin: '24px 0 16px', gap: '8px' }}>
          <button
            type="button"
            className={`tab-item ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
            style={{ padding: '10px 16px', fontWeight: 'bold', borderBottom: activeTab === 'all' ? '2px solid var(--text-primary)' : 'none' }}
          >
            All Pins ({storePins.length})
          </button>
          <button
            type="button"
            className={`tab-item ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
            style={{ padding: '10px 16px', fontWeight: 'bold', borderBottom: activeTab === 'products' ? '2px solid var(--text-primary)' : 'none' }}
          >
            🛍️ Products ({storePins.filter(p => p.isSellable).length})
          </button>
          <button
            type="button"
            className={`tab-item ${activeTab === 'services' ? 'active' : ''}`}
            onClick={() => setActiveTab('services')}
            style={{ padding: '10px 16px', fontWeight: 'bold', borderBottom: activeTab === 'services' ? '2px solid var(--text-primary)' : 'none' }}
          >
            📅 Services ({storePins.filter(p => p.isBookable).length})
          </button>
        </div>

        {/* Store Pins Grid */}
        {displayedPins.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-tertiary)' }}>
            <p>No Pins found in this section for {store.name}.</p>
            {isOwner && (
              <button
                type="button"
                className="primary"
                style={{ marginTop: '12px' }}
                onClick={() => navigate(`/create?storeId=${store.id}`)}
              >
                + Create First Store Pin
              </button>
            )}
          </div>
        ) : (
          <MasonryGrid pins={displayedPins} />
        )}
      </div>

      {/* Modal for editing store details */}
      {showEditModal && store && (
        <CreateStoreModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          onStoreCreated={(updated) => {
            setStore(updated);
            loadStoreData();
          }}
          activeUserId={activeUserId}
          initialStore={store}
        />
      )}
    </div>
  );
};
