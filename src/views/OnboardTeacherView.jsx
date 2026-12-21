import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';
import EditTeacherModal from '../components/modals/EditTeacherModal';

export default function OnboardTeacherView() {
  const { activeSchool, user, getActiveSchoolId, getActiveSchoolName } = useAuth();
  const sid = getActiveSchoolId();

  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [shortcode, setShortcode] = useState('');

  const [name, setName] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [qualification, setQualification] = useState('');
  const [sctNum, setSctNum] = useState('');
  const [password, setPassword] = useState('');

  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadData() {
    try {
      const data = await apiRequest(`onboard_teacher.php${sid > 0 ? `?school_id=${sid}` : ''}`);
      setSubjects(Array.isArray(data.subjects) ? data.subjects : []);
      setTeachers(Array.isArray(data.teachers) ? data.teachers : []);
      const sc = data.school?.Shortcode
        ? String(data.school.Shortcode).toUpperCase()
        : String(activeSchool?.Shortcode || user?.Shortcode || '').toUpperCase();
      setShortcode(sc);
      if (data.next_sct_number) {
        setSctNum((prev) => prev || String(data.next_sct_number));
      }
    } catch {
      setTeachers([]);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sid]);

  async function handleResetTeacherPassword(teacher) {
    const newPass = window.prompt(
      `Enter new password for teacher "${teacher.name}" (leave blank to cancel):`
    );
    if (!newPass || !newPass.trim()) return;
    try {
      const data = await apiRequest('onboard_teacher.php', {
        method: 'PUT',
        body: { teacher_id: teacher.id, new_password: newPass.trim() },
      });
      setAlert({ type: 'success', message: data.message || `Password updated for "${teacher.name}".` });
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to reset teacher password.' });
    }
  }

  async function handleOffboardTeacher(teacher) {
    if (
      !window.confirm(
        `Offboard teacher "${teacher.name}"? Their login will be revoked and exit date will be set to today.`
      )
    ) {
      return;
    }
    try {
      const data = await apiRequest(`onboard_teacher.php?teacher_id=${teacher.id}`, {
        method: 'DELETE',
      });
      setAlert({ type: 'success', message: data.message || `Teacher "${teacher.name}" offboarded.` });
      await loadData();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to offboard teacher.' });
    }
  }

  async function handleReviewResignation(teacher, decision) {
    const note =
      decision === 'approved'
        ? `Approve resignation for "${teacher.name}"? Their login will be blocked and exit_date will be set to today.`
        : `Reject resignation request for "${teacher.name}"?`;
    if (!window.confirm(note)) return;
    const reviewNote = window.prompt('Optional admin note (leave blank to skip):') || '';
    try {
      const data = await apiRequest('onboard_teacher.php?action=review_resignation', {
        method: 'POST',
        body: {
          request_id: teacher.resignation_id || 0,
          teacher_id: teacher.id,
          decision,
          review_note: reviewNote.trim(),
        },
      });
      setAlert({ type: 'success', message: data.message });
      await loadData();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to review resignation request.' });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setAlert(null);
    if (!sid || sid <= 0) {
      setAlert({ type: 'danger', message: 'Please select a School first (Superadmin: choose a school from the top switcher).' });
      return;
    }
    if (!qualification.trim()) {
      setAlert({ type: 'danger', message: 'Please enter teacher qualification.' });
      return;
    }

    setSubmitting(true);
    const numStr = sctNum.trim();
    const fullSctId = numStr ? (shortcode ? `${shortcode}${numStr}` : numStr) : '';
    try {
      const data = await apiRequest('onboard_teacher.php', {
        method: 'POST',
        body: {
          school_id: sid,
          name: name.trim(),
          mobile_no: mobileNo.trim(),
          subject_id: parseInt(subjectId || '0', 10),
          qualification: qualification.trim(),
          sct_id: fullSctId,
          sct_number: numStr,
          password: password.trim() || 'Lms@123',
        },
      });
      setAlert({ type: 'success', message: data.message || 'Teacher onboarded successfully!' });
      setName('');
      setMobileNo('');
      setSubjectId('');
      setQualification('');
      setSctNum('');
      setPassword('');
      await loadData();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to onboard teacher' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="view-panel">
      <div className="form-card-container">
        <div className="form-card-header">
          <h2>👨‍🏫 Onboard New Teacher</h2>
          <p>Register a faculty member with their subject specialization, qualification, and portal login.</p>
          <div style={{ marginTop: 10 }}>
            <span className="school-badge-pill">
              🏫 School: {getActiveSchoolName()}
              {sid > 0 ? ` (#${sid})` : ''}
            </span>
          </div>
        </div>

        <StatusAlert alert={alert} />

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
            <div className="form-row">
              <label htmlFor="teaName">Teacher Name</label>
              <input
                type="text"
                id="teaName"
                required
                placeholder="e.g. Prof. Arvind Kumar"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="form-row">
              <label htmlFor="teaPhone">Mobile Number (Login ID)</label>
              <input
                type="tel"
                id="teaPhone"
                required
                placeholder="e.g. 9876543210"
                value={mobileNo}
                onChange={(e) => setMobileNo(e.target.value)}
                autoComplete="off"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
            <div className="form-row">
              <label htmlFor="teaSubjectSelect">
                Subject Specialization <span style={{ color: 'var(--primary)' }}>*</span>
              </label>
              <select id="teaSubjectSelect" required value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                <option value="">-- Choose Subject --</option>
                {subjects.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.subject}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label htmlFor="teaQualification">
                Qualification <span style={{ color: 'var(--primary)' }}>*</span>
              </label>
              <input
                type="text"
                id="teaQualification"
                required
                placeholder="e.g. M.Sc., B.Ed."
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                autoComplete="off"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
            <div className="form-row">
              <label htmlFor="teaSctNum">Teacher Staff Code (sct_id)</label>
              <div style={{ display: 'flex', alignItems: 'stretch' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '0 12px',
                    background: '#e2e8f0',
                    color: '#0f172a',
                    border: '1.5px solid var(--border)',
                    borderRight: 'none',
                    borderRadius: '10px 0 0 10px',
                    fontWeight: 800,
                    fontSize: 13.5,
                    letterSpacing: 0.5,
                  }}
                >
                  {shortcode || 'SCH'}
                </span>
                <input
                  type="text"
                  id="teaSctNum"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="Auto / e.g. 0001"
                  value={sctNum}
                  onChange={(e) => setSctNum(e.target.value.replace(/[^0-9]/g, ''))}
                  style={{ borderRadius: '0 10px 10px 0', flex: 1 }}
                  autoComplete="off"
                />
              </div>
              {shortcode && (
                <small style={{ display: 'block', marginTop: 5, fontSize: 12, color: '#059669', fontWeight: 700 }}>
                  {sctNum.trim()
                    ? `🪪 Teacher Staff Code: ${shortcode}${sctNum.trim()}`
                    : `🪪 Auto-format: ${shortcode} + number (e.g. ${shortcode}0001)`}
                </small>
              )}
            </div>
            <div className="form-row">
              <label htmlFor="teaPassword">Password</label>
              <input
                type="password"
                id="teaPassword"
                placeholder="Default: Lms@123"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="off"
              />
            </div>
          </div>

          <button type="submit" className="btn-submit-action" disabled={submitting}>
            <span>＋</span> {submitting ? 'Onboarding teacher...' : 'Onboard Teacher'}
          </button>
        </form>

        <div className="table-container">
          <div className="table-header-box">
            <h4>Registered Teachers (This School)</h4>
            <button type="button" className="btn-back" style={{ padding: '4px 10px', fontSize: 12 }} onClick={loadData}>
              ↻ Refresh
            </button>
          </div>
          <div className="table-scroll">
            <table>
            <thead>
              <tr>
                <th>Staff Code</th>
                <th>Name</th>
                <th>Mobile</th>
                <th>Subject &amp; Qualification</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {teachers.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                    No teachers onboarded for this school yet.
                  </td>
                </tr>
              ) : (
                teachers.map((t) => {
                  const isPendingResign = t.resignation_status === 'pending' && !t.exit_date;
                  return (
                    <tr key={t.id}>
                      <td>
                        <span style={{ fontWeight: 700, color: '#059669' }}>{t.sct_id || `#${t.id}`}</span>
                      </td>
                      <td>
                        <strong>{t.name}</strong>
                        {isPendingResign && (
                          <div style={{ marginTop: 4 }}>
                            <span
                              title={t.resignation_reason || 'Resignation requested'}
                              style={{
                                background: '#fef3c7',
                                color: '#92400e',
                                border: '1px solid #fde68a',
                                padding: '2px 7px',
                                borderRadius: 999,
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              📤 Resignation Pending
                            </span>
                          </div>
                        )}
                      </td>
                      <td>
                        <code>{t.mobile_no}</code>
                      </td>
                      <td>
                        <span
                          style={{
                            background: '#ecfdf5',
                            color: '#047857',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {t.subject_name || 'Subject'}
                          {t.qualification ? ` · ${t.qualification}` : ''}
                        </span>
                        {Array.isArray(t.section_labels) && t.section_labels.length > 0 && (
                          <div style={{ marginTop: 4, fontSize: 11.5, color: '#1d4ed8', fontWeight: 600 }}>
                            🏫 {t.section_labels.join(' · ')}
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {isPendingResign && (
                          <>
                            <button
                              type="button"
                              style={{
                                padding: '5px 8px',
                                fontSize: 11.5,
                                background: '#ecfdf5',
                                color: '#059669',
                                border: '1px solid #a7f3d0',
                                borderRadius: 8,
                                fontWeight: 700,
                                cursor: 'pointer',
                                marginRight: 4,
                              }}
                              onClick={() => handleReviewResignation(t, 'approved')}
                            >
                              ✅ Approve
                            </button>
                            <button
                              type="button"
                              style={{
                                padding: '5px 8px',
                                fontSize: 11.5,
                                background: '#fffbeb',
                                color: '#b45309',
                                border: '1px solid #fde68a',
                                borderRadius: 8,
                                fontWeight: 700,
                                cursor: 'pointer',
                                marginRight: 4,
                              }}
                              onClick={() => handleReviewResignation(t, 'rejected')}
                            >
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          style={{
                            padding: '5px 10px',
                            fontSize: 12,
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            borderRadius: 8,
                            fontWeight: 600,
                            cursor: 'pointer',
                            marginRight: 4,
                          }}
                          onClick={() => setEditingTeacher(t)}
                        >
                          ✏️ Edit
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
                            fontWeight: 600,
                            cursor: 'pointer',
                            marginRight: 4,
                          }}
                          onClick={() => handleResetTeacherPassword(t)}
                        >
                          🔑 Reset Pass
                        </button>
                        <button
                          type="button"
                          style={{
                            padding: '5px 10px',
                            fontSize: 12,
                            background: '#fef2f2',
                            color: '#dc2626',
                            border: '1px solid #fecaca',
                            borderRadius: 8,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                          onClick={() => handleOffboardTeacher(t)}
                        >
                          Offboard
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            </table>
          </div>
        </div>
      </div>
      <EditTeacherModal
        teacher={editingTeacher}
        subjects={subjects}
        onClose={() => setEditingTeacher(null)}
        onSaved={(msg) => {
          setAlert({ type: 'success', message: msg });
          loadData();
        }}
      />
    </div>
  );
}
