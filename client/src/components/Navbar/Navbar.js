import React, { useState, useEffect } from 'react';
import { FaClipboardList, FaCalendarAlt, FaInfinity, FaUsers, FaSignOutAlt, FaBars, FaTimes } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import NotificationPopover from './NotificationPopover';
import './Navbar.css';

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const Navbar = ({ activeTab, setActiveTab }) => {
  const { currentUser, isAdmin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Lock page scroll behind the mobile drawer and close it with Escape
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    const onKey = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    if (sidebarOpen) window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [sidebarOpen]);

  const handleTabClick = (tab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    setSidebarOpen(false);
    logout();
  };

  return (
    <>
      {/* Mobile sticky top bar keeps the menu button off the board content */}
      <div className="mobile-topbar">
        <button
          className="mobile-menu-btn"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label="Toggle navigation"
          aria-expanded={sidebarOpen}
        >
          <FaBars size={20} />
        </button>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <div className={`teams-navbar ${sidebarOpen ? 'open' : ''} `}>
        <div className="navbar-brand">
          <div className="brand-logo"><FaInfinity /></div>
          <span className="brand-text">Task<b>Hub</b></span>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <FaTimes />
          </button>
        </div>

      <nav className="navbar-tabs" aria-label="Main navigation">
        <button
          type="button"
          className={`nav-tab ${activeTab === 'todo' ? 'active' : ''}`}
          onClick={() => handleTabClick('todo')}
          aria-current={activeTab === 'todo' ? 'page' : undefined}
        >
          <FaClipboardList className="nav-icon" />
          <span className="nav-label">Tasks</span>
        </button>

        <button
          type="button"
          className={`nav-tab ${activeTab === 'planner' ? 'active' : ''}`}
          onClick={() => handleTabClick('planner')}
          aria-current={activeTab === 'planner' ? 'page' : undefined}
        >
          <FaCalendarAlt className="nav-icon" />
          <span className="nav-label">Planner</span>
        </button>

        <div className={`nav-tab nav-tab-bell ${activeTab === 'notifications' ? 'active' : ''}`}>
          <NotificationPopover onViewAll={() => handleTabClick('notifications')} />
          <button
            type="button"
            className="nav-tab-label-btn"
            onClick={() => handleTabClick('notifications')}
            aria-current={activeTab === 'notifications' ? 'page' : undefined}
          >
            Notifications
          </button>
        </div>

        {isAdmin && (
          <button
            type="button"
            className={`nav-tab ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => handleTabClick('users')}
            aria-current={activeTab === 'users' ? 'page' : undefined}
          >
            <FaUsers className="nav-icon" />
            <span className="nav-label">Users</span>
          </button>
        )}
      </nav>

      <div className="navbar-footer">
        <div className="navbar-user">
          <div className="navbar-avatar">{getInitials(currentUser?.name)}</div>
          <div className="navbar-user-info">
            <span className="navbar-user-name">{currentUser?.name}</span>
            <span className={`navbar-user-role ${isAdmin ? 'admin' : 'user'}`}>
              {isAdmin ? 'Administrator' : 'Member'}
            </span>
          </div>
        </div>
        <button className="logout-btn" onClick={handleLogout} title="Sign out" aria-label="Sign out">
          <FaSignOutAlt />
        </button>
      </div>
      </div>
    </>
  );
};

export default Navbar;
