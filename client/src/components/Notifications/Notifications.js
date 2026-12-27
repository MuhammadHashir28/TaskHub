import React, { useMemo, useState } from 'react';
import { FaBell, FaCheckCircle, FaExclamationTriangle, FaInfoCircle, FaTrash, FaCheckDouble, FaFilter, FaEnvelope, FaEnvelopeOpen } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { NOTIFICATION_TYPE_COLORS } from '../../constants/theme';
import api from '../../services/api';
import './Notifications.css';

const typeIcons = {
  success: <FaCheckCircle className="notif-icon success" />,
  warning: <FaExclamationTriangle className="notif-icon warning" />,
  info: <FaInfoCircle className="notif-icon info" />,
  error: <FaExclamationTriangle className="notif-icon error" />
};

const typeColors = NOTIFICATION_TYPE_COLORS;

const Notifications = () => {
  const { notifications, setNotifications } = useAuth();
  const [filter, setFilter] = useState('all');

  const filteredNotifs = useMemo(() => {
    if (filter === 'all') return notifications;
    if (filter === 'unread') return notifications.filter(n => !n.read);
    return notifications.filter(n => n.type === filter);
  }, [notifications, filter]);

  const markAsRead = async (notif) => {
    // Mark only THIS specific notification as read
    const notifId = notif._id || notif.id;
    setNotifications(prev => prev.map(n =>
      (n._id === notifId || n.id === notifId) ? { ...n, read: true } : n
    ));

    try {
      await api.notifications.markAsRead(notifId);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const toggleRead = async (id, e) => {
    // Backend supports only mark-as-read and mark-all-read; toggling to unread
    // should update UI only (or could be reverted). Keep UI toggle but persist "mark as read".
    e.stopPropagation();

    const target = notifications.find(n => n._id === id || n.id === id);
    const nextRead = !target?.read;

    setNotifications(prev => prev.map(n =>
      (n._id === id || n.id === id) ? { ...n, read: nextRead } : n
    ));

    // If user is toggling to unread, we cannot persist (no API route).
    // If toggling to read, persist to backend.
    if (nextRead) {
      try {
        await api.notifications.markAsRead(id);
      } catch (err) {
        console.error('Failed to toggle notification as read:', err);
      }
    }
  };

  const markAllAsRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    try {
      await api.notifications.markAllAsRead();
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const deleteNotification = async (id) => {
    const previous = notifications;
    setNotifications(prev => prev.filter(n => n._id !== id && n.id !== id));
    try {
      await api.notifications.delete(id);
    } catch (err) {
      console.error('Failed to delete notification:', err);
      setNotifications(previous);
    }
  };

  const clearAll = async () => {
    const previous = notifications;
    setNotifications([]);
    try {
      await api.notifications.clearAll();
    } catch (err) {
      console.error('Failed to clear notifications:', err);
      setNotifications(previous);
    }
  };

  // Auto-mark on visit removed.
  // Unread count is now only affected by explicit user actions (mark single / mark all). 
  const unreadCount = notifications.filter(n => !n.read).length;

  const getTimeAgo = (dateStr) => {
    const now = new Date();
    const date = new Date(dateStr);
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  const types = ['all', 'unread', 'success', 'warning', 'info', 'error'];

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <div className="notifications-header-left">
          <h1 className="notifications-title">Notifications</h1>
          <span className="notifications-subtitle">
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
              : 'All caught up!'}
          </span>
        </div>
        <div className="notifications-actions">
          {unreadCount > 0 && (
            <button className="glass-btn glass-btn-secondary" onClick={markAllAsRead}>
              <FaCheckDouble /> Mark all read
            </button>
          )}
          {notifications.length > 0 && (
            <button className="glass-btn glass-btn-secondary danger" onClick={clearAll}>
              <FaTrash /> Clear all
            </button>
          )}
        </div>
      </div>

      <div className="notifications-filter-bar">
        <FaFilter size={12} />
        {types.map(t => (
          <button
            key={t}
            className={`filter-chip ${filter === t ? 'active' : ''}`}
            onClick={() => setFilter(t)}
          >
            {t === 'all' ? 'All' : t === 'unread' ? 'Unread' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className="notifications-list">
        {filteredNotifs.length === 0 ? (
          <div className="empty-notifications">
            <FaBell className="empty-icon" />
            <h3>No notifications</h3>
            <p>
              {filter === 'all'
                ? "You don't have any notifications yet. Create some tasks to get started!"
                : 'No notifications match the current filter.'}
            </p>
          </div>
        ) : (
          filteredNotifs.map(notif => (
            <div
              key={notif._id || notif.id}
              className={`notification-item ${notif.read ? 'read' : 'unread'}`}
              onClick={() => !notif.read && markAsRead(notif)}
            >
              <div className="notif-type-icon">
                {typeIcons[notif.type] || typeIcons.info}
              </div>
              <div className="notif-content">
                <div className="notif-header">
                  <span className="notif-title">{notif.title}</span>
                  <span className="notif-time">{getTimeAgo(notif.createdAt)}</span>
                </div>
                <p className="notif-message">{notif.message}</p>
                <div className="notif-meta">
                  <span
                    className="notif-type-badge"
                    style={{ background: `${typeColors[notif.type] || typeColors.info}20`, color: typeColors[notif.type] || typeColors.info }}
                  >
                    {notif.type}
                  </span>
                  {!notif.read && <span className="unread-dot"></span>}
                </div>
              </div>
              <div className="notif-item-actions">
                <button
                  className="notif-read-toggle"
                  onClick={(e) => toggleRead(notif.id, e)}
                  title={notif.read ? 'Mark as unread' : 'Mark as read'}
                >
                  {notif.read ? <FaEnvelopeOpen size={12} /> : <FaEnvelope size={12} />}
                </button>
                <button
                  className="notif-delete-btn"
                  onClick={(e) => { e.stopPropagation(); deleteNotification(notif.id); }}
                  title="Delete"
                >
                  <FaTrash />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;
