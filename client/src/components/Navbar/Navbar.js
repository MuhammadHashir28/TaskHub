import React, { useState, useEffect } from 'react';
import { FaClipboardList, FaCalendarAlt, FaInfinity, FaUsers, FaSignOutAlt, FaBars } from 'react-icons/fa';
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
      {/* Mobile hamburger menu */}
      <button
        className="mobile-menu-btn"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle navigation"
        aria-expanded={sidebarOpen}
      >
        <FaBars size={20} />
      </button>

      {/* Mobile overlay */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <div className={`teams-navbar ${sidebarOpen ? 'open' : ''} `}>
        <div className="navbar-brand">
          <div className="brand-logo"><FaInfinity /></div>
          <span className="brand-text">Task<b>Hub</b></span>
        </div>

      <div className="navbar-tabs">
        <div
          className={`nav-tab ${activeTab === 'todo' ? 'active' : ''}`}
          onClick={() => handleTabClick('todo')}
        >
          <FaClipboardList className="nav-icon" />
          <span className="nav-label">Tasks</span>
        </div>

        <div
          className={`nav-tab ${activeTab === 'planner' ? 'active' : ''}`}
          onClick={() => handleTabClick('planner')}
        >
          <FaCalendarAlt className="nav-icon" />
          <span className="nav-label">Planner</span>
        </div>

        <div
          className={`nav-tab ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => handleTabClick('notifications')}
        >
          <NotificationPopover onViewAll={() => handleTabClick('notifications')} />
          <span className="nav-label">Notifications</span>
        </div>

        {isAdmin && (
          <div
            className={`nav-tab ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => handleTabClick('users')}
          >
            <FaUsers className="nav-icon" />
            <span className="nav-label">Users</span>
          </div>
        )}
      </div>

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
        <button className="logout-btn" onClick={handleLogout} title="Sign out">
          <FaSignOutAlt />
        </button>
      </div>
      </div>
    </>
  );
};

export default Navbar;
