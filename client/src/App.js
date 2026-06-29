import React, { useState } from 'react';
import { FaTasks } from 'react-icons/fa';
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

const Shell = () => {
  const { currentUser, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('todo');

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
        <div className="content-area">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

const App = () => (
  <AuthProvider>
    <Shell />
  </AuthProvider>
);

export default App;
