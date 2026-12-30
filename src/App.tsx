import { useState, useEffect } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { HomeFeed } from './pages/HomeFeed';
import { SearchPage } from './pages/SearchPage';
import { CreatePin } from './pages/CreatePin';
import { InboxPage } from './pages/InboxPage';
import { ProfilePage } from './pages/ProfilePage';
import { BoardDetail } from './pages/BoardDetail';
import { PinDetail } from './pages/PinDetail';
import { StorePage } from './pages/StorePage';
import { VideoFeed } from './pages/VideoFeed';
import { CartPage } from './pages/CartPage';
import { AuthPage } from './pages/AuthPage';
import { BottomNavbar } from './components/BottomNavbar';
import { TopNavbar } from './components/TopNavbar';
import './App.css';

const DEMO_USER_FALLBACK = {
  id: 'demo_user_1',
  name: 'Maya Santos',
  username: 'mayacrafts',
  email: 'demo@floralcrafts.local',
  avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=mayacrafts',
  bio: 'Exploring handmade bouquets, crochet keepsakes, and local craft services.',
  followersCount: 128,
  followingCount: 42,
  isSeller: true,
  storeName: "Maya's Craft Corner",
  rating: 4.9,
  reviewsCount: 14,
};

function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [demoBannerDismissed, setDemoBannerDismissed] = useState(
    () => typeof localStorage !== 'undefined' && localStorage.getItem('fc_demo_banner_dismissed') === '1'
  );

  useEffect(() => {
    if (!auth) {
      localStorage.setItem('profile_active_uid', 'demo_user_1');
      try {
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const found = users.find((u: any) => u.id === 'demo_user_1');
        setUser(found || DEMO_USER_FALLBACK);
      } catch {
        setUser(DEMO_USER_FALLBACK);
      }
      setLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Sync active user ID to localStorage for hook query alignment
        localStorage.setItem('profile_active_uid', firebaseUser.uid);
        
        if (db) {
          try {
            const userSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
            if (userSnap.exists()) {
              setUser({ id: firebaseUser.uid, ...userSnap.data() });
            } else {
              setUser({ id: firebaseUser.uid, email: firebaseUser.email });
            }
          } catch (e) {
            console.error('Error fetching user document:', e);
            setUser({ id: firebaseUser.uid, email: firebaseUser.email });
          }
        } else {
          setUser({ id: firebaseUser.uid, email: firebaseUser.email });
        }
      } else {
        localStorage.removeItem('profile_active_uid');
        setUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: '16px' }}>
        <img src="./favicon.png" alt="Floral Crafts" width="64" height="64" style={{ borderRadius: '16px', animation: 'pulse 1.5s infinite ease-in-out' }} className="animate-pulse" />
        <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-tertiary)' }}>Loading Floral Crafts...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <HashRouter>
      <div className="app-container">
        {!auth && !demoBannerDismissed && (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: 500,
              color: '#fff',
              background: 'linear-gradient(90deg, #6d28d9, #9333ea)',
              position: 'relative',
              zIndex: 100,
              textAlign: 'center',
            }}
          >
            <span>Interactive Demo Mode — zero backend required; edits stay locally in your browser.</span>
            <button
              type="button"
              aria-label="Dismiss demo notice"
              onClick={() => {
                setDemoBannerDismissed(true);
                localStorage.setItem('fc_demo_banner_dismissed', '1');
              }}
              style={{
                background: 'rgba(255,255,255,0.18)',
                border: 'none',
                color: '#fff',
                borderRadius: '9999px',
                width: '20px',
                height: '20px',
                lineHeight: '20px',
                cursor: 'pointer',
                fontSize: '12px',
                padding: 0,
                flexShrink: 0,
              }}
            >
              ×
            </button>
          </div>
        )}

        {/* Persistent Top Nav Bar */}
        <TopNavbar />

        {/* Main Routed Page Content */}
        <Routes>
          <Route path="/" element={<HomeFeed />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/watch" element={<VideoFeed />} />
          <Route path="/create" element={<CreatePin />} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/profile" element={<ProfilePage showSettingsModal={showSettingsModal} setShowSettingsModal={setShowSettingsModal} />} />
          <Route path="/store/:storeId" element={<StorePage />} />
          <Route path="/board/:boardId" element={<BoardDetail />} />
          <Route path="/pin/:pinId" element={<PinDetail />} />
          <Route path="/cart" element={<CartPage />} />
        </Routes>

        {/* Persistent Bottom Nav Bar - hidden when settings modal is open */}
        {!showSettingsModal && <BottomNavbar />}
      </div>
    </HashRouter>
  );
}

export default App;
