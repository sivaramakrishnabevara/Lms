import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import '../styles/login.css';

export default function LoginPage() {
  const { completeLogin } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  const [availableRoles, setAvailableRoles] = useState([]);

  async function performLogin(explicitRole = '') {
    setAlert(null);
    setAvailableRoles([]);

    const u = username.trim();
    const p = password.trim();
    if (!u || !p) {
      setAlert({ type: 'danger', message: 'Please enter your Admission ID / Mobile Number and password.' });
      return;
    }

    setLoading(true);
    try {
      const payload = { username: u, password: p };
      if (explicitRole) payload.role = explicitRole;

      const data = await apiRequest('api/auth/login.php', {
        method: 'POST',
        body: payload,
        skipAuthRedirect: true,
      });

      if (data.choose_role && Array.isArray(data.available_roles)) {
        setAvailableRoles(data.available_roles);
        return;
      }

      setAlert({ type: 'success', message: `Welcome, ${data.user?.name || 'User'}! Loading portal...` });
      await completeLogin(data);
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Unable to connect to the authentication server.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="top-accent-bar" />

        <div className="brand-header">
          <div className="brand-logo">🎓</div>
          <h1>LMS Portal</h1>
          <p className="subtitle">Sign in with your Admission ID or registered Mobile Number</p>
        </div>

        {alert && <div className={`alert alert-${alert.type}`}>{alert.message}</div>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            performLogin('');
          }}
          autoComplete="off"
        >
          <div className="form-group">
            <label htmlFor="username">Admission ID / Mobile Number</label>
            <div className="input-wrapper">
              <span className="input-icon">🪪</span>
              <input
                type="text"
                id="username"
                name="username"
                placeholder="Enter Admission ID or Mobile No."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-wrapper">
              <span className="input-icon">🔒</span>
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="toggle-password-btn"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? <div className="spinner" /> : <span>Sign In &rarr;</span>}
          </button>
        </form>

        {availableRoles.length > 0 && (
          <div className="role-chooser">
            <h3>Choose which account to open:</h3>
            <div className="role-choice-list">
              {availableRoles.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  className="role-choice-btn"
                  onClick={() => performLogin(item.role)}
                >
                  <span>
                    {item.icon} {item.label}
                  </span>
                  <span>&rarr;</span>
                </button>
              ))}
            </div>
          </div>
        )}

       
      </div>
    </div>
  );
}
