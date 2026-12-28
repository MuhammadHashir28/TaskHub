import React, { useState, useEffect, useRef } from 'react';
import {
  FaInfinity, FaSignInAlt, FaUserPlus, FaExclamationCircle, FaSpinner,
  FaEye, FaEyeSlash, FaShieldAlt, FaEnvelope, FaLock, FaUser, FaCheck, FaFolderOpen, FaClock
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import './Login.css';

const RECAPTCHA_SITE_KEY = process.env.REACT_APP_RECAPTCHA_SITE_KEY || '';

const Login = () => {
  const { login, register } = useAuth();
  const captchaContainer = useRef(null);
  const captchaWidgetId = useRef(null);
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!RECAPTCHA_SITE_KEY) return;
    const renderWidget = () => {
      if (captchaContainer.current && window.grecaptcha && captchaWidgetId.current === null) {
        captchaWidgetId.current = window.grecaptcha.render(captchaContainer.current, {
          sitekey: RECAPTCHA_SITE_KEY,
          theme: 'dark'
        });
      }
    };
    if (window.grecaptcha) {
      renderWidget();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = renderWidget;
    document.head.appendChild(script);
  }, []);

  const getCaptchaToken = () => (
    RECAPTCHA_SITE_KEY && window.grecaptcha && captchaWidgetId.current !== null
      ? window.grecaptcha.getResponse(captchaWidgetId.current)
      : undefined
  );

  const resetCaptcha = () => {
    if (RECAPTCHA_SITE_KEY && window.grecaptcha && captchaWidgetId.current !== null) {
      window.grecaptcha.reset(captchaWidgetId.current);
    }
  };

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

      const captchaToken = getCaptchaToken();
      if (RECAPTCHA_SITE_KEY && !captchaToken) {
        setError('Please complete the "I am not a robot" check.');
        return;
      }

      const result = mode === 'signin'
        ? await login(email, password, captchaToken)
        : await register(name, email, password, captchaToken);

      if (!result.ok) {
        setError(result.error);
        resetCaptcha();
      }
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
    setShowPassword(false);
    setCapsLock(false);
  };

  // Arrow-key navigation between the two tabs (ARIA tabs pattern)
  const handleTabKeyDown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = mode === 'signin' ? 'signup' : 'signin';
    switchMode(next);
    document.getElementById(`login-tab-${next}`)?.focus();
  };

  const fillDemoAdmin = () => {
    setMode('signin');
    setEmail('admin@taskhub.com');
    setPassword('admin123');
    setError('');
  };

  return (
    <div className="login-page">
      <div className="login-orb login-orb-1" aria-hidden="true" />
      <div className="login-orb login-orb-2" aria-hidden="true" />
      <div className="login-orb login-orb-3" aria-hidden="true" />

      <div className="login-shell">
        <aside className="login-hero">
          <div className="login-hero-brand">
            <span className="login-hero-logo"><FaInfinity /></span>
            <span className="login-hero-name">Task<b>Hub</b></span>
          </div>

          <p className="login-hero-title">
            Manage every task,
            <br />
            from <em>idea</em> to done.
          </p>

          <p className="login-hero-text">
            One clean workspace for your team's tasks, planner and notifications.
          </p>

          <div className="login-illustration" aria-hidden="true">
            <span className="illus-orbit" />
            <span className="illus-platform" />

            <div className="illus-card illus-task">
              {[0, 1, 2].map((i) => (
                <div className="illus-task-row" key={i}>
                  <span className="illus-check"><FaCheck /></span>
                  <span className={`illus-bar illus-bar-${i + 1}`} />
                </div>
              ))}
            </div>

            <div className="illus-card illus-calendar">
              <div className="illus-cal-head">
                <span className="illus-cal-dot" />
                <span className="illus-cal-dot" />
              </div>
              <div className="illus-cal-grid">
                {Array.from({ length: 9 }).map((_, i) => (
                  <span key={i} className={`illus-cell ${i === 4 ? 'accent' : ''}`} />
                ))}
              </div>
              <span className="illus-clock"><FaClock /></span>
            </div>

            <div className="illus-card illus-folder">
              <FaFolderOpen />
            </div>
          </div>
        </aside>

        <div className="login-card">
          <div className="login-card-head">
            <span className="login-card-logo"><FaInfinity /></span>
            <div className="login-card-heading">
              <h1 className="login-title">
                {mode === 'signin' ? 'Welcome back' : 'Create account'}
              </h1>
              <p className="login-tagline">
                {mode === 'signin' ? 'Sign in to manage your tasks' : 'Join TaskHub in a minute'}
              </p>
            </div>
          </div>

          <div className="login-tabs" role="tablist" aria-label="Authentication mode" onKeyDown={handleTabKeyDown}>
            <button
              id="login-tab-signin"
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              aria-controls="login-panel"
              tabIndex={mode === 'signin' ? 0 : -1}
              className={`login-tab ${mode === 'signin' ? 'active' : ''}`}
              onClick={() => switchMode('signin')}
            >
              <FaSignInAlt /> Sign in
            </button>
            <button
              id="login-tab-signup"
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              aria-controls="login-panel"
              tabIndex={mode === 'signup' ? 0 : -1}
              className={`login-tab ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => switchMode('signup')}
            >
              <FaUserPlus /> Create account
            </button>
          </div>

          <div id="login-panel" role="tabpanel" aria-labelledby={`login-tab-${mode}`}>
            {error && (
              <div className="login-error" role="alert">
                <FaExclamationCircle /> {error}
              </div>
            )}

            <form className="login-form" onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <div className="login-field">
                <label className="login-label" htmlFor="login-name"><FaUser /> Full name</label>
                <div className="login-input-wrap">
                  <FaUser className="login-input-icon" />
                  <input
                    id="login-name"
                    name="name"
                    type="text"
                    className="login-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    autoComplete="name"
                    autoCapitalize="words"
                  />
                </div>
              </div>
            )}

            <div className="login-field">
              <label className="login-label" htmlFor="login-email"><FaEnvelope /> Email address</label>
              <div className="login-input-wrap">
                <FaEnvelope className="login-input-icon" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  className="login-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  autoFocus={mode === 'signin'}
                  autoCapitalize="none"
                  spellCheck={false}
                  inputMode="email"
                />
              </div>
            </div>

            <div className="login-field">
              <label className="login-label" htmlFor="login-password"><FaLock /> Password</label>
              <div className="login-input-wrap">
                <FaLock className="login-input-icon" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="login-input login-input-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={(e) => setCapsLock(e.getModifierState && e.getModifierState('CapsLock'))}
                  onBlur={() => setCapsLock(false)}
                  placeholder="Enter your password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {capsLock && (
                <span className="login-hint" role="status">
                  <FaExclamationCircle /> Caps Lock is on
                </span>
              )}
            </div>

            {RECAPTCHA_SITE_KEY && (
              <div className="login-captcha">
                <div ref={captchaContainer} />
              </div>
            )}

            <button type="submit" className="login-submit-btn" disabled={loading} aria-busy={loading}>
              {loading ? (
                <>
                  <FaSpinner className="login-spinner" />
                  {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
                </>
              ) : (
                <>
                  {mode === 'signin' ? <FaSignInAlt /> : <FaUserPlus />}
                  {mode === 'signin' ? 'Sign in' : 'Create account'}
                </>
              )}
            </button>
            </form>
          </div>

          {mode === 'signin' && (
            <>
              <div className="login-divider"><span>or continue with</span></div>

              <button type="button" className="login-demo-btn" onClick={fillDemoAdmin}>
                <FaShieldAlt /> Demo Admin Account
              </button>

              <div className="login-demo-chips">
                <span><FaUser /> admin@taskhub.com</span>
                <span><FaLock /> admin123</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
