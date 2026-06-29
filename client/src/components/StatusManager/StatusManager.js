import React, { useState } from 'react';
import { FaTimes, FaPlus, FaTrash, FaGripVertical, FaEdit, FaCheck, FaBan } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import './StatusManager.css';

const DEFAULT_STATUSES = [
  { name: 'To Do', color: '#797775', isDefault: true },
  { name: 'In Progress', color: '#0F6CBD', isDefault: true },
  { name: 'In Review', color: '#8764B8', isDefault: true },
  { name: 'Completed', color: '#107C10', isDefault: true },
  { name: 'Cancelled', color: '#C4314B', isDefault: true },
];

const PRESET_COLORS = [
  '#797775', '#0F6CBD', '#8764B8', '#107C10', '#C4314B',
  '#CA5010', '#F2C811', '#038387', '#6264A7', '#E3008C',
  '#005A9E', '#498205', '#B4009E', '#D83B01', '#00CC6A',
];

const StatusManager = ({ onClose }) => {
  const { statuses, setStatuses, tasks } = useAuth();
  const currentStatuses = statuses && statuses.length > 0 ? statuses : DEFAULT_STATUSES;
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');
  const [newStatusName, setNewStatusName] = useState('');
  const [newStatusColor, setNewStatusColor] = useState('#0F6CBD');
  const [showAddForm, setShowAddForm] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const showFeedback = (type, msg) => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 3000);
  };

  const getStatusTaskCount = (statusName) => {
    return tasks.filter(t => t.status === statusName).length;
  };

  const startEdit = (status) => {
    setEditingId(status.id || status.name);
    setEditName(status.name);
    setEditColor(status.color);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditColor('');
  };

  const saveEdit = (originalId) => {
    if (!editName.trim()) return;
    if (currentStatuses.some(s => s.name === editName.trim() && (s.id || s.name) !== originalId)) {
      showFeedback('error', 'A status with this name already exists.');
      return;
    }
    setStatuses(prev => prev.map(s => {
      const id = s.id || s.name;
      if (id === originalId) return { ...s, name: editName.trim(), color: editColor };
      return s;
    }));
    cancelEdit();
    showFeedback('success', 'Status updated.');
  };

  const deleteStatus = (status) => {
    if (status.isDefault) {
      showFeedback('error', 'Default statuses cannot be deleted. You can rename them instead.');
      return;
    }
    const taskCount = getStatusTaskCount(status.name);
    if (taskCount > 0) {
      showFeedback('error', `Cannot delete "${status.name}" — ${taskCount} tasks use it. Move them first.`);
      return;
    }
    setStatuses(prev => prev.filter(s => (s.id || s.name) !== (status.id || status.name)));
    showFeedback('success', `"${status.name}" deleted.`);
  };

  const addStatus = () => {
    if (!newStatusName.trim()) return;
    if (currentStatuses.some(s => s.name.toLowerCase() === newStatusName.trim().toLowerCase())) {
      showFeedback('error', 'A status with this name already exists.');
      return;
    }
    const newStatus = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      name: newStatusName.trim(),
      color: newStatusColor,
      isDefault: false,
    };
    setStatuses(prev => [...prev, newStatus]);
    setNewStatusName('');
    setNewStatusColor('#0F6CBD');
    setShowAddForm(false);
    showFeedback('success', `"${newStatus.name}" added.`);
  };

  const moveStatus = (statusId, direction) => {
    setStatuses(prev => {
      const arr = [...prev];
      const idx = arr.findIndex(s => (s.id || s.name) === statusId);
      if (idx === -1) return prev;
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= arr.length) return prev;
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr;
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content status-manager-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Manage Statuses</h2>
          <button className="modal-close-btn" onClick={onClose}><FaTimes /></button>
        </div>

        {feedback && (
          <div className={`sm-feedback ${feedback.type}`}>
            {feedback.msg}
          </div>
        )}

        <p className="sm-description">
          Customize the workflow columns for your board. Default statuses cannot be deleted but can be renamed.
        </p>

        <div className="sm-list">
          {currentStatuses.map((status, idx) => {
            const isEditing = editingId === (status.id || status.name);
            const taskCount = getStatusTaskCount(status.name);

            return (
              <div key={status.id || status.name} className="sm-item">
                {isEditing ? (
                  <div className="sm-edit-row">
                    <input
                      type="text"
                      className="sm-edit-input"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Status name"
                      autoFocus
                    />
                    <div className="sm-color-swatches">
                      {PRESET_COLORS.map(c => (
                        <div
                          key={c}
                          className={`sm-swatch ${editColor === c ? 'selected' : ''}`}
                          style={{ background: c }}
                          onClick={() => setEditColor(c)}
                        />
                      ))}
                    </div>
                    <div className="sm-edit-actions">
                      <button className="sm-btn sm-save-btn" onClick={() => saveEdit(status.id || status.name)}>
                        <FaCheck size={11} />
                      </button>
                      <button className="sm-btn sm-cancel-btn" onClick={cancelEdit}>
                        <FaTimes size={11} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="sm-view-row">
                    <div className="sm-drag-zone">
                      <FaGripVertical className="sm-drag-icon" />
                      {idx > 0 && <button className="sm-arrow-btn" onClick={() => moveStatus(status.id || status.name, -1)} title="Move up">▲</button>}
                      {idx < currentStatuses.length - 1 && <button className="sm-arrow-btn" onClick={() => moveStatus(status.id || status.name, 1)} title="Move down">▼</button>}
                    </div>
                    <span className="sm-color-dot" style={{ background: status.color }}></span>
                    <span className="sm-name">{status.name}</span>
                    <span className="sm-task-count">{taskCount} task{taskCount !== 1 ? 's' : ''}</span>
                    {status.isDefault && <span className="sm-default-tag"><FaBan size={8} /> Default</span>}
                    <div className="sm-actions">
                      <button className="sm-btn" onClick={() => startEdit(status)} title="Edit"><FaEdit size={11} /></button>
                      {!status.isDefault && (
                        <button className="sm-btn sm-delete-btn" onClick={() => deleteStatus(status)} title="Delete"><FaTrash size={11} /></button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="sm-add-section">
          {showAddForm ? (
            <div className="sm-add-form">
              <input
                type="text"
                className="sm-edit-input"
                value={newStatusName}
                onChange={(e) => setNewStatusName(e.target.value)}
                placeholder="New status name"
                autoFocus
              />
              <div className="sm-color-swatches">
                {PRESET_COLORS.map(c => (
                  <div
                    key={c}
                    className={`sm-swatch ${newStatusColor === c ? 'selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => setNewStatusColor(c)}
                  />
                ))}
              </div>
              <div className="sm-add-actions">
                <button className="primary-btn sm-add-btn" onClick={addStatus}>
                  <FaPlus size={11} /> Add
                </button>
                <button className="secondary-btn" onClick={() => setShowAddForm(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <button className="sm-add-trigger" onClick={() => setShowAddForm(true)}>
              <FaPlus size={12} /> Add New Status
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatusManager;
