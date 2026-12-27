import React, { useState, useMemo } from 'react';
import { FaTrash, FaExclamationCircle, FaCheckCircle } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import './UserManager.css';

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const UserManager = () => {
  const { users, tasks, currentUser, updateUserRole, deleteUser } = useAuth();
  const [feedback, setFeedback] = useState(null);

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleRoleChange = async (userId, newRole) => {
    const result = await updateUserRole(userId, newRole);
    showFeedback(result.ok ? 'success' : 'error', result.ok ? 'User role updated.' : result.error);
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Delete ${user.name}? Their assigned tasks will be reassigned to you.`)) return;
    const result = await deleteUser(user._id || user.id);
    showFeedback(result.ok ? 'success' : 'error', result.ok ? `${user.name} has been deleted.` : result.error);
  };

  // Normalize task data — MongoDB populated fields are objects, not strings
  const normalizedTasks = useMemo(() => {
    return tasks.map(t => ({
      ...t,
      assignedTo: typeof t.assignedTo === 'object' && t.assignedTo !== null ? t.assignedTo.email : t.assignedTo,
    }));
  }, [tasks]);

  // Pre-compute task counts per user email for O(n) instead of O(n²)
  const taskCountByEmail = useMemo(() => {
    const counts = {};
    normalizedTasks.forEach(t => {
      if (t.assignedTo) {
        counts[t.assignedTo] = (counts[t.assignedTo] || 0) + 1;
      }
    });
    return counts;
  }, [normalizedTasks]);

  const stats = {
    total: users.length,
    admins: users.filter(u => u.role === 'admin').length,
    members: users.filter(u => u.role === 'user').length,
  };

  return (
    <div className="um-page">
      <div className="um-header">
        <div>
          <h1 className="um-title">User management</h1>
          <span className="um-subtitle">Manage roles and accounts for your team</span>
        </div>
      </div>

      <div className="um-stats">
        <div className="um-stat">
          <span className="um-stat-value">{stats.total}</span>
          <span className="um-stat-label">Total users</span>
        </div>
        <div className="um-stat">
          <span className="um-stat-value">{stats.admins}</span>
          <span className="um-stat-label">Administrators</span>
        </div>
        <div className="um-stat">
          <span className="um-stat-value">{stats.members}</span>
          <span className="um-stat-label">Members</span>
        </div>
      </div>

      {feedback && (
        <div className={`um-feedback ${feedback.type}`}>
          {feedback.type === 'success' ? <FaCheckCircle /> : <FaExclamationCircle />}
          {feedback.message}
        </div>
      )}

      <div className="um-table-card">
        <div className="um-table-header">
          <div className="um-col um-col-user">User</div>
          <div className="um-col um-col-email">Email</div>
          <div className="um-col um-col-tasks">Tasks</div>
          <div className="um-col um-col-role">Role</div>
          <div className="um-col um-col-actions">Actions</div>
        </div>

        {users.map(user => {
          const assignedCount = taskCountByEmail[user.email] || 0;
          const isSelf = user.email === currentUser.email;
          return (
            <div key={user._id || user.id} className="um-table-row">
              <div className="um-col um-col-user">
                <div className="um-avatar">{getInitials(user.name)}</div>
                <div className="um-user-text">
                  <span className="um-user-name">{user.name}</span>
                  {isSelf && <span className="um-self-tag">You</span>}
                  {user.isSeed && <span className="um-seed-tag">Primary</span>}
                </div>
              </div>
              <div className="um-col um-col-email">
                <span className="um-mobile-label">Email:</span>
                <span className="um-email-val">{user.email}</span>
              </div>
              <div className="um-col um-col-tasks">
                <span className="um-mobile-label">Tasks:</span>
                <span className="um-task-count">{assignedCount}</span>
              </div>
              <div className="um-col um-col-role">
                <span className="um-mobile-label">Role:</span>
                <select
                  className="um-role-select"
                  value={user.role}
                  onChange={(e) => handleRoleChange(user._id || user.id, e.target.value)}
                  disabled={user.isSeed}
                  title={user.isSeed ? 'Primary admin role is locked' : 'Change role'}
                >
                  <option value="user">Member</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="um-col um-col-actions">
                <button
                  className="um-delete-btn"
                  onClick={() => handleDelete(user)}
                  disabled={user.isSeed || isSelf}
                  title={user.isSeed ? 'Primary admin cannot be deleted' : isSelf ? 'You cannot delete yourself' : 'Delete user'}
                >
                  <FaTrash /> Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default UserManager;
