import React, { useState, useEffect, useRef } from 'react';
import { FaTasks, FaCheckCircle, FaExclamationTriangle, FaInfoCircle, FaTimes } from 'react-icons/fa';
import Navbar from './components/Navbar/Navbar';
import TodoList from './components/TodoList/TodoList';
import Planner from './components/Planner/Planner';
import Notifications from './components/Notifications/Notifications';
import UserManager from './components/UserManager/UserManager';
import Login from './components/Login/Login';
import { AuthProvider, useAuth } from './context/AuthContext';
import './App.css';

const LoadingScreen = () => (
  <div className="loading-screen">
    <div className="loading-spinner">
      <FaTasks className="loading-icon" />
      <div className="loading-bar-container">
        <div className="loading-bar"></div>
      </div>
      <p>Loading TaskHub...</p>
    </div>
  </div>
);

const TOAST_ICONS = {
  success: <FaCheckCircle />,
  warning: <FaExclamationTriangle />,
  error: <FaExclamationTriangle />,
  info: <FaInfoCircle />,
};

// Small toast stack: shows new notifications as they happen (created, moved, deleted...)
const ToastHost = () => {
  const { notifications } = useAuth();
  const [toasts, setToasts] = useState([]);
  const knownIds = useRef(null);

  useEffect(() => {
    const ids = notifications.map(n => n._id || n.id);
    // First load: remember what already exists, don't toast old notifications
    if (knownIds.current === null) {
      knownIds.current = new Set(ids);
      return;
    }
    const fresh = notifications.filter(n => !knownIds.current.has(n._id || n.id));
    if (!fresh.length) return;
    fresh.forEach(n => knownIds.current.add(n._id || n.id));

    const added = fresh.slice(0, 3).map(n => ({
      key: n._id || n.id,
      title: n.title,
      message: n.message,
      type: n.type || 'info',
    }));
    setToasts(prev => [...added, ...prev].slice(0, 4));
    added.forEach(t => {
      window.setTimeout(() => {
        setToasts(prev => prev.filter(x => x.key !== t.key));
      }, 4500);
    });
  }, [notifications]);

  const dismiss = (key) => setToasts(prev => prev.filter(t => t.key !== key));

  if (!toasts.length) return null;

  return (
    <div className="toast-host" aria-live="polite">
      {toasts.map(t => (
        <div key={t.key} className={`toast toast-${t.type}`} role="status">
          <span className="toast-icon">{TOAST_ICONS[t.type] || TOAST_ICONS.info}</span>
          <div className="toast-body">
            <p className="toast-title">{t.title}</p>
            <p className="toast-message">{t.message}</p>
          </div>
          <button
            type="button"
            className="toast-close"
            onClick={() => dismiss(t.key)}
            aria-label="Dismiss notification"
          >
            <FaTimes />
          </button>
        </div>
      ))}
    </div>
  );
};

const Shell = () => {
  const { currentUser, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('todo');
  const contentRef = useRef(null);

  // Always start a newly selected page at the top
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  if (loading) {
    return <LoadingScreen />;
  }

  if (!currentUser) {
    return <Login />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'todo':
        return <TodoList />;
      case 'planner':
        return <Planner />;
      case 'notifications':
        return <Notifications />;
      case 'users':
        return <UserManager />;
      default:
        return null;
    }
  };

  return (
    <div className="app-container">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="main-content">
        <div className="content-area" ref={contentRef}>
          {renderContent()}
        </div>
      </main>
      <ToastHost />
    </div>
  );
};

const App = () => (
  <AuthProvider>
    <Shell />
  </AuthProvider>
);

export default App;
