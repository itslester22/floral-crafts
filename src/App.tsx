import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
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

function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  useEffect(() => {
    if (!auth) {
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
        <img src="/favicon.png" alt="Floral Crafts" width="64" height="64" style={{ borderRadius: '16px', animation: 'pulse 1.5s infinite ease-in-out' }} className="animate-pulse" />
        <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-tertiary)' }}>Loading Floral Crafts...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <BrowserRouter>
      <div className="app-container">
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
    </BrowserRouter>
  );
}

export default App;
