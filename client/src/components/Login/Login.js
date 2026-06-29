import React, { useState } from 'react';
import { FaTasks, FaSignInAlt, FaUserPlus, FaExclamationCircle, FaSpinner } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import './Login.css';

const Login = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!email.trim() || !password) {
        setError('Please enter your email and password.');
        return;
      }
      if (mode === 'signup' && !name.trim()) {
        setError('Please enter your name.');
        return;
      }
      if (password.length < 4) {
        setError('Password must be at least 4 characters.');
        return;
      }

      const result = mode === 'signin'
        ? await login(email, password)
        : await register(name, email, password);

      if (!result.ok) setError(result.error);
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setName('');
    setEmail('');
    setPassword('');
  };

  const fillDemoAdmin = () => {
    setMode('signin');
    setEmail('admin@taskhub.com');
    setPassword('admin123');
    setError('');
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo"><FaTasks /></div>
          <h1 className="login-title">TaskHub</h1>
          <p className="login-tagline">
            {mode === 'signin' ? 'Sign in to manage your tasks' : 'Create your account to get started'}
          </p>
        </div>

        <div className="login-tabs">
          <button
            type="button"
            className={`login-tab ${mode === 'signin' ? 'active' : ''}`}
            onClick={() => switchMode('signin')}
          >
            <FaSignInAlt /> Sign in
          </button>
          <button
            type="button"
            className={`login-tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => switchMode('signup')}
          >
            <FaUserPlus /> Create account
          </button>
        </div>

        {error && (
          <div className="login-error">
            <FaExclamationCircle /> {error}
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="login-field">
              <label className="login-label">Full name</label>
              <input
                type="text"
                className="login-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                autoComplete="name"
              />
            </div>
          )}

          <div className="login-field">
            <label className="login-label">Email</label>
            <input
              type="email"
              className="login-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              autoFocus={mode === 'signin'}
            />
          </div>

          <div className="login-field">
            <label className="login-label">Password</label>
            <input
              type="password"
              className="login-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            />
          </div>

          <button type="submit" className="login-submit-btn" disabled={loading}>
            {loading ? (
              <>
                <FaSpinner className="login-spinner" />
                {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
              </>
            ) : (
              mode === 'signin' ? 'Sign in' : 'Create account'
            )}
          </button>
        </form>

        {mode === 'signin' && (
          <div className="login-demo-hint">
            <p className="demo-hint-title">Demo admin account</p>
            <div className="demo-credentials">
              <code>admin@taskhub.com</code>
              <code>admin123</code>
            </div>
            <button type="button" className="demo-fill-btn" onClick={fillDemoAdmin}>
              Fill admin credentials
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
