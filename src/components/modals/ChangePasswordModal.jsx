import React, { useState } from 'react';
import { apiRequest } from '../../utils/api';
import StatusAlert from '../StatusAlert';

export default function ChangePasswordModal({ open, onClose }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);

  if (!open) return null;

  function resetAndClose() {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setAlert(null);
    onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setAlert(null);

    if (newPassword.length < 4) {
      setAlert({ type: 'danger', message: 'New password must be at least 4 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setAlert({ type: 'danger', message: 'New password and confirmation do not match.' });
      return;
    }

    setSaving(true);
    try {
      const data = await apiRequest('api/auth/change_password.php', {
        method: 'POST',
        body: {
          current_password: currentPassword,
          new_password: newPassword,
        },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setAlert({ type: 'success', message: data.message || 'Password changed successfully!' });
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not change password.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <div className="modal-dialog-box" style={{ maxWidth: 420, width: '94%' }}>
        <div className="modal-dialog-header">
          <h3 style={{ margin: 0 }}>Change Password</h3>
          <button type="button" className="modal-dialog-close" onClick={resetAndClose}>
            &times;
          </button>
        </div>

        <StatusAlert alert={alert} />

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="cpCurrent">Current Password</label>
            <input
              id="cpCurrent"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="form-row">
            <label htmlFor="cpNew">New Password</label>
            <input
              id="cpNew"
              type="password"
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="form-row">
            <label htmlFor="cpConfirm">Confirm New Password</label>
            <input
              id="cpConfirm"
              type="password"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
            <button type="button" className="btn-back" onClick={resetAndClose}>
              Close
            </button>
            <button
              type="submit"
              className="btn-submit-action"
              disabled={saving}
              style={{ width: 'auto', marginTop: 0, padding: '9px 18px' }}
            >
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
