import { useState, useEffect } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase';

// ==========================================
// 1. DATABASE INTERFACES
// ==========================================

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  isSeller: boolean;
  storeName?: string;
  rating?: number;
  reviewsCount?: number;
}

export interface Store {
  id: string;
  name: string;
  username: string;
  ownerId: string;
  logoUrl: string;
  bannerUrl?: string;
  description: string;
  category: string;
  gcashNumber?: string;
  gcashQrUrl?: string;
  rating?: number;
  reviewsCount?: number;
  followersCount?: number;
  createdAt: string;
}

export interface Pin {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  videoUrl?: string;
  mediaType?: 'image' | 'video';
  price: number;
  itemType: 'product' | 'service';
  category: string;
  sellerId: string;
  storeId?: string;
  likesCount: number;
  commentsCount: number;
  savedCount: number;
  bookingSlots?: string[];
  isSellable?: boolean;
  isBookable?: boolean;
  bookingStartingRate?: number;
  stockCount?: number;
}

export interface Board {
  id: string;
  name: string;
  userId: string;
  pins: string[]; // pin IDs
}

export interface Order {
  id: string;
  buyerId: string;
  sellerId: string;
  itemType: 'product' | 'service';
  itemId: string;
  itemTitle: string;
  itemPrice: number;
  quantity: number;
  totalAmount: number;
  bookingDate?: string; // YYYY-MM-DD
  bookingSlot?: string; // e.g. "10:00 AM - 11:00 AM"
  status: 'pending' | 'confirmed' | 'shipped' | 'in_progress' | 'delivered' | 'completed' | 'cancelled';
  shippingAddress?: string;
  trackingNumber?: string;
  notes?: string;
  createdAt: string; // ISO String
  confirmedAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  reviewId?: string;
  imageUrl?: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: string; // ISO String
  type: 'text' | 'custom_order' | 'booking_request';
  customOrderDetails?: {
    itemTitle: string;
    price: number;
    status: 'pending' | 'accepted' | 'declined';
    notes?: string;
  };
  bookingDetails?: {
    pinId: string;
    pinTitle: string;
    pinImageUrl: string;
    pinPrice: number;
    slot?: string;
    notes?: string;
    status: 'pending' | 'accepted' | 'declined';
  };
}

export interface Notification {
  id: string;
  userId: string;
  type: 'like' | 'comment' | 'follow' | 'order_update';
  title: string;
  body: string;
  relatedId?: string; // pinId, orderId, followerUserId, etc.
  isRead: boolean;
  createdAt: string; // ISO String
}

export interface Review {
  id: string;
  orderId: string;
  buyerId: string;
  rating: number;
  comment: string;
  createdAt: string; // ISO String
}

export interface Comment {
  id: string;
  pinId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  content: string;
  createdAt: string;
}

export interface Like {
  id: string;
  userId: string;
  pinId: string;
  createdAt: string;
}

export interface Follow {
  id: string;
  followerId: string;
  followedId: string;
  createdAt: string;
}

interface DBState {
  users: User[];
  stores: Store[];
  pins: Pin[];
  boards: Board[];
  orders: Order[];
  messages: Message[];
  notifications: Notification[];
  reviews: Review[];
  comments: Comment[];
  likes: Like[];
  follows: Follow[];
}

// ==========================================
// 3. STORAGE & STATE MANAGEMENT
// ==========================================

const cache: DBState = {
  users: [],
  stores: [],
  pins: [],
  boards: [],
  orders: [],
  messages: [],
  notifications: [],
  reviews: [],
  comments: [],
  likes: [],
  follows: []
};

function loadLocal() {
  cache.users = JSON.parse(localStorage.getItem('users') || '[]');
  cache.stores = JSON.parse(localStorage.getItem('stores') || '[]');
  cache.pins = JSON.parse(localStorage.getItem('pins') || '[]');
  cache.boards = JSON.parse(localStorage.getItem('boards') || '[]');
  cache.orders = JSON.parse(localStorage.getItem('orders') || '[]');
  cache.messages = JSON.parse(localStorage.getItem('messages') || '[]');
  cache.notifications = JSON.parse(localStorage.getItem('notifications') || '[]');
  cache.reviews = JSON.parse(localStorage.getItem('reviews') || '[]');
  cache.comments = JSON.parse(localStorage.getItem('comments') || '[]');
  cache.likes = JSON.parse(localStorage.getItem('likes') || '[]');
  cache.follows = JSON.parse(localStorage.getItem('follows') || '[]');
}

function saveLocal() {
  localStorage.setItem('users', JSON.stringify(cache.users));
  localStorage.setItem('stores', JSON.stringify(cache.stores));
  localStorage.setItem('pins', JSON.stringify(cache.pins));
  localStorage.setItem('boards', JSON.stringify(cache.boards));
  localStorage.setItem('orders', JSON.stringify(cache.orders));
  localStorage.setItem('messages', JSON.stringify(cache.messages));
  localStorage.setItem('notifications', JSON.stringify(cache.notifications));
  localStorage.setItem('reviews', JSON.stringify(cache.reviews));
  localStorage.setItem('comments', JSON.stringify(cache.comments));
  localStorage.setItem('likes', JSON.stringify(cache.likes));
  localStorage.setItem('follows', JSON.stringify(cache.follows));
}

export async function seedFirestoreIfNeeded() {
  return;
}

function seedLocalStorageIfNeeded() {
  const existingUsers: User[] = JSON.parse(localStorage.getItem('users') || '[]');
  if (existingUsers.length === 0) {
    const seedUsers: User[] = [
      {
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
      },
      {
        id: 'user_seed_1',
        name: 'Petal & Stem Studio',
        username: 'petalandstem',
        email: 'studio@petalandstem.local',
        avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=petalandstem',
        bio: 'Custom rose bouquets, ribbon wrapping, and event floral styling.',
        followersCount: 412,
        followingCount: 19,
        isSeller: true,
        storeName: 'Petal & Stem Studio',
        rating: 4.9,
        reviewsCount: 38,
      },
      {
        id: 'user_seed_2',
        name: 'Knit & Bloom',
        username: 'knitandbloom',
        email: 'hello@knitandbloom.local',
        avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=knitandbloom',
        bio: 'Soft cotton crochet flowers, mini bears, and personalized gift tags.',
        followersCount: 294,
        followingCount: 27,
        isSeller: true,
        storeName: 'Knit & Bloom',
        rating: 5.0,
        reviewsCount: 26,
      },
      {
        id: 'user_seed_3',
        name: 'Amber Wax Co.',
        username: 'amberwaxco',
        email: 'hi@amberwaxco.local',
        avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=amberwaxco',
        bio: 'Small-batch soy wax candles poured with dried botanicals and calm scents.',
        followersCount: 356,
        followingCount: 14,
        isSeller: true,
        storeName: 'Amber Wax Co.',
        rating: 4.8,
        reviewsCount: 31,
      },
    ];
    localStorage.setItem('users', JSON.stringify(seedUsers));
  }

  const existingStores: Store[] = JSON.parse(localStorage.getItem('stores') || '[]');
  if (existingStores.length === 0) {
    const seedStores: Store[] = [
      {
        id: 'store_seed_1',
        name: 'Petal & Stem Studio',
        username: 'petalandstem',
        ownerId: 'user_seed_1',
        logoUrl: 'images/rose_bouquet.jpg',
        bannerUrl: 'images/rose_bouquet.jpg',
        description: 'Hand-tied fresh and dried bouquets wrapped for birthdays, anniversaries, and graduations.',
        category: 'Flowers',
        gcashNumber: '09171234567',
        rating: 4.9,
        reviewsCount: 38,
        followersCount: 412,
        createdAt: '2026-03-10T08:00:00.000Z',
      },
      {
        id: 'store_seed_2',
        name: 'Knit & Bloom',
        username: 'knitandbloom',
        ownerId: 'user_seed_2',
        logoUrl: 'images/crochet_bouquet.jpg',
        bannerUrl: 'images/crochet_bear.jpg',
        description: 'Everlasting crochet flowers and handmade plush companions crafted with soft milk-cotton yarn.',
        category: 'Crochet',
        gcashNumber: '09171234567',
        rating: 5.0,
        reviewsCount: 26,
        followersCount: 294,
        createdAt: '2026-03-12T08:00:00.000Z',
      },
      {
        id: 'store_seed_3',
        name: 'Amber Wax Co.',
        username: 'amberwaxco',
        ownerId: 'user_seed_3',
        logoUrl: 'images/soy_candle.jpg',
        bannerUrl: 'images/photography_session.jpg',
        description: 'Hand-poured lavender soy candles and keepsake photography packages for small brands.',
        category: 'Candles',
        gcashNumber: '09171234567',
        rating: 4.8,
        reviewsCount: 31,
        followersCount: 356,
        createdAt: '2026-03-15T08:00:00.000Z',
      },
    ];
    localStorage.setItem('stores', JSON.stringify(seedStores));
  }

  const existingPins: Pin[] = JSON.parse(localStorage.getItem('pins') || '[]');
  if (existingPins.length === 0) {
    const seedPins: Pin[] = [
      {
        id: 'pin_seed_1',
        title: 'Blush Satin Rose Bouquet',
        description: 'Hand-wrapped pastel rose bouquet finished with satin ribbon and optional handwritten gift card.',
        imageUrl: 'images/rose_bouquet.jpg',
        price: 1150,
        itemType: 'product',
        category: 'Flowers',
        sellerId: 'user_seed_1',
        storeId: 'store_seed_1',
        likesCount: 218,
        commentsCount: 19,
        savedCount: 94,
        isSellable: true,
        isBookable: false,
        stockCount: 12,
      },
      {
        id: 'pin_seed_2',
        title: 'Everlasting Crochet Flower Bouquet',
        description: 'Zero-wilt tulip and daisy bouquet hand-crocheted in warm cream, sage, and dusty rose tones.',
        imageUrl: 'images/crochet_bouquet.jpg',
        price: 890,
        itemType: 'product',
        category: 'Crochet',
        sellerId: 'user_seed_2',
        storeId: 'store_seed_2',
        likesCount: 342,
        commentsCount: 27,
        savedCount: 163,
        isSellable: true,
        isBookable: false,
        stockCount: 8,
      },
      {
        id: 'pin_seed_3',
        title: 'Mini Crochet Teddy Bear',
        description: 'Pocket-sized handmade crochet bear dressed in a pastel bow — perfect bouquet add-on or keychain gift.',
        imageUrl: 'images/crochet_bear.jpg',
        price: 380,
        itemType: 'product',
        category: 'Plush',
        sellerId: 'user_seed_2',
        storeId: 'store_seed_2',
        likesCount: 195,
        commentsCount: 14,
        savedCount: 82,
        isSellable: true,
        isBookable: false,
        stockCount: 20,
      },
      {
        id: 'pin_seed_4',
        title: 'Lavender Botanical Soy Candle',
        description: 'Clean-burning 200g soy wax candle topped with dried lavender buds and soft vanilla notes.',
        imageUrl: 'images/soy_candle.jpg',
        price: 450,
        itemType: 'product',
        category: 'Candles',
        sellerId: 'user_seed_3',
        storeId: 'store_seed_3',
        likesCount: 276,
        commentsCount: 22,
        savedCount: 121,
        isSellable: true,
        isBookable: false,
        stockCount: 18,
      },
      {
        id: 'pin_seed_5',
        title: 'Product & Bouquet Mini Photo Session',
        description: '1-hour natural-light shoot for small makers and florists — includes 20 edited high-resolution photos.',
        imageUrl: 'images/photography_session.jpg',
        price: 2200,
        itemType: 'service',
        category: 'Photography',
        sellerId: 'user_seed_3',
        storeId: 'store_seed_3',
        likesCount: 164,
        commentsCount: 11,
        savedCount: 73,
        isSellable: false,
        isBookable: true,
        bookingStartingRate: 2200,
        bookingSlots: ['09:00 AM - 10:00 AM', '01:00 PM - 02:00 PM', '04:00 PM - 05:00 PM'],
      },
      {
        id: 'vpin_1',
        title: 'DIY Handcrafted Rose Bouquet Arrangement',
        description: 'Watch how we arrange fresh pink roses into a luxury wrapped bouquet! Order now for custom deliveries.',
        imageUrl: 'images/rose_bouquet.jpg',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-making-a-flower-arrangement-41566-large.mp4',
        mediaType: 'video',
        price: 1299,
        itemType: 'product',
        category: 'Flowers',
        sellerId: 'user_seed_1',
        storeId: 'store_seed_1',
        likesCount: 142,
        commentsCount: 18,
        savedCount: 65,
        isSellable: true,
        isBookable: true,
        bookingStartingRate: 1500,
        stockCount: 15,
      },
      {
        id: 'vpin_2',
        title: 'Crocheting a Cute Tulip Flower Keychain',
        description: 'Step-by-step crochet tulip tutorial! Handmade with 100% soft cotton yarn. Available in custom colors.',
        imageUrl: 'images/crochet_bouquet.jpg',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-woman-crocheting-with-pink-yarn-42861-large.mp4',
        mediaType: 'video',
        price: 250,
        itemType: 'product',
        category: 'Crochet',
        sellerId: 'user_seed_2',
        storeId: 'store_seed_2',
        likesCount: 289,
        commentsCount: 34,
        savedCount: 112,
        isSellable: true,
        stockCount: 25,
      },
      {
        id: 'vpin_3',
        title: 'Handcrafted Lavender Soy Wax Candle Pouring',
        description: 'Relaxing candle pouring session with natural essential oils and organic dried flowers.',
        imageUrl: 'images/soy_candle.jpg',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-wax-into-a-candle-mold-43516-large.mp4',
        mediaType: 'video',
        price: 480,
        itemType: 'product',
        category: 'Candles',
        sellerId: 'user_seed_3',
        storeId: 'store_seed_3',
        likesCount: 512,
        commentsCount: 41,
        savedCount: 204,
        isSellable: true,
        stockCount: 10,
      },
    ];
    localStorage.setItem('pins', JSON.stringify(seedPins));
    cache.pins = seedPins;
  }

  const existingBoards: Board[] = JSON.parse(localStorage.getItem('boards') || '[]');
  if (existingBoards.length === 0) {
    const seedBoards: Board[] = [
      {
        id: 'board_demo_1',
        name: 'Gift Ideas',
        userId: 'demo_user_1',
        pins: ['pin_seed_1', 'pin_seed_2', 'pin_seed_4'],
      },
    ];
    localStorage.setItem('boards', JSON.stringify(seedBoards));
  }
}

// Auto-run localStorage seed and load cache immediately
if (typeof window !== 'undefined') {
  seedLocalStorageIfNeeded();
  loadLocal();
}

// ==========================================
// 4. DATABASE OPERATIONS / SERVICE METHODS
// ==========================================

// --- USER OPERATIONS ---

export async function getUsers(): Promise<User[]> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const snap = await getDocs(collection(db, 'users'));
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as User));
    } catch (e) {
      console.warn("Firestore getUsers failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.users;
}

export async function getUserById(id: string): Promise<User | undefined> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const snap = await getDoc(doc(db, 'users', id));
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() } as User;
      }
    } catch (e) {
      console.warn("Firestore getUserById failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.users.find(u => u.id === id);
}

export async function updateUser(userId: string, updates: Partial<User>): Promise<User> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, updates);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() } as User;
      }
    } catch (e) {
      console.warn("Firestore updateUser failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const index = cache.users.findIndex(u => u.id === userId);
  if (index !== -1) {
    cache.users[index] = { ...cache.users[index], ...updates };
    saveLocal();
    return cache.users[index];
  }
  throw new Error(`User with ID ${userId} not found`);
}

export async function updateUserProfile(id: string, updates: Partial<User>): Promise<User> {
  return updateUser(id, updates);
}

export async function followUser(followerId: string, followedId: string): Promise<void> {
  const followId = `fol_${followerId}_${followedId}`;
  const newFollow: Follow = {
    id: followId,
    followerId,
    followedId,
    createdAt: new Date().toISOString()
  };

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const followRef = doc(db, 'follows', followId);
      const snap = await getDoc(followRef);
      if (snap.exists()) return;

      await setDoc(followRef, newFollow);

      // Increment followingCount for follower
      const followerRef = doc(db, 'users', followerId);
      const followerSnap = await getDoc(followerRef);
      if (followerSnap.exists()) {
        const u = followerSnap.data() as User;
        await updateDoc(followerRef, { followingCount: (u.followingCount || 0) + 1 });
      }

      // Increment followersCount for followed
      const followedRef = doc(db, 'users', followedId);
      const followedSnap = await getDoc(followedRef);
      if (followedSnap.exists()) {
        const u = followedSnap.data() as User;
        await updateDoc(followedRef, { followersCount: (u.followersCount || 0) + 1 });
      }

      // Notification
      const followerUser = await getUserById(followerId);
      await createNotification({
        userId: followedId,
        type: 'follow',
        title: 'New Follower',
        body: `${followerUser?.name || 'Someone'} (@${followerUser?.username || ''}) started following you.`,
        relatedId: followerId
      });

      return;
    } catch (e) {
      console.warn("Firestore followUser failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const exists = cache.follows.some(f => f.followerId === followerId && f.followedId === followedId);
  if (exists) return;

  cache.follows.push(newFollow);

  const followerIdx = cache.users.findIndex(u => u.id === followerId);
  if (followerIdx !== -1) {
    cache.users[followerIdx].followingCount = (cache.users[followerIdx].followingCount || 0) + 1;
  }
  const followedIdx = cache.users.findIndex(u => u.id === followedId);
  if (followedIdx !== -1) {
    cache.users[followedIdx].followersCount = (cache.users[followedIdx].followersCount || 0) + 1;
  }

  // Create notification locally
  const followerUser = cache.users.find(u => u.id === followerId);
  const notifId = 'notif_' + Math.random().toString(36).substr(2, 9);
  cache.notifications.push({
    id: notifId,
    userId: followedId,
    type: 'follow',
    title: 'New Follower',
    body: `${followerUser?.name || 'Someone'} (@${followerUser?.username || ''}) started following you.`,
    relatedId: followerId,
    isRead: false,
    createdAt: new Date().toISOString()
  });

  saveLocal();
}

export async function unfollowUser(followerId: string, followedId: string): Promise<void> {
  const followId = `fol_${followerId}_${followedId}`;

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const followRef = doc(db, 'follows', followId);
      const snap = await getDoc(followRef);
      if (!snap.exists()) return;

      await deleteDoc(followRef);

      const followerRef = doc(db, 'users', followerId);
      const followerSnap = await getDoc(followerRef);
      if (followerSnap.exists()) {
        const u = followerSnap.data() as User;
        await updateDoc(followerRef, { followingCount: Math.max(0, (u.followingCount || 0) - 1) });
      }

      const followedRef = doc(db, 'users', followedId);
      const followedSnap = await getDoc(followedRef);
      if (followedSnap.exists()) {
        const u = followedSnap.data() as User;
        await updateDoc(followedRef, { followersCount: Math.max(0, (u.followersCount || 0) - 1) });
      }

      return;
    } catch (e) {
      console.warn("Firestore unfollowUser failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const followIndex = cache.follows.findIndex(f => f.followerId === followerId && f.followedId === followedId);
  if (followIndex === -1) return;

  cache.follows.splice(followIndex, 1);

  const followerIdx = cache.users.findIndex(u => u.id === followerId);
  if (followerIdx !== -1) {
    cache.users[followerIdx].followingCount = Math.max(0, (cache.users[followerIdx].followingCount || 0) - 1);
  }
  const followedIdx = cache.users.findIndex(u => u.id === followedId);
  if (followedIdx !== -1) {
    cache.users[followedIdx].followersCount = Math.max(0, (cache.users[followedIdx].followersCount || 0) - 1);
  }

  saveLocal();
}

export async function isFollowing(followerId: string, followedId: string): Promise<boolean> {
  const followId = `fol_${followerId}_${followedId}`;
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const snap = await getDoc(doc(db, 'follows', followId));
      return snap.exists();
    } catch (e) {
      console.warn("Firestore isFollowing failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.follows.some(f => f.followerId === followerId && f.followedId === followedId);
}

export async function getFollowers(userId: string): Promise<User[]> {
  if (db) {
    try {
      const q = query(collection(db, 'follows'), where('followedId', '==', userId));
      const snap = await getDocs(q);
      const followerIds = snap.docs.map(doc => doc.data().followerId);
      const usersList = await Promise.all(followerIds.map(id => getUserById(id)));
      return usersList.filter(Boolean) as User[];
    } catch (e) {
      console.warn("Firestore getFollowers failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  const ids = cache.follows.filter(f => f.followedId === userId).map(f => f.followerId);
  return cache.users.filter(u => ids.includes(u.id));
}

export async function getFollowing(userId: string): Promise<User[]> {
  if (db) {
    try {
      const q = query(collection(db, 'follows'), where('followerId', '==', userId));
      const snap = await getDocs(q);
      const followedIds = snap.docs.map(doc => doc.data().followedId);
      const usersList = await Promise.all(followedIds.map(id => getUserById(id)));
      return usersList.filter(Boolean) as User[];
    } catch (e) {
      console.warn("Firestore getFollowing failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  const ids = cache.follows.filter(f => f.followerId === userId).map(f => f.followedId);
  return cache.users.filter(u => ids.includes(u.id));
}

// --- STORE OPERATIONS ---

export async function getStores(): Promise<Store[]> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const snap = await getDocs(collection(db, 'stores'));
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Store));
    } catch (e) {
      console.warn("Firestore getStores failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.stores;
}

export async function getStoreById(id: string): Promise<Store | undefined> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const snap = await getDoc(doc(db, 'stores', id));
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() } as Store;
      }
    } catch (e) {
      console.warn("Firestore getStoreById failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.stores.find(s => s.id === id);
}

export async function getStoresByOwnerId(ownerId: string): Promise<Store[]> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q = query(collection(db, 'stores'), where('ownerId', '==', ownerId));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Store));
    } catch (e) {
      console.warn("Firestore getStoresByOwnerId failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.stores.filter(s => s.ownerId === ownerId);
}

export async function createStore(
  storeData: Omit<Store, 'id' | 'createdAt' | 'rating' | 'reviewsCount' | 'followersCount'>
): Promise<Store> {
  const storeId = 'str_' + Math.random().toString(36).substr(2, 9);
  const newStore: Store = {
    id: storeId,
    ...storeData,
    rating: 5.0,
    reviewsCount: 0,
    followersCount: 0,
    createdAt: new Date().toISOString()
  };

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      await setDoc(doc(db, 'stores', storeId), newStore);
      return newStore;
    } catch (e) {
      console.warn("Firestore createStore failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  cache.stores.push(newStore);
  saveLocal();
  return newStore;
}

export async function updateStore(id: string, updates: Partial<Store>): Promise<Store> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const storeRef = doc(db, 'stores', id);
      await updateDoc(storeRef, updates);
      const snap = await getDoc(storeRef);
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() } as Store;
      }
    } catch (e) {
      console.warn("Firestore updateStore failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const index = cache.stores.findIndex(s => s.id === id);
  if (index !== -1) {
    cache.stores[index] = { ...cache.stores[index], ...updates };
    saveLocal();
    return cache.stores[index];
  }
  throw new Error(`Store with ID ${id} not found`);
}

export async function deleteStore(id: string): Promise<void> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      await deleteDoc(doc(db, 'stores', id));
      return;
    } catch (e) {
      console.warn("Firestore deleteStore failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const index = cache.stores.findIndex(s => s.id === id);
  if (index !== -1) {
    cache.stores.splice(index, 1);
    saveLocal();
    return;
  }
  throw new Error(`Store with ID ${id} not found`);
}

// --- PIN OPERATIONS ---

export async function getPins(): Promise<Pin[]> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const snap = await getDocs(collection(db, 'pins'));
      return snap.docs.map(doc => doc.data() as Pin);
    } catch (e) {
      console.warn("Firestore getPins failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.pins;
}

export async function getPinById(id: string): Promise<Pin | undefined> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const snap = await getDoc(doc(db, 'pins', id));
      if (snap.exists()) {
        return snap.data() as Pin;
      }
    } catch (e) {
      console.warn("Firestore getPinById failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.pins.find(p => p.id === id);
}

export async function createPin(
  pinData: Omit<Pin, 'id' | 'likesCount' | 'commentsCount' | 'savedCount'>
): Promise<Pin> {
  const pinId = 'pin_' + Math.random().toString(36).substr(2, 9);
  const newPin: Pin = {
    id: pinId,
    ...pinData,
    likesCount: 0,
    commentsCount: 0,
    savedCount: 0
  };

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      await setDoc(doc(db, 'pins', pinId), newPin);
      return newPin;
    } catch (e) {
      console.warn("Firestore createPin failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  cache.pins.push(newPin);
  saveLocal();
  return newPin;
}

export async function updatePin(id: string, updates: Partial<Pin>): Promise<Pin> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const pinRef = doc(db, 'pins', id);
      await updateDoc(pinRef, updates);
      const snap = await getDoc(pinRef);
      if (snap.exists()) {
        return snap.data() as Pin;
      }
    } catch (e) {
      console.warn("Firestore updatePin failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const index = cache.pins.findIndex(p => p.id === id);
  if (index !== -1) {
    cache.pins[index] = { ...cache.pins[index], ...updates };
    saveLocal();
    return cache.pins[index];
  }
  throw new Error(`Pin with ID ${id} not found`);
}

export async function deletePin(id: string): Promise<void> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      await deleteDoc(doc(db, 'pins', id));
      return;
    } catch (e) {
      console.warn("Firestore deletePin failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const index = cache.pins.findIndex(p => p.id === id);
  if (index !== -1) {
    cache.pins.splice(index, 1);
    saveLocal();
    return;
  }
  throw new Error(`Pin with ID ${id} not found`);
}

export async function likePin(userId: string, pinId: string): Promise<void> {
  const likeId = `lk_${userId}_${pinId}`;
  const newLike: Like = {
    id: likeId,
    userId,
    pinId,
    createdAt: new Date().toISOString()
  };

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const likeRef = doc(db, 'likes', likeId);
      const snap = await getDoc(likeRef);
      if (snap.exists()) return;

      await setDoc(likeRef, newLike);

      const pinRef = doc(db, 'pins', pinId);
      const pinSnap = await getDoc(pinRef);
      if (pinSnap.exists()) {
        const p = pinSnap.data() as Pin;
        await updateDoc(pinRef, { likesCount: (p.likesCount || 0) + 1 });

        const liker = await getUserById(userId);
        await createNotification({
          userId: p.sellerId,
          type: 'like',
          title: 'Pin Liked',
          body: `${liker?.name || 'Someone'} liked your pin: "${p.title}".`,
          relatedId: pinId
        });
      }
      return;
    } catch (e) {
      console.warn("Firestore likePin failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const exists = cache.likes.some(l => l.userId === userId && l.pinId === pinId);
  if (exists) return;

  cache.likes.push(newLike);

  const pinIdx = cache.pins.findIndex(p => p.id === pinId);
  if (pinIdx !== -1) {
    cache.pins[pinIdx].likesCount = (cache.pins[pinIdx].likesCount || 0) + 1;

    const liker = cache.users.find(u => u.id === userId);
    const sellerId = cache.pins[pinIdx].sellerId;
    const notifId = 'notif_' + Math.random().toString(36).substr(2, 9);
    cache.notifications.push({
      id: notifId,
      userId: sellerId,
      type: 'like',
      title: 'Pin Liked',
      body: `${liker?.name || 'Someone'} liked your pin: "${cache.pins[pinIdx].title}".`,
      relatedId: pinId,
      isRead: false,
      createdAt: new Date().toISOString()
    });
  }

  saveLocal();
}

export async function unlikePin(userId: string, pinId: string): Promise<void> {
  const likeId = `lk_${userId}_${pinId}`;

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const likeRef = doc(db, 'likes', likeId);
      const snap = await getDoc(likeRef);
      if (!snap.exists()) return;

      await deleteDoc(likeRef);

      const pinRef = doc(db, 'pins', pinId);
      const pinSnap = await getDoc(pinRef);
      if (pinSnap.exists()) {
        const p = pinSnap.data() as Pin;
        await updateDoc(pinRef, { likesCount: Math.max(0, (p.likesCount || 0) - 1) });
      }
      return;
    } catch (e) {
      console.warn("Firestore unlikePin failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const likeIdx = cache.likes.findIndex(l => l.userId === userId && l.pinId === pinId);
  if (likeIdx === -1) return;

  cache.likes.splice(likeIdx, 1);

  const pinIdx = cache.pins.findIndex(p => p.id === pinId);
  if (pinIdx !== -1) {
    cache.pins[pinIdx].likesCount = Math.max(0, (cache.pins[pinIdx].likesCount || 0) - 1);
  }

  saveLocal();
}

export async function isPinLiked(userId: string, pinId: string): Promise<boolean> {
  const likeId = `lk_${userId}_${pinId}`;
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const snap = await getDoc(doc(db, 'likes', likeId));
      return snap.exists();
    } catch (e) {
      console.warn("Firestore isPinLiked failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.likes.some(l => l.userId === userId && l.pinId === pinId);
}

export async function getLikedPins(userId: string): Promise<any[]> {
  let likedPinIds: string[] = [];

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q = query(collection(db, 'likes'), where('userId', '==', userId));
      const snap = await getDocs(q);
      likedPinIds = snap.docs.map(doc => (doc.data() as Like).pinId);
    } catch (e) {
      console.warn("Firestore getLikedPins failed, falling back to localStorage", e);
    }
  }

  if (likedPinIds.length === 0) {
    loadLocal();
    likedPinIds = cache.likes.filter(l => l.userId === userId).map(l => l.pinId);
  }

  if (likedPinIds.length === 0) return [];

  const allPins = await getPins();
  const allUsers = await getUsers();
  const allStores = await getStores();
  const userMap = new Map(allUsers.map(u => [u.id, u]));
  const storeMap = new Map(allStores.map(s => [s.id, s]));

  return allPins
    .filter(p => likedPinIds.includes(p.id))
    .map(p => {
      const creator = userMap.get(p.sellerId);
      let cName = creator ? creator.name : 'Unknown Creator';
      let cAvatar = creator ? creator.avatar : `https://api.dicebear.com/7.x/bottts/svg?seed=${p.sellerId}`;
      let cUser = creator ? creator.username : 'creator';
      let isStorePost = false;

      if (p.storeId && storeMap.has(p.storeId)) {
        const store = storeMap.get(p.storeId)!;
        cName = store.name;
        cAvatar = store.logoUrl;
        cUser = store.username;
        isStorePost = true;
      }

      const isSellable = (p as any).isSellable !== undefined ? (p as any).isSellable : p.itemType === 'product';
      const isBookable = (p as any).isBookable !== undefined ? (p as any).isBookable : p.itemType === 'service';
      return {
        ...p,
        likes: p.likesCount,
        isShoppable: isSellable || isBookable,
        isSellable,
        isBookable,
        creator: { id: p.sellerId, name: cName, avatar: cAvatar, username: cUser, isStore: isStorePost, storeId: p.storeId },
        bookingSlots: p.bookingSlots && p.bookingSlots.length > 0 ? p.bookingSlots : undefined
      };
    });
}

export async function getCommentsByPinId(pinId: string): Promise<Comment[]> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q = query(collection(db, 'comments'), where('pinId', '==', pinId));
      const snap = await getDocs(q);
      const list = snap.docs.map(doc => doc.data() as Comment);
      return list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } catch (e) {
      console.warn("Firestore getCommentsByPinId failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.comments
    .filter(c => c.pinId === pinId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export async function addCommentToPin(pinId: string, userId: string, content: string): Promise<Comment> {
  const commentId = 'cmt_' + Math.random().toString(36).substr(2, 9);
  const user = await getUserById(userId);
  const newComment: Comment = {
    id: commentId,
    pinId,
    userId,
    userName: user?.name || 'Someone',
    userAvatar: user?.avatar || '',
    content,
    createdAt: new Date().toISOString()
  };

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      await setDoc(doc(db, 'comments', commentId), newComment);

      const pinRef = doc(db, 'pins', pinId);
      const pinSnap = await getDoc(pinRef);
      if (pinSnap.exists()) {
        const p = pinSnap.data() as Pin;
        await updateDoc(pinRef, { commentsCount: (p.commentsCount || 0) + 1 });

        await createNotification({
          userId: p.sellerId,
          type: 'comment',
          title: 'New Comment',
          body: `${user?.name || 'Someone'} commented on your pin: "${p.title}".`,
          relatedId: pinId
        });
      }
      return newComment;
    } catch (e) {
      console.warn("Firestore addCommentToPin failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  cache.comments.push(newComment);

  const pinIdx = cache.pins.findIndex(p => p.id === pinId);
  if (pinIdx !== -1) {
    cache.pins[pinIdx].commentsCount = (cache.pins[pinIdx].commentsCount || 0) + 1;

    const sellerId = cache.pins[pinIdx].sellerId;
    const notifId = 'notif_' + Math.random().toString(36).substr(2, 9);
    cache.notifications.push({
      id: notifId,
      userId: sellerId,
      type: 'comment',
      title: 'New Comment',
      body: `${user?.name || 'Someone'} commented on your pin: "${cache.pins[pinIdx].title}".`,
      relatedId: pinId,
      isRead: false,
      createdAt: new Date().toISOString()
    });
  }

  saveLocal();
  return newComment;
}

// --- BOARD OPERATIONS ---

export async function getBoardsByUserId(userId: string): Promise<Board[]> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q = query(collection(db, 'boards'), where('userId', '==', userId));
      const snap = await getDocs(q);
      return snap.docs.map(doc => doc.data() as Board);
    } catch (e) {
      console.warn("Firestore getBoardsByUserId failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.boards.filter(b => b.userId === userId);
}

export async function createBoard(userId: string, name: string, pinIds: string[] = []): Promise<Board> {
  const boardId = 'brd_' + Math.random().toString(36).substr(2, 9);
  const newBoard: Board = {
    id: boardId,
    name,
    userId,
    pins: pinIds
  };

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      await setDoc(doc(db, 'boards', boardId), newBoard);

      for (const pinId of pinIds) {
        const pinRef = doc(db, 'pins', pinId);
        const pinSnap = await getDoc(pinRef);
        if (pinSnap.exists()) {
          const p = pinSnap.data() as Pin;
          await updateDoc(pinRef, { savedCount: (p.savedCount || 0) + 1 });
        }
      }
      return newBoard;
    } catch (e) {
      console.warn("Firestore createBoard failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  cache.boards.push(newBoard);
  for (const pinId of pinIds) {
    const pinIdx = cache.pins.findIndex(p => p.id === pinId);
    if (pinIdx !== -1) {
      cache.pins[pinIdx].savedCount = (cache.pins[pinIdx].savedCount || 0) + 1;
    }
  }
  saveLocal();
  return newBoard;
}

export async function addPinToBoard(boardId: string, pinId: string): Promise<Board> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const boardRef = doc(db, 'boards', boardId);
      const boardSnap = await getDoc(boardRef);
      if (boardSnap.exists()) {
        const board = boardSnap.data() as Board;
        if (!board.pins.includes(pinId)) {
          board.pins.push(pinId);
          await updateDoc(boardRef, { pins: board.pins });

          const pinRef = doc(db, 'pins', pinId);
          const pinSnap = await getDoc(pinRef);
          if (pinSnap.exists()) {
            const p = pinSnap.data() as Pin;
            await updateDoc(pinRef, { savedCount: (p.savedCount || 0) + 1 });
          }
        }
        return board;
      }
    } catch (e) {
      console.warn("Firestore addPinToBoard failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const boardIndex = cache.boards.findIndex(b => b.id === boardId);
  if (boardIndex !== -1) {
    if (!cache.boards[boardIndex].pins.includes(pinId)) {
      cache.boards[boardIndex].pins.push(pinId);
      const pinIndex = cache.pins.findIndex(p => p.id === pinId);
      if (pinIndex !== -1) {
        cache.pins[pinIndex].savedCount = (cache.pins[pinIndex].savedCount || 0) + 1;
      }
      saveLocal();
    }
    return cache.boards[boardIndex];
  }
  throw new Error(`Board with ID ${boardId} not found`);
}

export async function removePinFromBoard(boardId: string, pinId: string): Promise<Board> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const boardRef = doc(db, 'boards', boardId);
      const boardSnap = await getDoc(boardRef);
      if (boardSnap.exists()) {
        const board = boardSnap.data() as Board;
        const pinIndex = board.pins.indexOf(pinId);
        if (pinIndex !== -1) {
          board.pins.splice(pinIndex, 1);
          await updateDoc(boardRef, { pins: board.pins });

          const pinRef = doc(db, 'pins', pinId);
          const pinSnap = await getDoc(pinRef);
          if (pinSnap.exists()) {
            const p = pinSnap.data() as Pin;
            await updateDoc(pinRef, { savedCount: Math.max(0, (p.savedCount || 0) - 1) });
          }
        }
        return board;
      }
    } catch (e) {
      console.warn("Firestore removePinFromBoard failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const boardIndex = cache.boards.findIndex(b => b.id === boardId);
  if (boardIndex !== -1) {
    const pinIndex = cache.boards[boardIndex].pins.indexOf(pinId);
    if (pinIndex !== -1) {
      cache.boards[boardIndex].pins.splice(pinIndex, 1);
      const pIdx = cache.pins.findIndex(p => p.id === pinId);
      if (pIdx !== -1) {
        cache.pins[pIdx].savedCount = Math.max(0, (cache.pins[pIdx].savedCount || 0) - 1);
      }
      saveLocal();
    }
    return cache.boards[boardIndex];
  }
  throw new Error(`Board with ID ${boardId} not found`);
}

export async function isPinSavedInAnyBoard(userId: string, pinId: string): Promise<boolean> {
  const userBoards = await getBoardsByUserId(userId);
  return userBoards.some(board => board.pins.includes(pinId));
}

// --- ORDER & BOOKING OPERATIONS ---

export async function getOrdersByBuyerId(buyerId: string): Promise<Order[]> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q = query(collection(db, 'orders'), where('buyerId', '==', buyerId));
      const snap = await getDocs(q);
      const list = snap.docs.map(doc => doc.data() as Order);
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      console.warn("Firestore getOrdersByBuyerId failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.orders
    .filter(o => o.buyerId === buyerId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getOrdersBySellerId(sellerId: string): Promise<Order[]> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q = query(collection(db, 'orders'), where('sellerId', '==', sellerId));
      const snap = await getDocs(q);
      const list = snap.docs.map(doc => doc.data() as Order);
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      console.warn("Firestore getOrdersBySellerId failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.orders
    .filter(o => o.sellerId === sellerId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getOrderById(orderId: string): Promise<Order | undefined> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const snap = await getDoc(doc(db, 'orders', orderId));
      if (snap.exists()) {
        return snap.data() as Order;
      }
    } catch (e) {
      console.warn("Firestore getOrderById failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.orders.find(o => o.id === orderId);
}

export async function createOrder(
  order: Omit<Order, 'id' | 'createdAt' | 'status'> & { status?: Order['status'] }
): Promise<Order> {
  const orderId = 'ord_' + Math.random().toString(36).substr(2, 9);
  const newOrder: Order = {
    id: orderId,
    ...order,
    status: order.status || 'pending',
    createdAt: new Date().toISOString()
  };

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      // Strip undefined fields — Firestore rejects undefined values
      const cleanOrder = Object.fromEntries(
        Object.entries(newOrder).filter(([, v]) => v !== undefined)
      );
      await setDoc(doc(db, 'orders', orderId), cleanOrder);

      const buyer = await getUserById(order.buyerId);
      await createNotification({
        userId: order.sellerId,
        type: 'order_update',
        title: 'New Order Received',
        body: `You received a new order for "${order.itemTitle}" (x${order.quantity}) from ${buyer?.name || 'a buyer'}.`,
        relatedId: orderId
      });

      return newOrder;
    } catch (e) {
      console.warn("Firestore createOrder failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  cache.orders.push(newOrder);

  const buyer = cache.users.find(u => u.id === order.buyerId);
  const notifId = 'notif_' + Math.random().toString(36).substr(2, 9);
  cache.notifications.push({
    id: notifId,
    userId: order.sellerId,
    type: 'order_update',
    title: 'New Order Received',
    body: `You received a new order for "${order.itemTitle}" (x${order.quantity}) from ${buyer?.name || 'a buyer'}.`,
    relatedId: orderId,
    isRead: false,
    createdAt: new Date().toISOString()
  });

  saveLocal();
  return newOrder;
}

export async function updateOrderStatus(orderId: string, status: Order['status'], extra?: { trackingNumber?: string; cancelReason?: string }): Promise<Order> {
  const now = new Date().toISOString();
  const timestampField: Record<string, string> = {};
  if (status === 'confirmed') timestampField.confirmedAt = now;
  if (status === 'shipped') timestampField.shippedAt = now;
  if (status === 'delivered') timestampField.deliveredAt = now;
  if (status === 'completed') timestampField.completedAt = now;
  if (status === 'cancelled') timestampField.cancelledAt = now;

  const updateData: any = { status, ...timestampField };
  if (extra?.trackingNumber) updateData.trackingNumber = extra.trackingNumber;
  if (extra?.cancelReason) updateData.cancelReason = extra.cancelReason;

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, updateData);
      const snap = await getDoc(orderRef);
      if (snap.exists()) {
        const o = snap.data() as Order;

        // Notify the relevant party
        const notifyUserId = status === 'delivered' || status === 'completed' || status === 'cancelled'
          ? o.sellerId  // notify seller when buyer confirms delivery/completes/cancels
          : o.buyerId;  // notify buyer when seller confirms/ships

        const statusLabel = status.replace(/_/g, ' ');
        let notifBody = `Your order for "${o.itemTitle}" is now: ${statusLabel}.`;
        if (status === 'shipped' && extra?.trackingNumber) {
          notifBody = `Your order for "${o.itemTitle}" has been shipped! Tracking: ${extra.trackingNumber}`;
        }
        if (status === 'cancelled' && extra?.cancelReason) {
          notifBody = `Your order for "${o.itemTitle}" has been cancelled. Reason: ${extra.cancelReason}`;
        }

        await createNotification({
          userId: notifyUserId,
          type: 'order_update',
          title: 'Order Status Updated',
          body: notifBody,
          relatedId: orderId
        });

        return o;
      }
    } catch (e) {
      console.warn("Firestore updateOrderStatus failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const index = cache.orders.findIndex(o => o.id === orderId);
  if (index !== -1) {
    Object.assign(cache.orders[index], updateData);
    const o = cache.orders[index];

    const notifyUserId = status === 'delivered' || status === 'completed' || status === 'cancelled'
      ? o.sellerId
      : o.buyerId;

    const statusLabel = status.replace(/_/g, ' ');
    let notifBody = `Your order for "${o.itemTitle}" is now: ${statusLabel}.`;
    if (status === 'shipped' && extra?.trackingNumber) {
      notifBody = `Your order for "${o.itemTitle}" has been shipped! Tracking: ${extra.trackingNumber}`;
    }
    if (status === 'cancelled' && extra?.cancelReason) {
      notifBody = `Your order for "${o.itemTitle}" has been cancelled. Reason: ${extra.cancelReason}`;
    }

    const notifId = 'notif_' + Math.random().toString(36).substr(2, 9);
    cache.notifications.push({
      id: notifId,
      userId: notifyUserId,
      type: 'order_update',
      title: 'Order Status Updated',
      body: notifBody,
      relatedId: orderId,
      isRead: false,
      createdAt: now
    });

    saveLocal();
    return o;
  }
  throw new Error(`Order with ID ${orderId} not found`);
}

// --- MESSAGING & CUSTOM ORDERS ---

export async function getMessages(userId1: string, userId2: string): Promise<Message[]> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q1 = query(
        collection(db, 'messages'),
        where('senderId', '==', userId1),
        where('receiverId', '==', userId2)
      );
      const q2 = query(
        collection(db, 'messages'),
        where('senderId', '==', userId2),
        where('receiverId', '==', userId1)
      );
      const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
      const m1 = snap1.docs.map(d => d.data() as Message);
      const m2 = snap2.docs.map(d => d.data() as Message);
      return [...m1, ...m2].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    } catch (e) {
      console.warn("Firestore getMessages failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  return cache.messages
    .filter(m =>
      (m.senderId === userId1 && m.receiverId === userId2) ||
      (m.senderId === userId2 && m.receiverId === userId1)
    )
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

export async function sendMessage(
  senderId: string,
  receiverId: string,
  content: string,
  type: Message['type'] = 'text',
  customOrderDetails?: Message['customOrderDetails'],
  bookingDetails?: Message['bookingDetails']
): Promise<Message> {
  const messageId = 'msg_' + Math.random().toString(36).substr(2, 9);
  const newMessage: Message = {
    id: messageId,
    senderId,
    receiverId,
    content,
    timestamp: new Date().toISOString(),
    type,
    ...(customOrderDetails ? { customOrderDetails } : {}),
    ...(bookingDetails ? { bookingDetails } : {})
  };

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      await setDoc(doc(db, 'messages', messageId), newMessage);
      return newMessage;
    } catch (e) {
      console.warn("Firestore sendMessage failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  cache.messages.push(newMessage);
  saveLocal();
  return newMessage;
}

export async function sendBookingRequest(
  buyerId: string,
  sellerId: string,
  pinTitle: string,
  pinId: string,
  pinImageUrl: string,
  pinPrice: number,
  selectedSlot?: string,
  buyerNotes?: string
): Promise<void> {
  const msgContent = selectedSlot
    ? `📅 Booking Request for "${pinTitle}" — Slot: ${selectedSlot}${buyerNotes ? `\nNotes: ${buyerNotes}` : ''}`
    : `📅 Booking Request for "${pinTitle}"${buyerNotes ? `\nNotes: ${buyerNotes}` : ''}\n\nI'd like to discuss scheduling an appointment.`;

  await sendMessage(buyerId, sellerId, msgContent, 'booking_request', undefined, {
    pinId,
    pinTitle,
    pinImageUrl,
    pinPrice,
    slot: selectedSlot,
    notes: buyerNotes,
    status: 'pending'
  });

  const bookingRecord = { pinId, pinTitle, pinImageUrl, pinPrice, slot: selectedSlot, notes: buyerNotes, status: 'pending' as const, timestamp: new Date().toISOString() };
  const existingBookings = JSON.parse(localStorage.getItem('chat_bookings') || '{}');
  const convKey = [buyerId, sellerId].sort().join('_');
  if (!existingBookings[convKey]) existingBookings[convKey] = [];
  existingBookings[convKey].push(bookingRecord);
  localStorage.setItem('chat_bookings', JSON.stringify(existingBookings));

  await createNotification({
    userId: sellerId,
    type: 'order_update',
    title: '📅 New Booking Request',
    body: `A client requested an appointment for "${pinTitle}". Check your messages to confirm.`,
    relatedId: pinId
  });
}

export function getChatBookings(userId: string, otherUserId: string): Array<{ pinId: string; pinTitle: string; pinImageUrl: string; pinPrice: number; slot?: string; notes?: string; status: string; timestamp: string }> {
  const allBookings = JSON.parse(localStorage.getItem('chat_bookings') || '{}');
  const convKey = [userId, otherUserId].sort().join('_');
  return allBookings[convKey] || [];
}

export async function updateCustomOrderStatus(messageId: string, status: 'accepted' | 'declined'): Promise<Message> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const msgRef = doc(db, 'messages', messageId);
      const snap = await getDoc(msgRef);
      if (snap.exists()) {
        const msg = snap.data() as Message;
        if (msg.customOrderDetails) {
          msg.customOrderDetails.status = status;
          await updateDoc(msgRef, { customOrderDetails: msg.customOrderDetails });

          if (status === 'accepted') {
            const sender = await getUserById(msg.senderId);
            const receiver = await getUserById(msg.receiverId);
            let buyerId = '';
            let sellerId = '';
            if (sender?.isSeller) {
              sellerId = sender.id;
              buyerId = receiver?.id || '';
            } else {
              buyerId = sender?.id || '';
              sellerId = receiver?.id || '';
            }

            await createOrder({
              buyerId,
              sellerId,
              itemType: 'product',
              itemId: messageId,
              itemTitle: msg.customOrderDetails.itemTitle,
              itemPrice: msg.customOrderDetails.price,
              quantity: 1,
              totalAmount: msg.customOrderDetails.price,
              status: 'pending',
              notes: (msg.customOrderDetails as any).notes || 'Custom Order from Chat'
            });
          }
          return msg;
        }
      }
    } catch (e) {
      console.warn("Firestore updateCustomOrderStatus failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const index = cache.messages.findIndex(m => m.id === messageId);
  if (index !== -1 && cache.messages[index].customOrderDetails) {
    cache.messages[index].customOrderDetails!.status = status;
    const msg = cache.messages[index];

    if (status === 'accepted') {
      const sender = cache.users.find(u => u.id === msg.senderId);
      const receiver = cache.users.find(u => u.id === msg.receiverId);
      let buyerId = '';
      let sellerId = '';
      if (sender?.isSeller) {
        sellerId = sender.id;
        buyerId = receiver?.id || '';
      } else {
        buyerId = sender?.id || '';
        sellerId = receiver?.id || '';
      }

      const orderId = 'ord_' + Math.random().toString(36).substr(2, 9);
      const newOrder: Order = {
        id: orderId,
        buyerId,
        sellerId,
        itemType: 'product',
        itemId: messageId,
        itemTitle: msg.customOrderDetails!.itemTitle,
        itemPrice: msg.customOrderDetails!.price,
        quantity: 1,
        totalAmount: msg.customOrderDetails!.price,
        status: 'pending',
        notes: (msg.customOrderDetails as any).notes || 'Custom Order from Chat',
        createdAt: new Date().toISOString()
      };
      cache.orders.push(newOrder);

      const buyerName = sender?.isSeller ? receiver?.name : sender?.name;
      const notifId = 'notif_' + Math.random().toString(36).substr(2, 9);
      cache.notifications.push({
        id: notifId,
        userId: sellerId,
        type: 'order_update',
        title: 'Custom Order Accepted',
        body: `Buyer ${buyerName} accepted your custom order proposal: "${msg.customOrderDetails!.itemTitle}".`,
        relatedId: orderId,
        isRead: false,
        createdAt: new Date().toISOString()
      });
    }

    saveLocal();
    return msg;
  }
  throw new Error(`Message with ID ${messageId} not found or is not a custom order`);
}

export async function updateBookingStatus(messageId: string, status: 'accepted' | 'declined'): Promise<Message> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const msgRef = doc(db, 'messages', messageId);
      const snap = await getDoc(msgRef);
      if (snap.exists()) {
        const msg = snap.data() as Message;
        if (msg.bookingDetails) {
          msg.bookingDetails.status = status;
          await updateDoc(msgRef, { bookingDetails: msg.bookingDetails });
          return msg;
        }
      }
    } catch (e) {
      console.warn("Firestore updateBookingStatus failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  const index = cache.messages.findIndex(m => m.id === messageId);
  if (index !== -1 && cache.messages[index].bookingDetails) {
    cache.messages[index].bookingDetails!.status = status;
    saveLocal();
    return cache.messages[index];
  }
  throw new Error(`Message with ID ${messageId} not found or is not a booking request`);
}

export async function getConversations(userId: string): Promise<Array<{ otherUser: User; lastMessage: Message }>> {
  let userMessages: Message[] = [];
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q1 = query(collection(db, 'messages'), where('senderId', '==', userId));
      const q2 = query(collection(db, 'messages'), where('receiverId', '==', userId));
      const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
      const m1 = snap1.docs.map(doc => doc.data() as Message);
      const m2 = snap2.docs.map(doc => doc.data() as Message);
      userMessages = [...m1, ...m2];
    } catch (e) {
      console.warn("Firestore getConversations failed, using localStorage fallback", e);
      loadLocal();
      userMessages = cache.messages.filter(m => m.senderId === userId || m.receiverId === userId);
    }
  } else {
    loadLocal();
    userMessages = cache.messages.filter(m => m.senderId === userId || m.receiverId === userId);
  }

  const latestMessageMap = new Map<string, Message>();
  for (const m of userMessages) {
    const otherId = m.senderId === userId ? m.receiverId : m.senderId;
    const existing = latestMessageMap.get(otherId);
    if (!existing || new Date(m.timestamp) > new Date(existing.timestamp)) {
      latestMessageMap.set(otherId, m);
    }
  }

  const results: Array<{ otherUser: User; lastMessage: Message }> = [];
  for (const [otherId, lastMessage] of latestMessageMap.entries()) {
    const otherUser = await getUserById(otherId);
    if (otherUser) {
      results.push({ otherUser, lastMessage });
    }
  }

  return results.sort((a, b) => new Date(b.lastMessage.timestamp).getTime() - new Date(a.lastMessage.timestamp).getTime());
}

// --- NOTIFICATION OPERATIONS ---

export async function getNotificationsByUserId(userId: string): Promise<Notification[]> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q = query(collection(db, 'notifications'), where('userId', '==', userId));
      const snap = await getDocs(q);
      const list = snap.docs.map(doc => doc.data() as Notification);
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      console.warn("Firestore getNotificationsByUserId failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  return cache.notifications
    .filter(n => n.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const notifRef = doc(db, 'notifications', notificationId);
      await updateDoc(notifRef, { isRead: true });
      return;
    } catch (e) {
      console.warn("Firestore markNotificationAsRead failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  const index = cache.notifications.findIndex(n => n.id === notificationId);
  if (index !== -1) {
    cache.notifications[index].isRead = true;
    saveLocal();
  }
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q = query(
        collection(db, 'notifications'),
        where('userId', '==', userId),
        where('isRead', '==', false)
      );
      const snap = await getDocs(q);
      const batch = writeBatch(db);
      for (const d of snap.docs) {
        batch.update(d.ref, { isRead: true });
      }
      await batch.commit();
      return;
    } catch (e) {
      console.warn("Firestore markAllNotificationsAsRead failed, falling back to localStorage", e);
    }
  }
  loadLocal();
  let updated = false;
  for (const n of cache.notifications) {
    if (n.userId === userId && !n.isRead) {
      n.isRead = true;
      updated = true;
    }
  }
  if (updated) {
    saveLocal();
  }
}

export async function createNotification(notif: Omit<Notification, 'id' | 'createdAt' | 'isRead'>): Promise<Notification> {
  const notifId = 'notif_' + Math.random().toString(36).substr(2, 9);
  const newNotif: Notification = {
    id: notifId,
    ...notif,
    isRead: false,
    createdAt: new Date().toISOString()
  };

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      await setDoc(doc(db, 'notifications', notifId), newNotif);
      return newNotif;
    } catch (e) {
      console.warn("Firestore createNotification failed, using localStorage fallback", e);
    }
  }

  loadLocal();
  cache.notifications.push(newNotif);
  saveLocal();
  return newNotif;
}

// --- REVIEW OPERATIONS ---

export async function getReviewsByPinId(pinId: string): Promise<Review[]> {
  let targetOrders: Order[] = [];
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q = query(collection(db, 'orders'), where('itemId', '==', pinId));
      const snap = await getDocs(q);
      targetOrders = snap.docs.map(doc => doc.data() as Order);
    } catch (e) {
      console.warn("Firestore getReviewsByPinId failed, falling back to localStorage", e);
      loadLocal();
      targetOrders = cache.orders.filter(o => o.itemId === pinId);
    }
  } else {
    loadLocal();
    targetOrders = cache.orders.filter(o => o.itemId === pinId);
  }

  const reviewIds = targetOrders.map(o => o.reviewId).filter(Boolean) as string[];

  if (db) {
    try {
      const results: Review[] = [];
      for (const rid of reviewIds) {
        const snap = await getDoc(doc(db, 'reviews', rid));
        if (snap.exists()) {
          results.push(snap.data() as Review);
        }
      }
      return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      console.warn("Firestore getReviewsByPinId fetching reviews failed, using localStorage fallback", e);
    }
  }

  loadLocal();
  return cache.reviews
    .filter(r => reviewIds.includes(r.id))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getReviewsBySellerId(sellerId: string): Promise<Review[]> {
  let targetOrders: Order[] = [];
  if (db) {
    try {
      await seedFirestoreIfNeeded();
      const q = query(collection(db, 'orders'), where('sellerId', '==', sellerId));
      const snap = await getDocs(q);
      targetOrders = snap.docs.map(doc => doc.data() as Order);
    } catch (e) {
      console.warn("Firestore getReviewsBySellerId failed, falling back to localStorage", e);
      loadLocal();
      targetOrders = cache.orders.filter(o => o.sellerId === sellerId);
    }
  } else {
    loadLocal();
    targetOrders = cache.orders.filter(o => o.sellerId === sellerId);
  }

  const reviewIds = targetOrders.map(o => o.reviewId).filter(Boolean) as string[];

  if (db) {
    try {
      const results: Review[] = [];
      for (const rid of reviewIds) {
        const snap = await getDoc(doc(db, 'reviews', rid));
        if (snap.exists()) {
          results.push(snap.data() as Review);
        }
      }
      return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      console.warn("Firestore getReviewsBySellerId fetching reviews failed, using localStorage fallback", e);
    }
  }

  loadLocal();
  return cache.reviews
    .filter(r => reviewIds.includes(r.id))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createReview(review: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
  const reviewId = 'rev_' + Math.random().toString(36).substr(2, 9);
  const newReview: Review = {
    id: reviewId,
    ...review,
    createdAt: new Date().toISOString()
  };

  if (db) {
    try {
      await seedFirestoreIfNeeded();
      await setDoc(doc(db, 'reviews', reviewId), newReview);

      const orderRef = doc(db, 'orders', review.orderId);
      await updateDoc(orderRef, { reviewId });

      const orderSnap = await getDoc(orderRef);
      if (orderSnap.exists()) {
        const orderData = orderSnap.data() as Order;
        const sellerId = orderData.sellerId;

        const qOrders = query(collection(db, 'orders'), where('sellerId', '==', sellerId));
        const ordersSnap = await getDocs(qOrders);
        const sellerOrders = ordersSnap.docs.map(d => d.data() as Order);

        const reviewIds = sellerOrders.map(o => o.reviewId).filter(Boolean) as string[];
        if (!reviewIds.includes(reviewId)) {
          reviewIds.push(reviewId);
        }

        let totalRating = 0;
        let reviewsCount = 0;

        for (const rid of reviewIds) {
          const rSnap = await getDoc(doc(db, 'reviews', rid));
          if (rSnap.exists()) {
            totalRating += (rSnap.data() as Review).rating;
            reviewsCount++;
          }
        }

        const averageRating = reviewsCount > 0 ? parseFloat((totalRating / reviewsCount).toFixed(1)) : 0;

        await updateDoc(doc(db, 'users', sellerId), {
          rating: averageRating,
          reviewsCount: reviewsCount
        });
      }

      return newReview;
    } catch (e) {
      console.warn("Firestore createReview failed, falling back to localStorage", e);
    }
  }

  loadLocal();
  cache.reviews.push(newReview);

  const orderIndex = cache.orders.findIndex(o => o.id === review.orderId);
  if (orderIndex !== -1) {
    cache.orders[orderIndex].reviewId = reviewId;

    const sellerId = cache.orders[orderIndex].sellerId;
    const sellerOrders = cache.orders.filter(o => o.sellerId === sellerId);
    const reviewIds = sellerOrders.map(o => o.reviewId).filter(Boolean) as string[];

    const sellerReviews = cache.reviews.filter(r => reviewIds.includes(r.id));
    const totalRating = sellerReviews.reduce((sum, r) => sum + r.rating, 0);
    const reviewsCount = sellerReviews.length;
    const averageRating = reviewsCount > 0 ? parseFloat((totalRating / reviewsCount).toFixed(1)) : 0;

    const sellerIndex = cache.users.findIndex(u => u.id === sellerId);
    if (sellerIndex !== -1) {
      cache.users[sellerIndex].rating = averageRating;
      cache.users[sellerIndex].reviewsCount = reviewsCount;
    }
  }

  saveLocal();
  return newReview;
}

// ==========================================
// 5. REACT COMPONENT STATE ADAPTER HOOKS
// ==========================================

export function useStores(ownerId?: string) {
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshStores = async () => {
    try {
      setLoading(true);
      if (ownerId) {
        const userStores = await getStoresByOwnerId(ownerId);
        setStores(userStores);
      } else {
        const allStores = await getStores();
        setStores(allStores);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshStores();
  }, [ownerId]);

  return { stores, loading, refreshStores };
}

export function usePins(category?: string, queryStr?: string) {
  const [pins, setPins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshPins = async () => {
    try {
      setLoading(true);
      const allPins = await getPins();
      const allUsers = await getUsers();
      const allStores = await getStores();
      const userMap = new Map(allUsers.map(u => [u.id, u]));
      const storeMap = new Map(allStores.map(s => [s.id, s]));

      let filtered = allPins.map(p => {
        const creator = userMap.get(p.sellerId);
        let cName = creator ? creator.name : 'Unknown Creator';
        let cAvatar = creator ? creator.avatar : `https://api.dicebear.com/7.x/bottts/svg?seed=${p.sellerId}`;
        let cUser = creator ? creator.username : 'creator';
        let isStorePost = false;

        if (p.storeId && storeMap.has(p.storeId)) {
          const store = storeMap.get(p.storeId)!;
          cName = store.name;
          cAvatar = store.logoUrl;
          cUser = store.username;
          isStorePost = true;
        }

        const isSellable = (p as any).isSellable !== undefined ? (p as any).isSellable : p.itemType === 'product';
        const isBookable = (p as any).isBookable !== undefined ? (p as any).isBookable : p.itemType === 'service';
        return {
          ...p,
          likes: p.likesCount,
          isShoppable: isSellable || isBookable,
          isSellable,
          isBookable,
          bookingStartingRate: (p as any).bookingStartingRate,
          stockCount: (p as any).stockCount,
          storeId: p.storeId,
          creator: { id: p.sellerId, name: cName, avatar: cAvatar, username: cUser, isStore: isStorePost, storeId: p.storeId },
          bookingSlots: p.bookingSlots && p.bookingSlots.length > 0 ? p.bookingSlots : undefined
        };
      });

      if (category) {
        filtered = filtered.filter(p => p.category.toLowerCase() === category.toLowerCase());
      }
      if (queryStr) {
        filtered = filtered.filter(p => 
          p.title.toLowerCase().includes(queryStr.toLowerCase()) || 
          p.description.toLowerCase().includes(queryStr.toLowerCase())
        );
      }
      setPins(filtered);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshPins();
  }, [category, queryStr]);

  const addPinFn = async (newPin: any) => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    if (!userId) return;
    const created = await createPin({
      title: newPin.title,
      description: newPin.description,
      imageUrl: newPin.imageUrl,
      price: newPin.price || 0,
      itemType: newPin.itemType || (newPin.isBookable ? 'service' : 'product'),
      category: newPin.category,
      sellerId: userId,
      ...(newPin.storeId ? { storeId: newPin.storeId } : {}),
      ...(newPin.mediaType ? { mediaType: newPin.mediaType } : {}),
      ...(newPin.videoUrl ? { videoUrl: newPin.videoUrl } : {}),
      ...(newPin.bookingSlots ? { bookingSlots: newPin.bookingSlots } : {}),
      ...(newPin.isSellable !== undefined ? { isSellable: newPin.isSellable } : {}),
      ...(newPin.isBookable !== undefined ? { isBookable: newPin.isBookable } : {}),
      ...(newPin.bookingStartingRate !== undefined ? { bookingStartingRate: newPin.bookingStartingRate } : {}),
      ...(newPin.stockCount !== undefined ? { stockCount: newPin.stockCount } : {}),
    });
    refreshPins();
    return created;
  };

  const toggleLikePinFn = async (pinId: string) => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    if (!userId) return;
    const liked = await isPinLiked(userId, pinId);
    if (liked) {
      await unlikePin(userId, pinId);
    } else {
      await likePin(userId, pinId);
    }
    refreshPins();
  };

  return { pins, loading, addPin: addPinFn, toggleLikePin: toggleLikePinFn };
}

export function usePin(pinId: string) {
  const [pin, setPin] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshPin = async () => {
    try {
      setLoading(true);
      const p = await getPinById(pinId);
      if (!p) {
        setPin(null);
        return;
      }
      
      const cComments = await getCommentsByPinId(pinId);
      const commentsDecorated = await Promise.all(cComments.map(async (c) => {
        const commenter = await getUserById(c.userId);
        return {
          id: c.id,
          userName: commenter ? commenter.name : c.userName || 'Anonymous',
          userAvatar: commenter ? commenter.avatar : c.userAvatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=commenter',
          text: comTextTranslate(c.content),
          rating: extractRating(c.content),
          timestamp: c.createdAt.split('T')[0]
        };
      }));

      const creator = await getUserById(p.sellerId);
      let cName = creator ? creator.name : 'Unknown Creator';
      let cAvatar = creator ? creator.avatar : `https://api.dicebear.com/7.x/bottts/svg?seed=${p.sellerId}`;
      let cUser = creator ? creator.username : 'creator';
      let isStorePost = false;

      if (p.storeId) {
        const store = await getStoreById(p.storeId);
        if (store) {
          cName = store.name;
          cAvatar = store.logoUrl;
          cUser = store.username;
          isStorePost = true;
        }
      }

      const isSellable = (p as any).isSellable !== undefined ? (p as any).isSellable : p.itemType === 'product';
      const isBookable = (p as any).isBookable !== undefined ? (p as any).isBookable : p.itemType === 'service';
      setPin({
        ...p,
        likes: p.likesCount,
        isShoppable: isSellable || isBookable,
        isSellable,
        isBookable,
        bookingStartingRate: (p as any).bookingStartingRate,
        stockCount: (p as any).stockCount,
        storeId: p.storeId,
        creator: { id: p.sellerId, name: cName, avatar: cAvatar, username: cUser, isStore: isStorePost, storeId: p.storeId },
        bookingSlots: p.bookingSlots && p.bookingSlots.length > 0 ? p.bookingSlots : undefined,
        comments: commentsDecorated
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshPin();
  }, [pinId]);

  const addCommentFn = async (text: string, rating?: number) => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    if (!userId) return;
    const formattedContent = rating ? `[RATING:${rating}] ${text}` : text;
    await addCommentToPin(pinId, userId, formattedContent);
    refreshPin();
  };

  const toggleLikeFn = async () => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    if (!userId) return;
    const liked = await isPinLiked(userId, pinId);
    if (liked) {
      await unlikePin(userId, pinId);
    } else {
      await likePin(userId, pinId);
    }
    refreshPin();
  };

  return { pin, loading, addComment: addCommentFn, toggleLike: toggleLikeFn, refreshPin };
}

function extractRating(content: string): number | undefined {
  const match = content.match(/\[RATING:(\d)\]/);
  return match ? parseInt(match[1], 10) : undefined;
}

function comTextTranslate(content: string): string {
  return content.replace(/\[RATING:\d\]\s*/, '');
}

export function useUser(userId: string) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const u = await getUserById(userId);
      setUser(u || null);
      setLoading(false);
    };
    if (userId) {
      load();
    }
  }, [userId]);

  return { user, loading };
}

export function useFollow(followedId: string) {
  const [following, setFollowing] = useState(false);
  const currentUserId = localStorage.getItem('profile_active_uid') || '';

  const checkFollowing = async () => {
    const res = await isFollowing(currentUserId, followedId);
    setFollowing(res);
  };

  useEffect(() => {
    if (followedId) {
      checkFollowing();
    }
  }, [followedId, currentUserId]);

  const toggleFollow = async () => {
    if (following) {
      await unfollowUser(currentUserId, followedId);
    } else {
      await followUser(currentUserId, followedId);
    }
    checkFollowing();
  };

  return { following, toggleFollow };
}

export function useBoards() {
  const [boards, setBoards] = useState<any[]>([]);

  const refreshBoards = async () => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    const all = await getBoardsByUserId(userId);
    const pinsList = await getPins();
    
    const decorated = all.map(b => {
      const firstPin = pinsList.find(p => b.pins.includes(p.id));
      return {
        id: b.id,
        name: b.name,
        pinIds: b.pins,
        coverUrl: firstPin ? firstPin.imageUrl : 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f3f5"/></svg>'
      };
    });
    setBoards(decorated);
  };

  useEffect(() => {
    refreshBoards();
  }, []);

  const createBoardFn = async (name: string) => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    const b = await createBoard(userId, name, []);
    refreshBoards();
    return b;
  };

  const savePinToBoardFn = async (pinId: string, boardId: string) => {
    await addPinToBoard(boardId, pinId);
    refreshBoards();
  };

  return { boards, createBoard: createBoardFn, savePinToBoard: savePinToBoardFn };
}

export function useBoard(boardId: string) {
  const [board, setBoard] = useState<any | null>(null);
  const [boardPins, setBoardPins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const userId = localStorage.getItem('profile_active_uid') || '';
      if (!userId) {
        setLoading(false);
        return;
      }
      const allBoards = await getBoardsByUserId(userId);
      const found = allBoards.find(b => b.id === boardId);
      if (!found) {
        setLoading(false);
        return;
      }

      const pinsList = await getPins();
      const allUsers = await getUsers();
      const userMap = new Map(allUsers.map(u => [u.id, u]));

      const matchedPins = pinsList.filter(p => found.pins.includes(p.id)).map(p => {
        const creator = userMap.get(p.sellerId);
        const cName = creator ? creator.name : 'Unknown Creator';
        const cAvatar = creator ? creator.avatar : `https://api.dicebear.com/7.x/bottts/svg?seed=${p.sellerId}`;
        const cUser = creator ? creator.username : 'creator';
        return {
          ...p,
          likes: p.likesCount,
          isShoppable: true,
          isBookable: p.itemType === 'service',
          creator: { id: p.sellerId, name: cName, avatar: cAvatar, username: cUser }
        };
      });

      setBoard({
        id: found.id,
        name: found.name,
        pinIds: found.pins
      });
      setBoardPins(matchedPins);
      setLoading(false);
    };
    load();
  }, [boardId]);

  return { board, boardPins, loading };
}

export function useChats() {
  const [chats, setChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshChats = async () => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    const convs = await getConversations(userId);
    const formatted = await Promise.all(convs.map(async (c) => {
      const msgs = await getMessages(userId, c.otherUser.id);
      
      const messagesDecorated = msgs.map(m => ({
        id: m.id,
        senderId: m.senderId,
        text: m.content,
        timestamp: m.timestamp,
        customOrderProposal: m.customOrderDetails ? {
          pinId: m.id,
          itemTitle: m.customOrderDetails.itemTitle,
          price: m.customOrderDetails.price,
          notes: m.customOrderDetails.notes || 'Custom request',
          status: m.customOrderDetails.status
        } : undefined,
        bookingRequest: m.bookingDetails ? {
          pinId: m.bookingDetails.pinId,
          pinTitle: m.bookingDetails.pinTitle,
          pinImageUrl: m.bookingDetails.pinImageUrl,
          pinPrice: m.bookingDetails.pinPrice,
          slot: m.bookingDetails.slot,
          notes: m.bookingDetails.notes,
          status: m.bookingDetails.status
        } : undefined
      }));

      return {
        id: c.otherUser.id,
        user: {
          id: c.otherUser.id,
          name: c.otherUser.name,
          username: c.otherUser.username,
          avatar: c.otherUser.avatar,
          isSeller: c.otherUser.isSeller
        },
        messages: messagesDecorated,
        bookings: getChatBookings(userId, c.otherUser.id)
      };
    }));

    setChats(formatted);
    setLoading(false);
  };

  useEffect(() => {
    refreshChats();
  }, []);

  const sendMessageFn = async (
    chatId: string,
    text: string,
    type: Message['type'] = 'text',
    customOrderDetails?: Message['customOrderDetails'],
    bookingDetails?: Message['bookingDetails']
  ) => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    await sendMessage(userId, chatId, text, type, customOrderDetails, bookingDetails);
    refreshChats();
  };

  const respondToProposalFn = async (_chatId: string, messageId: string, action: 'accept' | 'decline') => {
    const status = action === 'accept' ? 'accepted' : 'declined';
    await updateCustomOrderStatus(messageId, status);
    refreshChats();
  };

  const respondToBookingFn = async (_chatId: string, messageId: string, action: 'accept' | 'decline') => {
    const status = action === 'accept' ? 'accepted' : 'declined';
    await updateBookingStatus(messageId, status);
    refreshChats();
  };

  return { chats, loading, sendMessage: sendMessageFn, respondToProposal: respondToProposalFn, respondToBooking: respondToBookingFn, refreshChats };
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshNotifs = async () => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    const list = await getNotificationsByUserId(userId);
    const usersList = await getUsers();
    const pinsList = await getPins();
    
    // Fetch user-specific orders
    const all = await getOrdersByBuyerId(userId);
    const sellerOrders = await getOrdersBySellerId(userId);
    const ordersList = [...all, ...sellerOrders];

    const decorated = list.map(n => {
      let name = 'System Update';
      let avatar = 'https://api.dicebear.com/7.x/bottts/svg?seed=system';
      let pinImageUrl = undefined;

      if (n.type === 'follow' && n.relatedId) {
        const u = usersList.find(usr => usr.id === n.relatedId);
        if (u) {
          name = u.name;
          avatar = u.avatar;
        }
      } else if (n.type === 'like' || n.type === 'comment') {
        const p = pinsList.find(pin => pin.id === n.relatedId);
        if (p) {
          pinImageUrl = p.imageUrl;
        }
        const matchingUser = usersList.find(usr => n.body.startsWith(usr.name));
        if (matchingUser) {
          name = matchingUser.name;
          avatar = matchingUser.avatar;
        }
      } else if (n.type === 'order_update' && n.relatedId) {
        const o = ordersList.find(ord => ord.id === n.relatedId);
        if (o) {
          const oppositeUserId = o.buyerId === userId ? o.sellerId : o.buyerId;
          const userObj = usersList.find(usr => usr.id === oppositeUserId);
          if (userObj) {
            name = userObj.name;
            avatar = userObj.avatar;
          }
          const p = pinsList.find(pin => pin.id === o.itemId);
          if (p) {
            pinImageUrl = p.imageUrl;
          }
        }
      }

      return {
        id: n.id,
        type: n.type,
        user: {
          name,
          avatar
        },
        text: n.body,
        title: n.title,
        timestamp: n.createdAt.split('T')[0],
        unread: !n.isRead,
        pinImageUrl
      };
    });
    setNotifications(decorated);
    setLoading(false);
  };

  useEffect(() => {
    refreshNotifs();
  }, []);

  const markAllAsReadFn = async () => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    await markAllNotificationsAsRead(userId);
    refreshNotifs();
  };

  return { notifications, loading, markAllAsRead: markAllAsReadFn };
}

export function useOrders() {
  const [orders, setOrders] = useState<any[]>([]);

  const refreshOrders = async () => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    const user = await getUserById(userId);
    // Always fetch BOTH buyer and seller orders so users who are both can see all
    const [buyerOrdersList, sellerOrdersList] = await Promise.all([
      getOrdersByBuyerId(userId),
      user?.isSeller ? getOrdersBySellerId(userId) : Promise.resolve([])
    ]);
    // Merge and deduplicate (in case an order has matching buyerId and sellerId)
    const allMap = new Map<string, Order>();
    [...buyerOrdersList, ...sellerOrdersList].forEach(o => allMap.set(o.id, o));
    const all = Array.from(allMap.values());
    const pinsList = await getPins();

    const decorated = all.map(o => {
      const pinObj = pinsList.find(p => p.id === o.itemId);
      return {
        id: o.id,
        pinId: o.itemId,
        pinTitle: o.itemTitle,
        pinImageUrl: pinObj ? pinObj.imageUrl : 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f8f9fa"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="10" fill="%23dee2e6">Image</text></svg>',
        type: o.itemType === 'service' ? 'book' : 'buy',
        status: o.status,
        price: o.itemPrice,
        quantity: o.quantity,
        bookingSlot: o.bookingSlot || o.bookingDate,
        buyerNotes: o.notes
      };
    });
    setOrders(decorated);
  };

  useEffect(() => {
    refreshOrders();
  }, []);

  const createOrderFn = async (pin: any, type: 'buy' | 'book', slot?: string, notes?: string, qty: number = 1) => {
    const userId = localStorage.getItem('profile_active_uid') || '';
    const created = await createOrder({
      buyerId: userId,
      sellerId: pin.creator.id || pin.sellerId,
      itemType: type === 'book' ? 'service' : 'product',
      itemId: pin.id,
      itemTitle: pin.title,
      itemPrice: pin.price || 0,
      quantity: qty,
      totalAmount: (pin.price || 0) * qty,
      bookingSlot: slot,
      notes: notes
    });
    refreshOrders();
    return created;
  };

  return { orders, createOrder: createOrderFn };
}

export interface CartItem {
  pinId: string;
  title: string;
  price: number;
  imageUrl: string;
  quantity: number;
  sellerId: string;
  itemType: 'product' | 'service';
  bookingDate?: string;
  bookingSlot?: string;
}

export function useCart() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const loadItems = () => {
    try {
      const items = JSON.parse(localStorage.getItem('cart_items') || '[]');
      setCartItems(items);
    } catch (e) {
      console.error('Error loading cart items:', e);
      setCartItems([]);
    }
  };

  useEffect(() => {
    loadItems();
    window.addEventListener('cart-updated', loadItems);
    return () => {
      window.removeEventListener('cart-updated', loadItems);
    };
  }, []);

  const saveCart = (items: CartItem[]) => {
    localStorage.setItem('cart_items', JSON.stringify(items));
    setCartItems(items);
    window.dispatchEvent(new Event('cart-updated'));
  };

  const addToCart = (item: CartItem) => {
    const items = [...cartItems];
    const existingIndex = items.findIndex(i => 
      i.pinId === item.pinId && 
      i.bookingDate === item.bookingDate && 
      i.bookingSlot === item.bookingSlot
    );

    if (existingIndex !== -1) {
      items[existingIndex].quantity += item.quantity || 1;
    } else {
      items.push({ ...item });
    }
    saveCart(items);
  };

  const removeFromCart = (pinId: string, bookingDate?: string, bookingSlot?: string) => {
    const items = cartItems.filter(i => 
      !(i.pinId === pinId && i.bookingDate === bookingDate && i.bookingSlot === bookingSlot)
    );
    saveCart(items);
  };

  const updateQuantity = (pinId: string, quantity: number, bookingDate?: string, bookingSlot?: string) => {
    const items = cartItems.map(i => {
      if (i.pinId === pinId && i.bookingDate === bookingDate && i.bookingSlot === bookingSlot) {
        return { ...i, quantity: Math.max(1, quantity) };
      }
      return i;
    });
    saveCart(items);
  };

  const clearCart = () => {
    saveCart([]);
  };

  return {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart
  };
}


