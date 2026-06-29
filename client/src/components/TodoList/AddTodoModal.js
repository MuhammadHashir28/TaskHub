import React, { useState } from 'react';
import { FaTimes } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import './AddTodoModal.css';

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

const AddTodoModal = ({ onClose, addNotification, preselectedDate, statuses }) => {
  const { setTasks, currentUser, isAdmin, users, statuses: allStatuses, createTask } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState(preselectedDate || '');
  const [taskColor, setTaskColor] = useState('#6264A7');
  const [submitting, setSubmitting] = useState(false);
  // Resolve the status object to get its _id for the API
  const initialStatus = (statuses && statuses[0]?.name) || 'To Do';
  const [status, setStatus] = useState(initialStatus);
  // Admin can assign to anyone; regular users create tasks for themselves
  const [assignedTo, setAssignedTo] = useState(currentUser.email);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;

    setSubmitting(true);

    try {
      // Find the assigned user's _id for the API call
      const assigneeUser = users.find(u => u.email === assignedTo);
      const statusObj = (allStatuses || statuses || []).find(s => s.name === status);

      const taskData = {
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        color: taskColor,
        status: statusObj?._id || status,
        assignedTo: assigneeUser?._id || assigneeUser?.id || assignedTo,
      };

      const result = await createTask(taskData);

      if (result.ok) {
        const assigneeName = assigneeUser?.name || 'someone';
        const message = isAdmin && assignedTo !== currentUser.email
          ? `"${title}" assigned to ${assigneeName}.`
          : `"${title}" has been added to your tasks.`;
        addNotification('Task Created', message, 'success');
        onClose();
      } else {
        const errorMessage = result.error || 'Failed to create task';
        addNotification('Error', errorMessage, 'error');
        console.error('Failed to create task:', errorMessage);
      }
    } catch (err) {
      // Fallback to local-only creation if API fails
      const errorMessage = err.message || 'Unknown error';
      console.error('Failed to create task:', errorMessage);
      addNotification('Error', `Failed to create task: ${errorMessage}. Saved locally.`, 'error');
      const newTask = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        color: taskColor,
        status,
        assignedTo,
        createdBy: currentUser.email,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      setTasks(prev => [newTask, ...prev]);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content add-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">New task</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Task title *</label>
            <input type="text" className="modal-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter task title..." autoFocus />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="modal-input modal-textarea" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add details..." rows={3} />
          </div>

          {isAdmin && (
            <div className="form-group">
              <label className="form-label">Assign to</label>
              <select className="modal-select" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
                {users.map(u => (
                  <option key={u.id} value={u.email}>
                    {u.name} ({u.email}){u.email === currentUser.email ? ' — me' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="modal-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                {(statuses && statuses.length > 0 ? statuses : [{ name: 'To Do' }, { name: 'In Progress' }, { name: 'In Review' }]).map(s => (
                  <option key={s.name} value={s.name}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="modal-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Due date</label>
              <input type="date" className="modal-input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Task color</label>
              <div className="color-picker">
                {TASK_COLORS.map((c) => (
                  <div key={c.value} className={`color-swatch ${taskColor === c.value ? 'selected' : ''}`} style={{ backgroundColor: c.value }} onClick={() => setTaskColor(c.value)} title={c.name} />
                ))}
              </div>
            </div>
          </div>

              <div className="modal-actions">
                <button type="submit" className="primary-btn" disabled={submitting}>{submitting ? 'Creating...' : 'Create task'}</button>
                <button type="button" className="secondary-btn" onClick={onClose} disabled={submitting}>Cancel</button>
              </div>
        </form>
      </div>
    </div>
  );
};

export default AddTodoModal;
