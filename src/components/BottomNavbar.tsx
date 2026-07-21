import { NavLink } from 'react-router-dom';
import { Home, Search, Plus, Bell, User, ShoppingCart, Film } from 'lucide-react';
import { useNotifications, useCart } from '../services/db';

export const BottomNavbar: React.FC = () => {
  const { notifications } = useNotifications();
  const unreadCount = notifications.filter((n: any) => n.unread).length;
  const { cartItems } = useCart();
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <nav className="bottom-nav">
      <NavLink
        to="/"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Home Feed"
      >
        <Home size={24} />
      </NavLink>

      <NavLink
        to="/search"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Search & Explore"
      >
        <Search size={24} />
      </NavLink>

      <NavLink
        to="/watch"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Watch Videos"
      >
        <Film size={24} />
      </NavLink>

      <NavLink
        to="/create"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Create a Pin"
      >
        <Plus size={24} />
      </NavLink>

      <NavLink
        to="/cart"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Cart"
      >
        <ShoppingCart size={24} />
        {cartCount > 0 && <span className="nav-badge">{cartCount}</span>}
      </NavLink>

      <NavLink
        to="/inbox"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Inbox"
      >
        <Bell size={24} />
        {unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}
      </NavLink>

      <NavLink
        to="/profile"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        title="Profile"
      >
        <User size={24} />
      </NavLink>
    </nav>
  );
};
