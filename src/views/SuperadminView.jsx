import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

export default function SuperadminView({ section = 'schools' }) {
  const {
    allSchools,
    loadSuperadminSchools,
    enterSchoolAdminPortal,
    updateSuperadminContentPrefInState,
    setActiveView,
  } = useAuth();

  const [alert, setAlert] = useState(null);
  const [loadingList, setLoadingList] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [schoolName, setSchoolName] = useState('');
  const [shortcode, setShortcode] = useState('');
  const [managedBy, setManagedBy] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [username, setUsername] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [includeSuperadmin, setIncludeSuperadmin] = useState(true);

  async function refreshSchools() {
    setLoadingList(true);
    try {
      await loadSuperadminSchools();
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    refreshSchools();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleToggleSuperadmin(school, checked) {
    setTogglingId(school.id);
    try {
      const data = await apiRequest('school_onboard.php', {
        method: 'PUT',
        body: {
          school_id: school.id,
          include_superadmin_content: checked ? 1 : 0,
        },
      });
      const enabled = Number(data.include_superadmin_content ?? (checked ? 1 : 0)) === 1;
      updateSuperadminContentPrefInState(school.id, enabled);
      setAlert({ type: 'success', message: `${school.school_name}: ${data.message}` });
    } catch (err) {
      setAlert({ type: 'danger', message: err.message });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleToggleActive(school, nextActive) {
    const actionLabel = nextActive ? 'enable' : 'disable';
    const note = nextActive
      ? `Enable "${school.school_name}"? Users of this school will be able to log in again.`
      : `Disable "${school.school_name}"? Its admin, teachers, students, and parents will be blocked from logging in.`;
    if (!window.confirm(note)) return;

    setTogglingId(school.id);
    try {
      const data = await apiRequest('school_onboard.php', {
        method: 'PUT',
        body: { school_id: school.id, is_active: nextActive ? 1 : 0 },
      });
      setAlert({ type: 'success', message: data.message });
      await loadSuperadminSchools();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || `Could not ${actionLabel} school.` });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleResetPassword(school) {
    const newPass = window.prompt(
      `Enter new School Admin password for "${school.school_name}" (leave blank to cancel):`
    );
    if (!newPass || !newPass.trim()) return;
    try {
      await apiRequest('school_onboard.php', {
        method: 'PUT',
        body: { school_id: school.id, new_password: newPass.trim() },
      });
      setAlert({ type: 'success', message: `Password updated for "${school.school_name}" Admin!` });
    } catch (err) {
      setAlert({ type: 'danger', message: err.message });
    }
  }

  async function handleCreateSchool(e) {
    e.preventDefault();
    setSubmitting(true);
    setAlert(null);
    try {
      const data = await apiRequest('school_onboard.php', {
        method: 'POST',
        body: {
          school_name: schoolName.trim(),
          shortcode: shortcode.trim().toUpperCase(),
          managed_by: managedBy.trim(),
          mobile_no: mobileNo.trim(),
          username: username.trim(),
          address: address.trim(),
          password: password.trim() || 'Lms@123',
          include_superadmin_content: includeSuperadmin ? 1 : 0,
        },
      });
      setAlert({ type: 'success', message: data.message });
      setSchoolName('');
      setShortcode('');
      setManagedBy('');
      setMobileNo('');
      setUsername('');
      setAddress('');
      setPassword('');
      setIncludeSuperadmin(true);
      await loadSuperadminSchools();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  const isOnboard = section === 'onboard';

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 22 }}>
        <div>
          <h1 className="page-title">{isOnboard ? 'Onboard New School' : 'Registered Schools'}</h1>
          <p className="page-subtitle">
            {isOnboard
              ? 'Register a school and create its primary School Admin login in one step.'
              : 'Manage registered schools, enter any school admin portal, reset passwords, or disable/enable access.'}
          </p>
        </div>
        {!isOnboard && (
          <div className="header-actions">
            <button type="button" className="btn-admin btn-admin-primary" onClick={() => setActiveView('saOnboardSchool')}>
              <span>＋</span> Onboard School
            </button>
          </div>
        )}
      </div>

      <StatusAlert alert={alert} />

      {!isOnboard && <div className="table-container" style={{ marginTop: 0, marginBottom: 24 }}>
        <div className="table-header-box">
          <h4>🏫 Registered Schools &amp; Admin Migration</h4>
          <button type="button" className="btn-back" style={{ padding: '4px 10px', fontSize: 12 }} onClick={refreshSchools}>
            ↻ Refresh Schools
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
            <tr>
              <th>ID</th>
              <th>School Name</th>
              <th>Managed By / Admin</th>
              <th>Admin Mobile</th>
              <th>Users (S / P / T)</th>
              <th>Superadmin Content</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loadingList && allSchools.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                  Loading registered schools...
                </td>
              </tr>
            ) : allSchools.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 24 }}>
                  No schools registered yet. Use the form below to onboard your first school!
                </td>
              </tr>
            ) : (
              allSchools.map((s) => {
                const incSuper = Number(s.include_superadmin_content ?? 1) === 1;
                const isActive = Number(s.is_active ?? 1) === 1;
                return (
                  <tr key={s.id} style={!isActive ? { opacity: 0.72 } : undefined}>
                    <td>
                      <span style={{ fontWeight: 800, color: '#dc2626' }}>#{s.id}</span>
                    </td>
                    <td>
                      <strong>🏫 {s.school_name}</strong>
                      {s.Shortcode && (
                        <span
                          style={{
                            background: '#f1f5f9',
                            color: '#0f172a',
                            border: '1px solid #cbd5e1',
                            padding: '2px 7px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 800,
                            marginLeft: 6,
                          }}
                        >
                          {s.Shortcode}
                        </span>
                      )}
                      {!isActive && (
                        <span
                          style={{
                            background: '#fef2f2',
                            color: '#dc2626',
                            border: '1px solid #fecaca',
                            padding: '2px 7px',
                            borderRadius: 999,
                            fontSize: 10.5,
                            fontWeight: 800,
                            marginLeft: 6,
                          }}
                        >
                          Disabled
                        </span>
                      )}
                      <br />
                      <small style={{ color: 'var(--muted)' }}>{s.address || ''}</small>
                    </td>
                    <td>{s.managed_by || '-'}</td>
                    <td>
                      <code>{s.mobile_no || '-'}</code>
                    </td>
                    <td>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
                        🎓 {s.student_count || 0} &nbsp;|&nbsp; 👨‍👩‍👧 {s.parent_count || 0} &nbsp;|&nbsp; 👨‍🏫{' '}
                        {s.teacher_count || 0}
                      </span>
                    </td>
                    <td>
                      <label
                        className="toggle-switch-wrap"
                        title={`Toggle Superadmin shared curriculum visibility for ${s.school_name}`}
                      >
                        <span className="toggle-switch">
                          <input
                            type="checkbox"
                            checked={incSuper}
                            disabled={togglingId === s.id}
                            onChange={(e) => handleToggleSuperadmin(s, e.target.checked)}
                          />
                          <span className="toggle-slider" />
                        </span>
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: incSuper ? '#047857' : '#b45309',
                          }}
                        >
                          {incSuper ? 'Included' : 'School Only'}
                        </span>
                      </label>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          style={{
                            padding: '5px 12px',
                            fontSize: 12,
                            background: '#7c3aed',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 8,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                          onClick={() => enterSchoolAdminPortal(s.id)}
                        >
                          👑 Enter Admin Portal &rarr;
                        </button>
                        <button
                          type="button"
                          style={{
                            padding: '5px 10px',
                            fontSize: 12,
                            background: '#f1f5f9',
                            color: '#334155',
                            border: '1px solid #cbd5e1',
                            borderRadius: 8,
                            cursor: 'pointer',
                          }}
                          onClick={() => handleResetPassword(s)}
                        >
                          🔑 Reset Pass
                        </button>
                        <button
                          type="button"
                          disabled={togglingId === s.id}
                          style={{
                            padding: '5px 10px',
                            fontSize: 12,
                            background: isActive ? '#fef2f2' : '#ecfdf5',
                            color: isActive ? '#dc2626' : '#059669',
                            border: `1px solid ${isActive ? '#fecaca' : '#a7f3d0'}`,
                            borderRadius: 8,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                          onClick={() => handleToggleActive(s, !isActive)}
                        >
                          {isActive ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          </table>
        </div>
      </div>}

      {isOnboard && <div className="ob-shell">
        <aside className="ob-aside">
          <div>
            <div className="ob-eyebrow">School Setup</div>
            <h2>New School</h2>
            <p className="ob-aside-desc">
              Register a school and create the primary administrator login in one step.
            </p>

            <div className="ob-preview-card" style={{ marginTop: 20 }}>
              <div className="ob-preview-top">
                <div className="ob-preview-avatar">
                  {(shortcode || schoolName.trim().slice(0, 2) || 'SC').toUpperCase().slice(0, 3)}
                </div>
                <span className="ob-preview-code">{shortcode || 'CODE'}</span>
              </div>
              <div className="ob-preview-name">{schoolName.trim() || 'School Name'}</div>
              <div className="ob-preview-addr">{address.trim() || 'School address will appear here'}</div>

              <div className="ob-preview-meta">
                <div className="ob-preview-row">
                  <span className="ob-preview-label">Admin</span>
                  <span className="ob-preview-val">{managedBy.trim() || '—'}</span>
                </div>
                <div className="ob-preview-row">
                  <span className="ob-preview-label">Username</span>
                  <span className="ob-preview-val">{username.trim() || '—'}</span>
                </div>
                <div className="ob-preview-row">
                  <span className="ob-preview-label">Mobile</span>
                  <span className="ob-preview-val">{mobileNo.trim() || '—'}</span>
                </div>
                <div className="ob-preview-row">
                  <span className="ob-preview-label">Curriculum</span>
                  <span
                    className="ob-preview-val"
                    style={{ color: includeSuperadmin ? '#059669' : '#64748b' }}
                  >
                    {includeSuperadmin ? 'Shared + School' : 'School Only'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <ul className="ob-checklist">
            <li>
              <span className="ob-dot" />
              <span>Short code must be unique (up to 5 characters).</span>
            </li>
            <li>
              <span className="ob-dot" />
              <span>Admin signs in using the username specified here.</span>
            </li>
            <li>
              <span className="ob-dot" />
              <span>Leaving password blank sets it to Lms@123.</span>
            </li>
          </ul>
        </aside>

        <form className="ob-main" onSubmit={handleCreateSchool}>
          <div className="ob-section">
            <div className="ob-section-title">
              <span>School Profile</span>
            </div>
            <div className="ob-grid-code">
              <div className="ob-field">
                <label htmlFor="schName">
                  School Name <span className="ob-req">*</span>
                </label>
                <input
                  className="ob-input"
                  type="text"
                  id="schName"
                  required
                  placeholder="Springfield Public School"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  autoComplete="off"
                />
              </div>
              <div className="ob-field">
                <label htmlFor="schShortcode">
                  Short Code <span className="ob-req">*</span>
                </label>
                <input
                  className="ob-input ob-input-code"
                  type="text"
                  id="schShortcode"
                  required
                  maxLength={5}
                  placeholder="SPS"
                  value={shortcode}
                  onChange={(e) => setShortcode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))}
                  autoComplete="off"
                />
              </div>
            </div>
            <div className="ob-field">
              <label htmlFor="schAddress">
                School Address <span className="ob-req">*</span>
              </label>
              <input
                className="ob-input"
                type="text"
                id="schAddress"
                required
                placeholder="MG Road, Hyderabad, Telangana"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                autoComplete="off"
              />
            </div>
          </div>

          <div className="ob-section" style={{ marginBottom: 18 }}>
            <div className="ob-section-title">
              <span>Administrator Login</span>
            </div>
            <div className="ob-grid-2">
              <div className="ob-field">
                <label htmlFor="schManagedBy">
                  Admin Full Name <span className="ob-req">*</span>
                </label>
                <input
                  className="ob-input"
                  type="text"
                  id="schManagedBy"
                  required
                  placeholder="Principal Rajesh"
                  value={managedBy}
                  onChange={(e) => setManagedBy(e.target.value)}
                  autoComplete="off"
                />
              </div>
              <div className="ob-field">
                <label htmlFor="schMobile">
                  Mobile Number <span className="ob-req">*</span>
                </label>
                <input
                  className="ob-input"
                  type="tel"
                  id="schMobile"
                  required
                  placeholder="9876543210"
                  value={mobileNo}
                  onChange={(e) => setMobileNo(e.target.value)}
                  autoComplete="off"
                />
              </div>
            </div>
            <div className="ob-grid-2">
              <div className="ob-field">
                <label htmlFor="schUsername">
                  Login Username <span className="ob-req">*</span>
                </label>
                <input
                  className="ob-input"
                  type="text"
                  id="schUsername"
                  required
                  placeholder="springfield_admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="off"
                />
                <span className="ob-help">Unique username stored for Admin sign-in.</span>
              </div>
              <div className="ob-field">
                <label htmlFor="schPassword">Password</label>
                <div className="ob-pass-wrap">
                  <input
                    className="ob-input"
                    type={showPassword ? 'text' : 'password'}
                    id="schPassword"
                    placeholder="Default: Lms@123"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    className="ob-pass-btn"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <span className="ob-help">Optional — defaults to Lms@123.</span>
              </div>
            </div>
          </div>

          <label className="ob-toggle-row">
            <div>
              <div className="ob-toggle-title">Shared Superadmin Curriculum</div>
              <div className="ob-toggle-desc">
                Allow this school&apos;s faculty and students to view Superadmin folders and videos.
              </div>
            </div>
            <span className="toggle-switch">
              <input
                type="checkbox"
                checked={includeSuperadmin}
                onChange={(e) => setIncludeSuperadmin(e.target.checked)}
              />
              <span className="toggle-slider" />
            </span>
          </label>

          <div className="ob-actions">
            <button
              type="button"
              className="ob-btn-reset"
              onClick={() => {
                setSchoolName('');
                setShortcode('');
                setManagedBy('');
                setMobileNo('');
                setUsername('');
                setAddress('');
                setPassword('');
                setShowPassword(false);
                setIncludeSuperadmin(true);
              }}
            >
              Reset
            </button>
            <button type="submit" className="ob-btn-submit" disabled={submitting}>
              {submitting ? 'Creating School...' : 'Create School'}
            </button>
          </div>
        </form>
      </div>}
    </div>
  );
}
