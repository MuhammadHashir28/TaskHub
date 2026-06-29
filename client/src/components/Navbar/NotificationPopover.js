import React, { useState, useRef, useEffect, useMemo } from 'react';
import { FaBell, FaCheckCircle, FaExclamationTriangle, FaInfoCircle, FaCheckDouble, FaExternalLinkAlt } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import './NotificationPopover.css';

const typeIcons = {
  success: <FaCheckCircle className="np-icon success" />,
  warning: <FaExclamationTriangle className="np-icon warning" />,
  info: <FaInfoCircle className="np-icon info" />,
  error: <FaExclamationTriangle className="np-icon error" />,
};

const getTimeAgo = (dateStr) => {
  const diff = Math.floor((new Date() - new Date(dateStr)) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString();
};

const NotificationPopover = ({ onViewAll }) => {
  const { notifications, setNotifications } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Normalize notifications from MongoDB (_id -> id)
  const normalizedNotifications = useMemo(() => {
    return notifications.map(n => ({
      ...n,
      id: n._id || n.id,
      type: n.type?.includes('_') ? n.type.split('_')[1] : n.type // Map task_assigned -> assigned
    }));
  }, [notifications]);

  const unread = normalizedNotifications.filter(n => !n.read);
  const recent = normalizedNotifications.slice(0, 6);
  
  // Map notification types to icon types
  const getIconType = (type) => {
    if (!type) return 'info';
    if (type.includes('success') || type === 'completed') return 'success';
    if (type.includes('warning') || type === 'overdue') return 'warning';
    if (type.includes('error') || type === 'deleted') return 'error';
    return 'info';
  };

  // Close on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const markAsRead = async (notif, e) => {
    e.stopPropagation();
    const notifId = notif._id || notif.id;

    // Update local state immediately - only mark THIS specific notification as read
    setNotifications(prev => prev.map(n => 
      (n._id === notifId || n.id === notifId) ? { ...n, read: true } : n
    ));

    // Sync to backend (backend expects Mongo _id)
    try {
      const api = await import('../../services/api').then(m => m.default);
      await api.notifications.markAsRead(notifId);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const markAllAsRead = async (e) => {
    e.stopPropagation();
    // Update local state immediately
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    // Sync to backend
    try {
      const api = await import('../../services/api').then(m => m.default);
      await api.notifications.markAllAsRead();
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const handleViewAll = () => {
    setOpen(false);
    if (onViewAll) onViewAll();
  };

  return (
    <div className="np-wrapper" ref={ref}>
      <span className="np-trigger" onClick={() => setOpen(!open)} title="Notifications">
        <FaBell className="np-bell-icon" />
        {unread.length > 0 && <span className="np-badge">{unread.length}</span>}
      </span>

      {open && (
        <div className="np-popover">
          <div className="np-header">
            <span className="np-title">Notifications</span>
            {unread.length > 0 && (
              <button className="np-mark-all" onClick={markAllAsRead}>
                <FaCheckDouble size={10} /> Mark all read
              </button>
            )}
          </div>

          <div className="np-list">
            {recent.length === 0 ? (
              <div className="np-empty">
                <FaBell className="np-empty-icon" />
                <span>No notifications yet</span>
              </div>
            ) : (
              recent.map(notif => (
                <div
                  key={notif._id || notif.id}
                  className={`np-item ${notif.read ? 'read' : 'unread'}`}
                  onClick={(e) => !notif.read && markAsRead(notif, e)}
                >
                  <div className="np-type-icon">
                    {typeIcons[getIconType(notif.type)] || typeIcons.info}
                  </div>
                  <div className="np-item-content">
                    <div className="np-item-top">
                      <span className="np-item-title">{notif.title}</span>
                      {!notif.read && <span className="np-unread-dot"></span>}
                    </div>
                    <p className="np-item-msg">{notif.message}</p>
                    <span className="np-item-time">{getTimeAgo(notif.createdAt)}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <button className="np-view-all" onClick={handleViewAll}>
            View all notifications <FaExternalLinkAlt size={9} />
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationPopover;
