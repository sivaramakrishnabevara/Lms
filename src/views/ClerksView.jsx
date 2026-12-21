import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

export default function ClerksView() {
  const { getActiveSchoolId, getActiveSchoolName } = useAuth();
  const schoolId = getActiveSchoolId();

  const [clerks, setClerks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);

  const [name, setName] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const loadClerks = useCallback(async () => {
    if (!schoolId || schoolId <= 0) return;
    setLoading(true);
    try {
      const data = await apiRequest(`clerk_manage.php?school_id=${schoolId}`);
      setClerks(Array.isArray(data.clerks) ? data.clerks : []);
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not load clerks.' });
    } finally {
      setLoading(false);
    }
  }, [schoolId]);

  useEffect(() => {
    loadClerks();
  }, [loadClerks]);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setAlert(null);
    try {
      const data = await apiRequest('clerk_manage.php', {
        method: 'POST',
        body: {
          school_id: schoolId,
          name: name.trim(),
          mobile_no: mobileNo.trim(),
          username: username.trim(),
          password: password.trim() || 'Lms@123',
        },
      });
      setAlert({ type: 'success', message: data.message });
      setName('');
      setMobileNo('');
      setUsername('');
      setPassword('');
      await loadClerks();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not create clerk.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleResetPassword(clerk) {
    const newPass = window.prompt(`Enter new password for clerk "${clerk.name}" (leave blank to cancel):`);
    if (!newPass || !newPass.trim()) return;
    try {
      const data = await apiRequest('clerk_manage.php', {
        method: 'PUT',
        body: { clerk_id: clerk.id, new_password: newPass.trim() },
      });
      setAlert({ type: 'success', message: data.message });
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not reset password.' });
    }
  }

  async function handleOffboard(clerk) {
    if (!window.confirm(`Offboard clerk "${clerk.name}"? Their login will be blocked.`)) return;
    try {
      const data = await apiRequest(`clerk_manage.php?clerk_id=${clerk.id}`, {
        method: 'DELETE',
      });
      setAlert({ type: 'success', message: data.message });
      await loadClerks();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not offboard clerk.' });
    }
  }

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">Office Clerks</h1>
          <p className="page-subtitle">
            Create and manage clerk accounts for <strong>{getActiveSchoolName()}</strong>. Clerks can send WhatsApp circulars and fee reminders to parents.
          </p>
        </div>
      </div>

      <StatusAlert alert={alert} />

      <div className="form-card-container" style={{ maxWidth: 640, marginBottom: 24 }}>
        <div className="form-card-header">
          <h2>Add New Clerk</h2>
          <p>Clerks receive access exclusively to WhatsApp Circulars for this school.</p>
        </div>
        <form onSubmit={handleCreate}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-row">
              <label htmlFor="ckName">Full Name</label>
              <input id="ckName" type="text" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="form-row">
              <label htmlFor="ckMobile">Mobile Number</label>
              <input id="ckMobile" type="text" required value={mobileNo} onChange={(e) => setMobileNo(e.target.value)} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-row">
              <label htmlFor="ckUsername">Login Username (Optional)</label>
              <input
                id="ckUsername"
                type="text"
                placeholder="Defaults to mobile number"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="form-row">
              <label htmlFor="ckPassword">Password</label>
              <input
                id="ckPassword"
                type="password"
                placeholder="Default: Lms@123"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="btn-submit-action" disabled={saving}>
            {saving ? 'Creating Clerk...' : 'Create Clerk Account'}
          </button>
        </form>
      </div>

      <div className="table-container" style={{ marginTop: 0 }}>
        <div className="table-header-box">
          <h4 style={{ margin: 0 }}>Active Clerks ({clerks.length})</h4>
          <button type="button" className="btn-back" style={{ padding: '4px 10px', fontSize: 12 }} onClick={loadClerks}>
            ↻ Refresh
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Mobile</th>
                <th>Joining Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && clerks.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    Loading clerks...
                  </td>
                </tr>
              ) : clerks.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    No clerks created for this school yet.
                  </td>
                </tr>
              ) : (
                clerks.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                    </td>
                    <td>
                      <code>{c.username}</code>
                    </td>
                    <td>{c.mobile_no}</td>
                    <td>
                      <code>{c.joining_date || '—'}</code>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => handleResetPassword(c)}
                        style={{
                          padding: '4px 9px',
                          fontSize: 11.5,
                          background: '#f1f5f9',
                          color: '#334155',
                          border: '1px solid #cbd5e1',
                          borderRadius: 7,
                          fontWeight: 600,
                          cursor: 'pointer',
                          marginRight: 4,
                        }}
                      >
                        Reset Pass
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOffboard(c)}
                        style={{
                          padding: '4px 9px',
                          fontSize: 11.5,
                          background: '#fef2f2',
                          color: '#dc2626',
                          border: '1px solid #fecaca',
                          borderRadius: 7,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Offboard
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
