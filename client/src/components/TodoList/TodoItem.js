import React, { useState, useRef, useEffect } from 'react';
import {
  FaTrash, FaEdit, FaFlag, FaClock, FaCheck, FaTimes, FaEye,
  FaChevronDown, FaGripVertical, FaExchangeAlt, FaUser, FaEllipsisV
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import './TodoItem.css';

const TASK_COLORS = [
  { name: 'Default', value: '#6264A7' },
  { name: 'Red', value: '#C4314B' },
  { name: 'Orange', value: '#CA5010' },
  { name: 'Yellow', value: '#F2C811' },
  { name: 'Green', value: '#107C10' },
  { name: 'Teal', value: '#038387' },
  { name: 'Blue', value: '#0F6CBD' },
  { name: 'Purple', value: '#8764B8' },
  { name: 'Pink', value: '#E3008C' },
];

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

const priorityColors = { 'High': '#C4314B', 'Medium': '#CA5010', 'Low': '#107C10' };

const TodoItem = ({ task, statuses, onStatusChange }) => {
  const { tasks, setTasks, currentUser, isAdmin, users, setNotifications, deleteTask: deleteTaskApi, updateTask: updateTaskApi } = useAuth();
  const taskColor = task.color || '#6264A7';
  const [showEdit, setShowEdit] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showAssignDropdown, setShowAssignDropdown] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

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

  const dropdownRef = useRef(null);
  const assignRef = useRef(null);
  const actionsMenuRef = useRef(null);

  const canEdit = isAdmin || taskCreatedBy === currentUser?.email || taskAssignedTo === currentUser?.email;
  const canDelete = isAdmin || taskCreatedBy === currentUser?.email;

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowStatusDropdown(false);
      if (assignRef.current && !assignRef.current.contains(e.target)) setShowAssignDropdown(false);
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target)) setShowActionsMenu(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const toggleActionsMenu = (e) => {
    e.stopPropagation();
    setShowActionsMenu(prev => !prev);
    setShowStatusDropdown(false);
    setShowAssignDropdown(false);
  };

  const addNotification = (title, message, type = 'info') => {
    setNotifications(prev => [{
      id: Date.now().toString(), title, message, type, read: false,
      createdAt: new Date().toISOString()
    }, ...prev]);
  };

  const moveStatus = (newStatus) => {
    const statusObj = allStatuses.find(s => s.name === newStatus);
    const statusValue = statusObj?._id || newStatus;
    const updated = tasks.map(t =>
      (t._id === taskId || t.id === taskId) ? { ...t, status: statusValue, updatedAt: new Date().toISOString() } : t
    );
    setTasks(updated);
    setShowStatusDropdown(false);
    addNotification('Status Updated', `"${task.title}" moved to ${newStatus}`, newStatus === 'Completed' ? 'success' : 'info');
    if (onStatusChange) onStatusChange();

    // Persist status change to API
    if (taskId && taskId.toString().length === 24) {
      updateTaskApi(taskId, { status: statusValue }).catch(err => {
        console.error('Failed to persist status change:', err);
        addNotification('Error', `Failed to update status: ${err.message || 'Unknown error'}`, 'error');
      });
    }
  };

  const reassignTask = (newEmail) => {
    const assigneeUser = users.find(u => u.email === newEmail);
    const updated = tasks.map(t =>
      (t._id === taskId || t.id === taskId) ? { ...t, assignedTo: newEmail, updatedAt: new Date().toISOString() } : t
    );
    setTasks(updated);
    setShowAssignDropdown(false);
    const assigneeName = assigneeUser?.name || newEmail;
    addNotification('Task Reassigned', `"${task.title}" assigned to ${assigneeName}`, 'info');

    // Persist reassignment to API
    if (taskId && taskId.toString().length === 24 && assigneeUser?._id) {
      updateTaskApi(taskId, { assignedTo: assigneeUser._id }).catch(err => {
        console.error('Failed to persist reassignment:', err);
        addNotification('Error', `Failed to reassign task: ${err.message || 'Unknown error'}`, 'error');
      });
    }
  };

  const deleteTask = () => {
    setTasks(prev => prev.filter(t => t._id !== taskId && t.id !== taskId));
    addNotification('Task Deleted', `"${task.title}" has been removed.`, 'warning');

    // Persist deletion to API
    if (taskId && taskId.toString().length === 24) {
      deleteTaskApi(taskId).catch(err => {
        console.error('Failed to persist task deletion:', err);
        addNotification('Error', `Failed to delete task: ${err.message || 'Unknown error'}`, 'error');
      });
    }
  };

  const saveEdit = () => {
    if (!editTitle.trim()) return;

    const statusObj = allStatuses.find(s => s.name === editStatus);
    const statusValue = statusObj?._id || editStatus;
    const assigneeUser = users.find(u => u.email === editAssignedTo);
    const assignedToValue = isAdmin ? (assigneeUser?._id || assigneeUser?.id || editAssignedTo) : undefined;

    const updated = tasks.map(t =>
      (t._id === taskId || t.id === taskId) ? {
        ...t, title: editTitle, description: editDescription, priority: editPriority,
        dueDate: editDueDate ? new Date(editDueDate).toISOString() : null,
        color: editColor, status: statusValue,
        assignedTo: isAdmin ? editAssignedTo : t.assignedTo,
        updatedAt: new Date().toISOString()
      } : t
    );
    setTasks(updated);
    setShowEdit(false);
    addNotification('Task Updated', `"${editTitle}" has been updated.`, 'info');

    // Persist edit to API
    if (taskId && taskId.toString().length === 24) {
      const apiData = {
        title: editTitle,
        description: editDescription,
        priority: editPriority,
        dueDate: editDueDate ? new Date(editDueDate).toISOString() : null,
        color: editColor,
        status: statusValue,
      };
      if (assignedToValue) apiData.assignedTo = assignedToValue;
      updateTaskApi(taskId, apiData).catch(err => {
        console.error('Failed to persist task edit:', err);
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
    const fallback = { 'To Do': '#797775', 'In Progress': '#0F6CBD', 'In Review': '#8764B8', 'Completed': '#107C10', 'Cancelled': '#C4314B' };
    return fallback[statusName] || '#797775';
  };

  const allStatuses = statuses && statuses.length > 0 ? statuses : [
    { name: 'To Do', color: '#797775' }, { name: 'In Progress', color: '#0F6CBD' },
    { name: 'In Review', color: '#8764B8' }, { name: 'Completed', color: '#107C10' },
    { name: 'Cancelled', color: '#C4314B' },
  ];

  const dueLabel = getDueDateLabel();
  const statusColor = getStatusColor(taskStatus || 'To Do');
  const assignee = users.find(u => u.email === taskAssignedTo);
  const creator = users.find(u => u.email === taskCreatedBy);

  return (
    <div
      className={`todo-item ${task.status?.toLowerCase().replace(/\s+/g, '-') || 'to-do'} ${collapsed ? 'collapsed' : ''}`}
      draggable="true"
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="priority-border" style={{ background: priorityColors[task.priority] || priorityColors['Low'] }}></div>
      <div className="color-tint" style={{ background: `${taskColor}08` }}></div>
      <div className="drag-handle" title="Drag to move"><FaGripVertical size={12} /></div>

      <div className="todo-content" onClick={() => canEdit && setShowEdit(true)}>
        <div className="todo-title-row">
          <button className="collapse-btn" onClick={toggleCollapse} title={collapsed ? 'Expand' : 'Collapse'}>
            <FaChevronDown className={`collapse-icon ${collapsed ? 'collapsed' : ''}`} />
          </button>
          <span className="todo-title">{task.title}</span>
          {task.status === 'Completed' && <FaCheck className="completed-overlay-icon" />}
          <div className="todo-card-actions" ref={actionsMenuRef}>
            <button className="hamburger-btn" onClick={toggleActionsMenu} title="Actions">
              <FaEllipsisV size={12} />
            </button>
            {showActionsMenu && (
              <div className="actions-dropdown-menu">
                <div className="actions-dropdown-wrapper" ref={dropdownRef}>
                  <button className="actions-menu-item" onClick={(e) => { e.stopPropagation(); setShowStatusDropdown(!showStatusDropdown); }}>
                    <FaExchangeAlt size={12} />
                    <span>Change Status</span>
                  </button>
                  {showStatusDropdown && (
                    <div className="status-dropdown-menu">
                      <div className="dropdown-header">Move to</div>
                      {allStatuses.map(s => (
                        <button key={s.name} className={`status-option ${taskStatus === s.name ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); moveStatus(s.name); }}>
                          <span className="status-option-dot" style={{ background: s.color }}></span>
                          {s.name}
                          {taskStatus === s.name && <FaCheck size={10} className="status-option-check" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {isAdmin && (
                  <div className="actions-dropdown-wrapper" ref={assignRef}>
                    <button className="actions-menu-item" onClick={(e) => { e.stopPropagation(); setShowAssignDropdown(!showAssignDropdown); }}>
                      <FaUser size={12} />
                      <span>Reassign</span>
                    </button>
                    {showAssignDropdown && (
                      <div className="assign-dropdown-menu">
                        <div className="dropdown-header">Assign to</div>
                        {users.map(u => (
                          <button key={u._id || u.id} className={`assign-option ${taskAssignedTo === u.email ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); reassignTask(u.email); }}>
                            <div className="mini-avatar" style={{ background: taskAssignedTo === u.email ? 'var(--teams-primary)' : 'var(--teams-border-strong)', color: taskAssignedTo === u.email ? '#fff' : 'var(--teams-text-secondary)' }}>{getInitials(u.name)}</div>
                            <span>{u.name}</span>
                            {taskAssignedTo === u.email && <FaCheck size={10} className="status-option-check" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {canEdit && (
                  <button className="actions-menu-item" onClick={(e) => { e.stopPropagation(); setShowEdit(true); setShowActionsMenu(false); }}>
                    <FaEdit size={12} />
                    <span>Edit</span>
                  </button>
                )}
                {canDelete && (
                  <button className="actions-menu-item actions-menu-delete" onClick={(e) => { e.stopPropagation(); deleteTask(); setShowActionsMenu(false); }}>
                    <FaTrash size={12} />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        {!collapsed && task.description && <p className="todo-description">{task.description}</p>}
        {!collapsed && (
          <div className="todo-meta">
          <span className="status-pill" style={{ background: `${statusColor}1A`, color: statusColor }}>
            {DEFAULT_STATUS_ICONS[task.status] || <FaFlag size={10} />}
            <span>{task.status || 'To Do'}</span>
          </span>
          <span className="priority-pill" style={{ color: priorityColors[task.priority] || priorityColors['Low'] }}>
            <FaFlag size={10} /> {task.priority}
          </span>
          {dueLabel && (
            <span className={`due-date-chip ${dueLabel.className}`}>
              <FaClock size={10} /> {dueLabel.text}
            </span>
          )}
          {assignee && (
            <span className="assignee-chip" title={assignee.name}>
              <div className="mini-avatar" style={{ background: statusColor }}>{getInitials(assignee.name)}</div>
              <span className="assignee-name">{assignee.name.split(' ')[0]}</span>
            </span>
          )}
          {!isAdmin && creator && creator.email !== currentUser.email && (
            <span className="creator-tag">from {creator.name}</span>
          )}
        </div>
        )}
      </div>


      {showEdit && canEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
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
        </div>
      )}
    </div>
  );
};

export default TodoItem;