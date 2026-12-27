import React, { useState, useMemo, useCallback } from 'react';
import { FaPlus, FaSearch, FaCalendarDay, FaFlag, FaCheck, FaColumns, FaEye, FaClock, FaTimes, FaCogs, FaTasks, FaPlayCircle, FaHourglassHalf, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';
import TodoItem from './TodoItem';
import AddTodoModal from './AddTodoModal';
import StatusManager from '../StatusManager/StatusManager';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_STATUSES } from '../../constants/theme';
import { makeLocalNotification } from '../../utils/notifications';
import './TodoList.css';

const priorities = ['All', 'High', 'Medium', 'Low'];
const filters = ['All', 'Today', 'This Week', 'Overdue', 'Completed'];

const STATUS_ICONS = {
  'To Do': <FaFlag size={12} />,
  'In Progress': <FaClock size={12} />,
  'In Review': <FaEye size={12} />,
  'Completed': <FaCheck size={12} />,
  'Cancelled': <FaTimes size={12} />,
};

const TodoList = () => {
  const { tasks, setTasks, setNotifications, currentUser, isAdmin, users, statuses, updateTask } = useAuth();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showStatusManager, setShowStatusManager] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState('All');
  const [activeFilter, setActiveFilter] = useState('All');
  const [sortBy, setSortBy] = useState('dueDate');
  const [viewMode, setViewMode] = useState('board');
  const [filterAssignee, setFilterAssignee] = useState('all');
  const [dragOverColumn, setDragOverColumn] = useState(null);
  const [isTouch] = useState(() => typeof window !== 'undefined' &&
    window.matchMedia?.('(hover: none) and (pointer: coarse)').matches);

  const activeStatuses = statuses && statuses.length > 0 ? statuses : DEFAULT_STATUSES;

  const addNotification = useCallback((title, message, type = 'info') => {
    setNotifications(prev => [makeLocalNotification(title, message, type), ...prev]);
  }, [setNotifications]);

  // Normalize task data from MongoDB (_id -> id)
  const normalizedTasks = useMemo(() => {
    return tasks.map(t => ({
      ...t,
      id: t._id || t.id,
      status: typeof t.status === 'object' && t.status !== null ? t.status.name : t.status,
      assignedTo: typeof t.assignedTo === 'object' && t.assignedTo !== null ? t.assignedTo.email : t.assignedTo,
      createdBy: typeof t.createdBy === 'object' && t.createdBy !== null ? t.createdBy.email : t.createdBy
    }));
  }, [tasks]);

  // Role-based scope
  const scopedTasks = useMemo(() => {
    if (isAdmin) return normalizedTasks;
    const me = currentUser?.email;
    return normalizedTasks.filter(t => t.assignedTo === me || t.createdBy === me);
  }, [normalizedTasks, isAdmin, currentUser]);

  const filteredTasks = useMemo(() => {
    let result = [...scopedTasks];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(t => t.title?.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q));
    }
    if (filterPriority !== 'All') result = result.filter(t => (t.priority || '').toLowerCase() === filterPriority.toLowerCase());
    if (isAdmin && filterAssignee !== 'all') result = result.filter(t => t.assignedTo === filterAssignee);

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const weekEnd = new Date(today); weekEnd.setDate(weekEnd.getDate() + 7);

    switch (activeFilter) {
      case 'Today':
        result = result.filter(t => t.dueDate && new Date(t.dueDate).setHours(0,0,0,0) === today.getTime());
        break;
      case 'This Week':
        result = result.filter(t => {
          if (!t.dueDate) return false;
          const d = new Date(t.dueDate).setHours(0,0,0,0);
          return d >= today.getTime() && d <= weekEnd.getTime();
        });
        break;
      case 'Overdue':
        result = result.filter(t => t.status !== 'Completed' && t.status !== 'Cancelled' && t.dueDate && new Date(t.dueDate).setHours(0,0,0,0) < today.getTime());
        break;
      case 'Completed':
        result = result.filter(t => t.status === 'Completed');
        break;
      default: break;
    }

    result.sort((a, b) => {
      if (sortBy === 'dueDate') { if (!a.dueDate) return 1; if (!b.dueDate) return -1; return new Date(a.dueDate) - new Date(b.dueDate); }
      if (sortBy === 'priority') { const p = { high: 0, medium: 1, low: 2 }; return (p[(a.priority || '').toLowerCase()] ?? 3) - (p[(b.priority || '').toLowerCase()] ?? 3); }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return result;
  }, [scopedTasks, searchQuery, filterPriority, activeFilter, sortBy, isAdmin, filterAssignee]);

  const stats = useMemo(() => {
    const total = scopedTasks.length;
    const completed = scopedTasks.filter(t => t.status === 'Completed').length;
    const inProgress = scopedTasks.filter(t => t.status === 'In Progress').length;
    const overdue = scopedTasks.filter(t => {
      if (t.status === 'Completed' || t.status === 'Cancelled' || !t.dueDate) return false;
      return new Date(t.dueDate).setHours(0,0,0,0) < new Date().setHours(0,0,0,0);
    }).length;
    return { total, completed, inProgress, overdue, pending: total - completed };
  }, [scopedTasks]);

  const tasksByStatus = useMemo(() => {
    const groups = {};
    activeStatuses.forEach(s => { groups[s.name] = []; });
    filteredTasks.forEach(t => {
      const s = t.status || activeStatuses[0]?.name || 'To Do';
      if (groups[s]) groups[s].push(t);
    });
    return groups;
  }, [filteredTasks, activeStatuses]);

  // ===== DRAG AND DROP HANDLERS =====
  const handleDragOver = useCallback((e, statusName) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(statusName);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOverColumn(null);
  }, []);

  const handleDrop = useCallback((e, newStatus) => {
    e.preventDefault();
    setDragOverColumn(null);
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;

    const task = tasks.find(t => t._id === taskId || t.id === taskId);
    if (!task) return;

    // Check if already in this status (compare normalized names)
    const currentStatusName = typeof task.status === 'object' && task.status !== null ? task.status.name : task.status;
    if (currentStatusName === newStatus) return;

    const mongoId = task._id || task.id;
    const statusObj = statuses.find(s => s.name === newStatus) || activeStatuses.find(s => s.name === newStatus);
    const statusValue = statusObj?._id || statusObj?.name || newStatus;
    const previousTasks = tasks;

    // Optimistic local update
    setTasks(prev => prev.map(t =>
      (t._id === mongoId || t.id === mongoId) ? { ...t, status: statusObj || statusValue, updatedAt: new Date().toISOString() } : t
    ));
    addNotification('Status Updated', `"${task.title}" moved to ${newStatus}`, newStatus === 'Completed' ? 'success' : 'info');

    // Persist to API, rolling back on failure
    if (mongoId && mongoId.toString().length === 24) {
      updateTask(mongoId, { status: statusValue }).catch(err => {
        console.error('Failed to persist status change:', err);
        setTasks(previousTasks);
        addNotification('Error', `Failed to update status: ${err.message || 'Unknown error'}`, 'error');
      });
    }
  }, [tasks, setTasks, addNotification, statuses, activeStatuses, updateTask]);

  return (
    <div className="todo-page">
      <div className="todo-header">
        <div className="todo-header-left">
          <h1 className="todo-title">Tasks</h1>
          <span className="todo-subtitle">
            {isAdmin ? 'All team tasks' : 'Your tasks'} · {stats.pending} active · {stats.completed} done
          </span>
        </div>
        <div className="todo-header-actions">
          <div className="todo-view-toggle">
            <button className={`todo-view-btn ${viewMode === 'board' ? 'active' : ''}`} onClick={() => setViewMode('board')}>
              <FaColumns /> Board
            </button>
            <button className={`todo-view-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')}>
              <FaCalendarDay /> List
            </button>
          </div>
          {isAdmin && (
            <button className="toolbar-icon-btn" onClick={() => setShowStatusManager(true)} title="Manage statuses">
              <FaCogs /> Statuses
            </button>
          )}
          <button className="create-btn" onClick={() => setShowAddModal(true)}>
            <FaPlus /> New Task
          </button>
        </div>
      </div>

      <div className="todo-stats-bar">
        <div className="stat-item stat-total">
          <span className="stat-icon"><FaTasks /></span>
          <span className="stat-info">
            <span className="stat-number">{stats.total}</span>
            <span className="stat-label">Total</span>
          </span>
        </div>
        <div className="stat-item stat-active">
          <span className="stat-icon"><FaPlayCircle /></span>
          <span className="stat-info">
            <span className="stat-number">{stats.pending}</span>
            <span className="stat-label">Active</span>
          </span>
        </div>
        <div className="stat-item stat-progress">
          <span className="stat-icon"><FaHourglassHalf /></span>
          <span className="stat-info">
            <span className="stat-number">{stats.inProgress}</span>
            <span className="stat-label">In Progress</span>
          </span>
        </div>
        <div className="stat-item stat-completed">
          <span className="stat-icon"><FaCheckCircle /></span>
          <span className="stat-info">
            <span className="stat-number">{stats.completed}</span>
            <span className="stat-label">Completed</span>
          </span>
        </div>
        <div className="stat-item stat-overdue">
          <span className="stat-icon"><FaExclamationTriangle /></span>
          <span className="stat-info">
            <span className="stat-number">{stats.overdue}</span>
            <span className="stat-label">Overdue</span>
          </span>
        </div>
      </div>

      <div className="todo-toolbar">
        <div className="todo-search">
          <FaSearch className="todo-search-icon" />
          <input type="text" placeholder="Search tasks..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="todo-search-input" />
        </div>
        <div className="todo-toolbar-right">
          <div className="filter-chips">
            {filters.map(f => (
              <button key={f} className={`filter-chip ${activeFilter === f ? 'active' : ''}`} onClick={() => setActiveFilter(f)}>{f}</button>
            ))}
          </div>
          {isAdmin && (
            <select className="toolbar-select" value={filterAssignee} onChange={(e) => setFilterAssignee(e.target.value)}>
              <option value="all">Assignees</option>
              {users.map(u => (<option key={u._id || u.id} value={u.email}>{u.name}</option>))}
            </select>
          )}
          <select className="toolbar-select" value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
            {priorities.map(p => (<option key={p} value={p}>{p === 'All' ? 'Priority' : p}</option>))}
          </select>
          <select className="toolbar-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="dueDate">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
            <option value="created">Sort: Created</option>
          </select>
        </div>
      </div>

      <div className="todo-list-container">
        {filteredTasks.length === 0 ? (
          <div className="empty-state">
            <FaCalendarDay className="empty-state-icon" />
            <h3>No tasks found</h3>
            <p>{isAdmin ? 'Create a task and assign it to a team member.' : 'Create a new task to get started.'}</p>
            <button className="create-btn" onClick={() => setShowAddModal(true)}><FaPlus /> Create Task</button>
          </div>
        ) : viewMode === 'board' ? (
          <div className={`todo-board todo-board-${activeStatuses.length}`}>
            {activeStatuses.map(status => {
              const Icon = STATUS_ICONS[status.name] || <FaFlag size={12} />;
              const colTasks = tasksByStatus[status.name] || [];
              return (
                <div
                  key={status.name}
                  className={`status-column ${dragOverColumn === status.name ? 'drag-over' : ''}`}
                  style={{ backgroundColor: `${status.color}0D`, borderColor: `${status.color}26` }}
                  onDragOver={(e) => handleDragOver(e, status.name)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, status.name)}
                >
                  <div className="status-column-top">
                    <div className="status-column-header" style={{ backgroundColor: status.color }}>
                      <span className="status-column-icon">{Icon}</span>
                      <span className="status-column-name">{status.name}</span>
                      <span className="status-column-count">• {colTasks.length}</span>
                    </div>
                    <button
                      className="status-column-add"
                      onClick={() => setShowAddModal(true)}
                      title={`Add a task to ${status.name}`}
                    >
                      <FaPlus size={12} />
                    </button>
                  </div>
                  <div className="status-column-tasks">
                    {colTasks.map(task => (
                      <TodoItem key={task.id || task._id} task={task} statuses={activeStatuses} board />
                    ))}
                    {colTasks.length === 0 && (
                      <div className="status-column-empty">{isTouch ? 'No tasks' : 'Drop tasks here'}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="todo-items">
            {filteredTasks.map(task => (
              <TodoItem key={task.id || task._id} task={task} statuses={activeStatuses} />
            ))}
          </div>
        )}
      </div>

      {showAddModal && (
        <AddTodoModal onClose={() => setShowAddModal(false)} addNotification={addNotification} statuses={activeStatuses} />
      )}

      {showStatusManager && (
        <StatusManager onClose={() => setShowStatusManager(false)} />
      )}
    </div>
  );
};

export default TodoList;
