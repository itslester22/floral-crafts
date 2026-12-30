import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { Bell, User, ShoppingCart, Search, Plus, Film } from 'lucide-react';
import { useNotifications, useCart } from '../services/db';

export const TopNavbar: React.FC = () => {
  const navigate = useNavigate();
  const { notifications } = useNotifications();
  const { cartItems } = useCart();
  
  const unreadCount = notifications.filter((n: any) => n.unread).length;
  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const handleSearchFocus = () => {
    navigate('/search');
  };

  return (
    <header className="top-nav-bar">
      <div className="top-nav-container">
        
        {/* Left: Logo & Navigation Tabs */}
        <div className="top-nav-left">
          <Link to="/" className="top-nav-logo" title="Floral Crafts">
            <img src="./favicon.png" alt="Floral Crafts" width="28" height="28" style={{ borderRadius: '6px' }} />
            <span className="top-nav-brand-name">Floral Crafts</span>
          </Link>
          
          <NavLink to="/" className={({ isActive }) => `top-nav-btn ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>

          <NavLink to="/watch" className={({ isActive }) => `top-nav-btn ${isActive ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Film size={15} />
            Watch
          </NavLink>
          
          <NavLink to="/create" className={({ isActive }) => `top-nav-btn ${isActive ? 'active' : ''}`}>
            Create
          </NavLink>
        </div>

        {/* Center: Search Bar (redirects to search page on click/focus) */}
        <div className="top-nav-center">
          <div className="top-nav-search-box">
            <Search size={16} className="top-nav-search-icon" />
            <input
              type="text"
              placeholder="Search for flowers, crochet, plush teddy bears, photography..."
              className="top-nav-search-input"
              onFocus={handleSearchFocus}
            />
          </div>
        </div>

        {/* Right: Notifications, Cart, and Profile */}
        <div className="top-nav-right">
          
          {/* Create Button (icon only fallback for narrow desktop) */}
          <Link to="/create" className="top-nav-icon-btn mobile-hidden" title="Create Pin">
            <Plus size={20} />
          </Link>

          {/* Inbox / Notifications */}
          <Link to="/inbox" className="top-nav-icon-btn" title="Notifications & Updates">
            <Bell size={20} />
            {unreadCount > 0 && <span className="top-nav-badge">{unreadCount}</span>}
          </Link>

          {/* Shopping Cart */}
          <Link to="/cart" className="top-nav-icon-btn" title="Shopping Cart">
            <ShoppingCart size={20} />
            {cartCount > 0 && <span className="top-nav-badge">{cartCount}</span>}
          </Link>

          {/* User Profile */}
          <Link to="/profile" className="top-nav-icon-btn" title="Profile Storefront">
            <User size={20} />
          </Link>

        </div>
      </div>
    </header>
  );
};
