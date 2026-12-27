import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  FaTrash, FaEdit, FaFlag, FaClock, FaCheck, FaTimes, FaEye,
  FaGripVertical, FaExchangeAlt, FaUser, FaEllipsisV, FaArrowLeft
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { makeLocalNotification } from '../../utils/notifications';
import {
  DEFAULT_STATUSES, STATUS_FALLBACK_COLORS, FALLBACK_STATUS_COLOR,
  PRIORITY_COLORS, FALLBACK_PRIORITY_COLOR, formatPriority, TASK_COLORS, DEFAULT_TASK_COLOR
} from '../../constants/theme';
import './TodoItem.css';

const DEFAULT_STATUS_ICONS = {
  'To Do': <FaFlag size={10} />,
  'In Progress': <FaClock size={10} />,
  'In Review': <FaEye size={10} />,
  'Completed': <FaCheck size={10} />,
  'Cancelled': <FaTimes size={10} />,
};

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const TodoItem = ({ task, statuses, onStatusChange, board = false }) => {
  const { tasks, setTasks, currentUser, isAdmin, users, setNotifications, deleteTask: deleteTaskApi, updateTask: updateTaskApi } = useAuth();
  const taskColor = task.color || DEFAULT_TASK_COLOR;
  const [showEdit, setShowEdit] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showAssignDropdown, setShowAssignDropdown] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [menuPos, setMenuPos] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const [isTouch] = useState(() => typeof window !== 'undefined' &&
    window.matchMedia?.('(hover: none) and (pointer: coarse)').matches);

  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description);
  const [editPriority, setEditPriority] = useState(task.priority);
  const [editDueDate, setEditDueDate] = useState(task.dueDate ? task.dueDate.split('T')[0] : '');
  const [editColor, setEditColor] = useState(taskColor);
  // Normalize task fields from MongoDB
  const taskId = task._id || task.id;
  const taskStatus = typeof task.status === 'object' && task.status !== null ? task.status.name : task.status;
  const taskAssignedTo = typeof task.assignedTo === 'object' && task.assignedTo !== null ? task.assignedTo.email : task.assignedTo;
  const taskCreatedBy = typeof task.createdBy === 'object' && task.createdBy !== null ? task.createdBy.email : task.createdBy;

  const [editStatus, setEditStatus] = useState(taskStatus || 'To Do');
  const [editAssignedTo, setEditAssignedTo] = useState(taskAssignedTo || currentUser?.email || '');

  const hamburgerRef = useRef(null);
  const menuRef = useRef(null);

  const canEdit = isAdmin || taskCreatedBy === currentUser?.email || taskAssignedTo === currentUser?.email;
  const canDelete = isAdmin || taskCreatedBy === currentUser?.email;

  const closeActionsMenu = () => {
    setShowActionsMenu(false);
    setShowStatusDropdown(false);
    setShowAssignDropdown(false);
  };

  // Keep the portaled menu fully inside the viewport even after switching to a taller submenu
  useLayoutEffect(() => {
    if (!showActionsMenu || !menuRef.current) return;
    const el = menuRef.current;
    el.style.transform = '';
    const r = el.getBoundingClientRect();
    const pad = 10;
    let dx = 0;
    let dy = 0;
    if (r.right > window.innerWidth - pad) dx = window.innerWidth - pad - r.right;
    if (r.left + dx < pad) dx = pad - r.left;
    if (r.bottom > window.innerHeight - pad) dy = window.innerHeight - pad - r.bottom;
    if (r.top + dy < pad) dy = pad - r.top;
    el.style.transform = (dx || dy) ? `translate(${dx}px, ${dy}px)` : '';
  }, [showActionsMenu, showStatusDropdown, showAssignDropdown, menuPos]);

  // Close the portaled menu on outside click, Escape, scroll or resize
  useEffect(() => {
    const handlePointer = (e) => {
      if (!showActionsMenu) return;
      if ((menuRef.current && menuRef.current.contains(e.target)) ||
          (hamburgerRef.current && hamburgerRef.current.contains(e.target))) return;
      closeActionsMenu();
    };
    const handleKey = (e) => { if (e.key === 'Escape') closeActionsMenu(); };
    const handleScroll = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      closeActionsMenu();
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', closeActionsMenu);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', closeActionsMenu);
    };
  }, [showActionsMenu]);

  // Always open the edit form with the latest task values
  useEffect(() => {
    if (!showEdit) return;
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditPriority(task.priority);
    setEditDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
    setEditColor(taskColor);
    setEditStatus(taskStatus || 'To Do');
    setEditAssignedTo(taskAssignedTo || currentUser?.email || '');
  }, [showEdit]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleActionsMenu = (e) => {
    e.stopPropagation();
    if (showActionsMenu) {
      closeActionsMenu();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const width = 188;
    const estimatedHeight = 210;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    setMenuPos({
      left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)),
      ...(openUp
        ? { top: 'auto', bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6, bottom: 'auto' }),
      width,
      openUp,
    });
    setShowActionsMenu(true);
    setShowStatusDropdown(false);
    setShowAssignDropdown(false);
  };

  const addNotification = (title, message, type = 'info') => {
    setNotifications(prev => [makeLocalNotification(title, message, type), ...prev]);
  };

  const moveStatus = (newStatus) => {
    const statusObj = allStatuses.find(s => s.name === newStatus);
    const statusValue = statusObj?._id || newStatus;
    const previousTasks = tasks;
    const updated = tasks.map(t =>
      (t._id === taskId || t.id === taskId) ? { ...t, status: statusObj || statusValue, updatedAt: new Date().toISOString() } : t
    );
    setTasks(updated);
    closeActionsMenu();
    addNotification('Status Updated', `"${task.title}" moved to ${newStatus}`, newStatus === 'Completed' ? 'success' : 'info');
    if (onStatusChange) onStatusChange();

    // Persist status change to API, rolling back on failure
    if (taskId && taskId.toString().length === 24) {
      updateTaskApi(taskId, { status: statusValue }).catch(err => {
        console.error('Failed to persist status change:', err);
        setTasks(previousTasks);
        addNotification('Error', `Failed to update status: ${err.message || 'Unknown error'}`, 'error');
      });
    }
  };

  const reassignTask = (newEmail) => {
    const assigneeUser = users.find(u => u.email === newEmail);
    if (!assigneeUser?._id) return;
    const previousTasks = tasks;
    const updated = tasks.map(t =>
      (t._id === taskId || t.id === taskId) ? { ...t, assignedTo: assigneeUser, updatedAt: new Date().toISOString() } : t
    );
    setTasks(updated);
    closeActionsMenu();
    addNotification('Task Reassigned', `"${task.title}" assigned to ${assigneeUser.name}`, 'info');

    // Persist reassignment to API, rolling back on failure
    if (taskId && taskId.toString().length === 24) {
      updateTaskApi(taskId, { assignedTo: assigneeUser._id }).catch(err => {
        console.error('Failed to persist reassignment:', err);
        setTasks(previousTasks);
        addNotification('Error', `Failed to reassign task: ${err.message || 'Unknown error'}`, 'error');
      });
    }
  };

  const deleteTask = () => {
    const previousTasks = tasks;
    setTasks(prev => prev.filter(t => t._id !== taskId && t.id !== taskId));
    addNotification('Task Deleted', `"${task.title}" has been removed.`, 'warning');

    // Persist deletion to API, restoring on failure
    if (taskId && taskId.toString().length === 24) {
      deleteTaskApi(taskId).catch(err => {
        console.error('Failed to persist task deletion:', err);
        setTasks(previousTasks);
        addNotification('Error', `Failed to delete task: ${err.message || 'Unknown error'}`, 'error');
      });
    }
  };

  const saveEdit = () => {
    if (!editTitle.trim()) return;

    const statusObj = allStatuses.find(s => s.name === editStatus);
    const statusValue = statusObj?._id || editStatus;
    const assigneeUser = users.find(u => u.email === editAssignedTo);
    const assignedToValue = isAdmin ? (assigneeUser?._id || assigneeUser?.id) : undefined;
    const previousTasks = tasks;

    const updated = tasks.map(t =>
      (t._id === taskId || t.id === taskId) ? {
        ...t, title: editTitle.trim(), description: editDescription, priority: editPriority,
        dueDate: editDueDate ? new Date(editDueDate).toISOString() : null,
        color: editColor, status: statusObj || statusValue,
        assignedTo: isAdmin ? (assigneeUser || t.assignedTo) : t.assignedTo,
        updatedAt: new Date().toISOString()
      } : t
    );
    setTasks(updated);
    setShowEdit(false);
    addNotification('Task Updated', `"${editTitle.trim()}" has been updated.`, 'info');

    // Persist edit to API, rolling back on failure
    if (taskId && taskId.toString().length === 24) {
      const apiData = {
        title: editTitle.trim(),
        description: editDescription,
        priority: editPriority,
        dueDate: editDueDate ? new Date(editDueDate).toISOString() : null,
        color: editColor,
        status: statusValue,
      };
      if (assignedToValue) apiData.assignedTo = assignedToValue;
      updateTaskApi(taskId, apiData).catch(err => {
        console.error('Failed to persist task edit:', err);
        setTasks(previousTasks);
        addNotification('Error', `Failed to save changes: ${err.message || 'Unknown error'}`, 'error');
      });
    }
  };

  const getDueDateLabel = () => {
    if (!task.dueDate) return null;
    const due = new Date(task.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    if (task.status === 'Completed' || task.status === 'Cancelled') return { text: due.toLocaleDateString(), className: 'archived' };
    if (diff < 0) return { text: 'Overdue', className: 'overdue' };
    if (diff === 0) return { text: 'Today', className: 'today' };
    if (diff <= 3) return { text: `${diff}d left`, className: 'soon' };
    return { text: due.toLocaleDateString(), className: 'normal' };
  };

  const toggleCollapse = (e) => {
    e.stopPropagation();
    setCollapsed(prev => !prev);
  };

  const handleDragStart = (e) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => e.target.classList.add('dragging'), 0);
  };

  const handleDragEnd = (e) => {
    e.target.classList.remove('dragging');
  };

  const getStatusColor = (statusName) => {
    const s = (statuses || []).find(st => st.name === statusName);
    if (s) return s.color;
    const fallback = STATUS_FALLBACK_COLORS;
    return fallback[statusName] || FALLBACK_STATUS_COLOR;
  };

  const allStatuses = statuses && statuses.length > 0 ? statuses : DEFAULT_STATUSES;

  const dueLabel = getDueDateLabel();
  const statusColor = getStatusColor(taskStatus || 'To Do');
  const priorityColor = PRIORITY_COLORS[(task.priority || '').toLowerCase()] || FALLBACK_PRIORITY_COLOR;
  const assignee = users.find(u => u.email === taskAssignedTo);
  const creator = users.find(u => u.email === taskCreatedBy);

  return (
    <div
      className={`todo-item ${board ? 'board-view' : ''} ${taskStatus?.toLowerCase().replace(/\s+/g, '-') || 'to-do'} ${collapsed ? 'collapsed' : ''}`}
      draggable={!isTouch}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <span className="todo-accent" style={{ background: statusColor }} aria-hidden="true" />
      <div className="drag-handle" title="Drag to move"><FaGripVertical size={12} /></div>

      <div className="todo-content" onClick={() => canEdit && setShowEdit(true)}>
        <div className="todo-title-row">
          <button
            className="todo-status-btn"
            style={{ background: `${statusColor}18`, color: statusColor }}
            onClick={toggleCollapse}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {DEFAULT_STATUS_ICONS[taskStatus] || <FaFlag size={11} />}
          </button>
          <span className="todo-card-title" title={task.title}>{task.title}</span>
          <div className="todo-card-right">
            <div className="todo-card-actions">
              <button
                className="hamburger-btn"
                ref={hamburgerRef}
                onClick={toggleActionsMenu}
                title="Actions"
                aria-label="Task actions"
                aria-expanded={showActionsMenu}
              >
                <FaEllipsisV size={12} />
              </button>
            </div>
          </div>
        </div>
        {!collapsed && task.description && <p className="todo-description">{task.description}</p>}
        {!collapsed && (
          <div className="todo-meta">
          {!board && (
            <span className="status-pill" style={{ background: `${statusColor}18`, color: statusColor }}>
              {DEFAULT_STATUS_ICONS[taskStatus] || <FaFlag size={10} />}
              <span>{taskStatus || 'To Do'}</span>
            </span>
          )}
          <span className="priority-pill" style={{ color: priorityColor, background: `${priorityColor}14` }}>
            <span className="priority-dot" style={{ background: priorityColor }} /> {formatPriority(task.priority)}
          </span>
          {dueLabel && (
            <span className={`due-date-chip ${dueLabel.className}`}>
              <FaClock size={10} /> {dueLabel.text}
            </span>
          )}
          {!isAdmin && creator && creator.email !== currentUser.email && (
            <span className="creator-tag">from {creator.name}</span>
          )}
          {assignee && (
            <span className="todo-avatar meta-avatar" style={{ background: statusColor }} title={`Assigned to ${assignee.name}`}>
              {getInitials(assignee.name)}
            </span>
          )}
        </div>
        )}
      </div>


      {showActionsMenu && menuPos && createPortal(
        <div
          className="actions-dropdown-menu actions-menu-portal"
          ref={menuRef}
          style={{ top: menuPos.top ?? 'auto', bottom: menuPos.bottom ?? 'auto', left: menuPos.left, width: menuPos.width }}
          onClick={e => e.stopPropagation()}
        >
          {showStatusDropdown ? (
            <>
              <button className="actions-menu-back" onClick={() => setShowStatusDropdown(false)}>
                <FaArrowLeft size={11} /> Back
              </button>
              <div className="dropdown-header">Move to</div>
              {allStatuses.map(s => (
                <button key={s.name} className={`actions-menu-item status-option ${taskStatus === s.name ? 'active' : ''}`} onClick={() => moveStatus(s.name)}>
                  <span className="status-option-dot" style={{ background: s.color }} />
                  <span>{s.name}</span>
                  {taskStatus === s.name && <FaCheck size={10} className="status-option-check" />}
                </button>
              ))}
            </>
          ) : showAssignDropdown ? (
            <>
              <button className="actions-menu-back" onClick={() => setShowAssignDropdown(false)}>
                <FaArrowLeft size={11} /> Back
              </button>
              <div className="dropdown-header">Assign to</div>
              {users.map(u => (
                <button key={u._id || u.id} className={`actions-menu-item assign-option ${taskAssignedTo === u.email ? 'active' : ''}`} onClick={() => reassignTask(u.email)}>
                  <div className="mini-avatar" style={{ background: taskAssignedTo === u.email ? 'var(--teams-primary)' : 'var(--teams-border-strong)', color: taskAssignedTo === u.email ? '#fff' : 'var(--teams-text-secondary)' }}>{getInitials(u.name)}</div>
                  <span>{u.name}</span>
                  {taskAssignedTo === u.email && <FaCheck size={10} className="status-option-check" />}
                </button>
              ))}
            </>
          ) : (
            <>
              <button className="actions-menu-item" onClick={() => { setShowStatusDropdown(true); setShowAssignDropdown(false); }}>
                <FaExchangeAlt size={12} />
                <span>Change Status</span>
              </button>
              {isAdmin && (
                <button className="actions-menu-item" onClick={() => { setShowAssignDropdown(true); setShowStatusDropdown(false); }}>
                  <FaUser size={12} />
                  <span>Reassign</span>
                </button>
              )}
              {canEdit && (
                <button className="actions-menu-item" onClick={() => { setShowEdit(true); closeActionsMenu(); }}>
                  <FaEdit size={12} />
                  <span>Edit</span>
                </button>
              )}
              {canDelete && (
                <button className="actions-menu-item actions-menu-delete" onClick={() => { deleteTask(); closeActionsMenu(); }}>
                  <FaTrash size={12} />
                  <span>Delete</span>
                </button>
              )}
            </>
          )}
        </div>,
        document.body
      )}

      {showEdit && canEdit && createPortal(
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowEdit(false); }}>
          <div className="modal-content edit-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit task</h2>
              <button className="modal-close-btn" onClick={() => setShowEdit(false)}><FaTimes /></button>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input type="text" className="modal-input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Task title" />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="modal-input modal-textarea" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} placeholder="Add description..." rows={3} />
            </div>
            {isAdmin && (
              <div className="form-group">
                <label className="form-label">Assign to</label>
                <select className="modal-select" value={editAssignedTo} onChange={(e) => setEditAssignedTo(e.target.value)}>
                  {users.map(u => (<option key={u._id || u.id} value={u.email}>{u.name} ({u.email}){u.email === currentUser?.email ? ' — me' : ''}</option>))}
                </select>
              </div>
            )}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="modal-select" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                  {allStatuses.map(s => (<option key={s.name} value={s.name}>{s.name}</option>))}
                </select>
              </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="modal-select" value={editPriority} onChange={(e) => setEditPriority(e.target.value)}>
                    <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                  </select>
                </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Due date</label>
                <input type="date" className="modal-input" value={editDueDate} onChange={(e) => setEditDueDate(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Task color</label>
                <div className="color-picker">
                  {TASK_COLORS.map((c) => (
                    <div key={c.value} className={`color-swatch ${editColor === c.value ? 'selected' : ''}`} style={{ backgroundColor: c.value }} onClick={() => setEditColor(c.value)} title={c.name} />
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="primary-btn" onClick={saveEdit}>Save changes</button>
              <button className="secondary-btn" onClick={() => setShowEdit(false)}>Cancel</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default TodoItem;