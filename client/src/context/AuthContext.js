import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { makeLocalNotification } from '../utils/notifications';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    const results = await Promise.allSettled([
      fetchUsers(),
      fetchTasks(),
      fetchStatuses(),
      fetchNotifications()
    ]);
    if (results.some(r => r.status === 'rejected')) {
      const msg = 'Some data could not be loaded. Please refresh the page.';
      setError(msg);
      setNotifications(prev => [makeLocalNotification('Load Warning', msg, 'warning'), ...prev]);
      throw new Error(msg);
    }
  };

  // Initialize: check for existing session and load data
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          await fetchCurrentUser();
          // Load everything in parallel so tasks appear as fast as possible
          await fetchData();
        } catch (err) {
          console.error('Failed to initialize auth:', err);
          // Only clear the token when the session itself is invalid, not on a transient network error
          if (/token|authorization/i.test(err.message || '')) {
            localStorage.removeItem('token');
            setCurrentUser(null);
          }
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch current user
  const fetchCurrentUser = async () => {
    try {
      const response = await api.users.getMe();
      setCurrentUser(response);
    } catch (err) {
      throw err;
    }
  };

  // Fetch all users
  const fetchUsers = async () => {
    try {
      const data = await api.users.getAll();
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  };

  // Fetch all tasks
  const fetchTasks = async () => {
    try {
      const data = await api.tasks.getAll();
      setTasks(data);
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    }
  };

  // Fetch all statuses
  const fetchStatuses = async () => {
    try {
      const data = await api.statuses.getAll();
      setStatuses(data);
    } catch (err) {
      console.error('Failed to fetch statuses:', err);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const data = await api.notifications.getAll();
      setNotifications(data.notifications || []);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  // Login
  const login = async (email, password, captchaToken) => {
    try {
      setError(null);
      const response = await api.auth.login(email, password, captchaToken);
      
      localStorage.setItem('token', response.token);
      setCurrentUser(response.user);
      
      // Fetch all data after login
      await fetchData();
      return { ok: true };
    } catch (err) {
      setError(err.message);
      return { ok: false, error: err.message };
    }
  };

  // Register
  const register = async (name, email, password, captchaToken) => {
    try {
      setError(null);
      const response = await api.auth.register(name, email, password, 'user', captchaToken);
      
      localStorage.setItem('token', response.token);
      setCurrentUser(response.user);
      
      // Fetch all data after registration
      await Promise.all([
        fetchUsers(),
        fetchStatuses(),
        fetchNotifications()
      ]);
      
      return { ok: true };
    } catch (err) {
      setError(err.message);
      return { ok: false, error: err.message };
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem('token');
    setCurrentUser(null);
    setUsers([]);
    setTasks([]);
    setNotifications([]);
    setStatuses([]);
  };

  // Update user role
  const updateUserRole = async (userId, newRole) => {
    try {
      const updatedUser = await api.users.update(userId, { role: newRole });
      setUsers(prev => prev.map(u => (u._id || u.id) === userId || (u._id || u.id) === updatedUser.id ? { ...u, role: newRole } : u));

      // Update current user if it's the same user
      if ((currentUser?._id || currentUser?.id) === userId) {
        setCurrentUser(prev => ({ ...prev, role: newRole }));
      }

      return { ok: true };
    } catch (err) {
      setError(err.message);
      return { ok: false, error: err.message };
    }
  };

  // Delete user
  const deleteUser = async (userId) => {
    try {
      await api.users.delete(userId);
      setUsers(prev => prev.filter(u => (u._id || u.id) !== userId));

      // Reassign tasks to current user (local state)
      if (currentUser) {
        setTasks(prev => prev.map(t => {
          const taskAssignedId = t.assignedTo?._id || t.assignedTo;
          if (taskAssignedId === userId || (taskAssignedId && taskAssignedId.toString && taskAssignedId.toString() === userId)) {
            return { ...t, assignedTo: { _id: currentUser._id || currentUser.id, name: currentUser.name, email: currentUser.email } };
          }
          return t;
        }));
      }

      return { ok: true };
    } catch (err) {
      setError(err.message);
      return { ok: false, error: err.message };
    }
  };

  // Create task
  const createTask = async (taskData) => {
    try {
      const newTask = await api.tasks.create(taskData);
      setTasks(prev => [...prev, newTask]);
      return { ok: true, task: newTask };
    } catch (err) {
      setError(err.message);
      return { ok: false, error: err.message };
    }
  };

  // Update task
  const updateTask = async (taskId, taskData) => {
    try {
      setError(null);
      const updatedTask = await api.tasks.update(taskId, taskData);
      setTasks(prev => prev.map(t => (t._id || t.id) === taskId ? updatedTask : t));
      return { ok: true, task: updatedTask };
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Delete task
  const deleteTask = async (taskId) => {
    try {
      setError(null);
      await api.tasks.delete(taskId);
      setTasks(prev => prev.filter(t => (t._id || t.id) !== taskId));
      return { ok: true };
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // ===== Notifications (persisted to DB) =====
  // Mark a single notification as read
  // eslint-disable-next-line no-unused-vars
  const markNotificationAsRead = async (notifId) => {
    // Optimistic local update (works for both _id and id)
    setNotifications(prev => prev.map(n =>
      (n._id === notifId || n.id === notifId) ? { ...n, read: true } : n
    ));
    try {
      await api.notifications.markAsRead(notifId);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  // Mark all notifications as read
  // eslint-disable-next-line no-unused-vars
  const markAllNotificationsAsRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    try {
      await api.notifications.markAllAsRead();
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  // Delete a single notification
  // eslint-disable-next-line no-unused-vars
  const deleteNotification = async (notifId) => {
    setNotifications(prev => prev.filter(n => (n._id || n.id) !== notifId));
    try {
      await api.notifications.delete(notifId);
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  const value = {
    currentUser,
    isAdmin: currentUser?.role === 'admin',
    users,
    tasks,
    setTasks,
    notifications,
    setNotifications,
    statuses,
    setStatuses,
    loading,
    error,
    login,
    register,
    logout,
    updateUserRole,
    deleteUser,
    createTask,
    updateTask,
    deleteTask,
    fetchTasks,
    fetchNotifications,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

export default AuthContext;