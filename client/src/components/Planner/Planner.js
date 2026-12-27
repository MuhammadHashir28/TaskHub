import React, { useState, useMemo, useCallback } from 'react';
import { FaChevronLeft, FaChevronRight, FaCalendarDay, FaCalendarWeek, FaFlag, FaCheckCircle, FaPlus } from 'react-icons/fa';
import AddTodoModal from '../TodoList/AddTodoModal';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_TASK_COLOR } from '../../constants/theme';
import { makeLocalNotification } from '../../utils/notifications';
import './Planner.css';

// Local-date key (YYYY-MM-DD) for calendar cells, and UTC key for stored date-only dueDates
const localDateKey = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dueDateKey = (value) => new Date(value).toISOString().split('T')[0];

const Planner = () => {
  const { tasks, setNotifications, currentUser, isAdmin, statuses } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('month'); // 'month' or 'week'
  const [showAddModal, setShowAddModal] = useState(false);
  const [preselectedDate, setPreselectedDate] = useState('');

  const addNotification = (title, message, type = 'info') => {
    setNotifications(prev => [makeLocalNotification(title, message, type), ...prev]);
  };

  const handleDayClick = (date) => {
    setPreselectedDate(localDateKey(date));
    setShowAddModal(true);
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setPreselectedDate('');
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Normalize task data from MongoDB (_id -> id, object status -> status name)
  const normalizedTasks = useMemo(() => {
    return tasks.map(t => ({
      ...t,
      id: t._id || t.id,
      status: typeof t.status === 'object' && t.status !== null ? t.status.name : t.status,
      assignedTo: typeof t.assignedTo === 'object' && t.assignedTo !== null ? t.assignedTo.email : t.assignedTo,
      createdBy: typeof t.createdBy === 'object' && t.createdBy !== null ? t.createdBy.email : t.createdBy
    }));
  }, [tasks]);

  // Role-based scope: regular users see only their tasks
  const scopedTasks = useMemo(() => {
    if (isAdmin) return normalizedTasks;
    const me = currentUser?.email;
    return normalizedTasks.filter(t => t.assignedTo === me || t.createdBy === me);
  }, [normalizedTasks, isAdmin, currentUser]);

  const getTasksForDate = useCallback((date) => {
    const dateStr = localDateKey(date);
    return scopedTasks.filter(t => t.dueDate && dueDateKey(t.dueDate) === dateStr);
  }, [scopedTasks]);

  const navigate = (direction) => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') {
      newDate.setMonth(newDate.getMonth() + direction);
    } else {
      newDate.setDate(newDate.getDate() + (direction * 7));
    }
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setViewMode('month');
  };

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Week tasks — reactive to date and task changes
  const weekDays = useMemo(() => {
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const weekTasks = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      const dayTasks = getTasksForDate(date);
      if (dayTasks.length > 0) {
        weekTasks.push({ date, tasks: dayTasks });
      }
    }
    return weekTasks;
  }, [currentDate, getTasksForDate]);

  // Get all tasks grouped for month view
  const monthTasks = useMemo(() => {
    const tasksByDate = {};
    scopedTasks.forEach(t => {
      if (t.dueDate) {
        const dateKey = dueDateKey(t.dueDate);
        if (!tasksByDate[dateKey]) tasksByDate[dateKey] = [];
        tasksByDate[dateKey].push(t);
      }
    });
    return tasksByDate;
  }, [scopedTasks]);

  // Get upcoming tasks (next 7 days)
  const upcomingTasks = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    return scopedTasks
      .filter(t => {
        if (!t.dueDate || t.status === 'Completed' || t.status === 'Cancelled') return false;
        const d = new Date(t.dueDate);
        d.setHours(0, 0, 0, 0);
        return d >= start && d <= end;
      })
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  }, [scopedTasks]);

  return (
    <div className="planner-page">
      <div className="planner-header">
        <div className="planner-header-left">
          <h1 className="planner-title">Planner</h1>
          <span className="planner-subtitle">
            {isAdmin ? 'Team schedule · Plan your week ahead' : 'Plan your week ahead'}
          </span>
        </div>
        <div className="planner-controls">
          <div className="view-toggle">
            <button
              className={`view-btn ${viewMode === 'month' ? 'active' : ''}`}
              onClick={() => setViewMode('month')}
            >
              <FaCalendarDay /> Month
            </button>
            <button
              className={`view-btn ${viewMode === 'week' ? 'active' : ''}`}
              onClick={() => setViewMode('week')}
            >
              <FaCalendarWeek /> Week
            </button>
          </div>
          <button className="secondary-btn" onClick={goToToday}>
            Today
          </button>
          <button className="primary-btn planner-create-btn" onClick={() => { setPreselectedDate(''); setShowAddModal(true); }}>
            <FaPlus /> New Task
          </button>
        </div>
      </div>

      <div className="planner-main">
        <div className="planner-calendar">
          <div className="calendar-nav">
            <button className="nav-arrow" onClick={() => navigate(-1)}>
              <FaChevronLeft />
            </button>
            <h2 className="calendar-month">{monthName}</h2>
            <button className="nav-arrow" onClick={() => navigate(1)}>
              <FaChevronRight />
            </button>
          </div>

          {viewMode === 'month' ? (
            <div className="calendar-grid">
              {dayNames.map(day => (
                <div key={day} className="calendar-day-header">{day}</div>
              ))}
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="calendar-day empty"></div>
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const date = new Date(year, month, day);
                const dateKey = date.toISOString().split('T')[0];
                const dayTasks = monthTasks[dateKey] || [];
                const isToday = date.getTime() === today.getTime();
                const isPast = date < today;

                return (
                <div key={day} className={`calendar-day ${isToday ? 'today' : ''} ${isPast ? 'past' : ''}`} onClick={() => handleDayClick(date)}>
                    <span className="day-number">{day}</span>
                    <div className="day-tasks">
                      {dayTasks.slice(0, 3).map(t => (
                        <div key={t.id || t._id} className={`day-task ${t.status === 'Completed' ? 'completed' : ''}`}>
                          <span className="task-color-dot" style={{ backgroundColor: t.color || DEFAULT_TASK_COLOR }}></span>
                          <span>{t.title}</span>
                        </div>
                      ))}
                      {dayTasks.length > 3 && (
                        <span className="more-tasks">+{dayTasks.length - 3} more</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="week-view">
              {weekDays.length === 0 ? (
                <div className="week-empty-state">
                  <FaCalendarWeek className="week-empty-icon" />
                  <p>No tasks scheduled for this week</p>
                </div>
              ) : (
                weekDays.map(({ date, tasks: dayTasks }) => (
                  <div key={date.toISOString()} className="week-day">
                    <div className="week-day-header">
                      <span className="week-day-name">{date.toLocaleDateString('en-US', { weekday: 'long' })}</span>
                      <span className="week-day-date">{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                    </div>
                    <div className="week-day-tasks">
                      {dayTasks.map(t => (
                        <div key={t.id || t._id} className={`week-task ${t.status === 'Completed' ? 'completed' : ''}`}>
                          <div className="week-task-title">
                            <span className="task-color-dot" style={{ backgroundColor: t.color || DEFAULT_TASK_COLOR }}></span>
                            {t.status === 'Completed' ? <FaCheckCircle size={12} /> : <FaFlag size={12} />}
                            <span>{t.title}</span>
                          </div>
                          <span className={`priority-tag ${t.priority?.toLowerCase()}`}>{t.priority}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="planner-sidebar">
          <div className="sidebar-section">
            <h3 className="sidebar-title">Upcoming 7 Days</h3>
            <div className="upcoming-list">
              {upcomingTasks.length === 0 ? (
                <p className="no-tasks">No upcoming tasks</p>
              ) : (
                upcomingTasks.map(t => (
                  <div key={t.id || t._id} className="upcoming-item">
                    <div className="upcoming-item-left">
                      <span className="task-color-dot" style={{ backgroundColor: t.color || DEFAULT_TASK_COLOR }}></span>
                      <div>
                        <p className="upcoming-title">{t.title}</p>
                        <span className="upcoming-date">
                          {new Date(t.dueDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    </div>
                    <span className={`upcoming-priority ${t.priority?.toLowerCase()}`}>{t.priority}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="sidebar-section">
            <h3 className="sidebar-title">Quick Stats</h3>
            <div className="quick-stats">
              <div className="quick-stat">
                <span className="qs-value danger">{scopedTasks.filter(t => t.status !== 'Completed' && t.status !== 'Cancelled' && t.dueDate && new Date(t.dueDate) < today).length}</span>
                <span className="qs-label">Overdue</span>
              </div>
              <div className="quick-stat">
                <span className="qs-value accent">{scopedTasks.filter(t => t.status !== 'Completed' && t.status !== 'Cancelled').length}</span>
                <span className="qs-label">Active</span>
              </div>
              <div className="quick-stat">
                <span className="qs-value success">{scopedTasks.filter(t => t.status === 'Completed').length}</span>
                <span className="qs-label">Done</span>
              </div>
              <div className="quick-stat">
                <span className="qs-value">{scopedTasks.length}</span>
                <span className="qs-label">Total</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAddModal && (
        <AddTodoModal onClose={handleCloseModal} addNotification={addNotification} preselectedDate={preselectedDate} statuses={statuses} />
      )}
    </div>
  );
};

export default Planner;
