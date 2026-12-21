import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

export default function SectionsView() {
  const { getActiveSchoolId, getActiveSchoolName } = useAuth();
  const sid = getActiveSchoolId();

  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [sections, setSections] = useState([]);
  const [classId, setClassId] = useState('');
  const [secName, setSecName] = useState('');
  const [teacherSctId, setTeacherSctId] = useState('');
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadSections() {
    try {
      const data = await apiRequest(`sections.php${sid > 0 ? `?school_id=${sid}` : ''}`);
      setClasses(Array.isArray(data.classes) ? data.classes : []);
      setTeachers(Array.isArray(data.teachers) ? data.teachers : []);
      setSections(Array.isArray(data.sections) ? data.sections : []);
    } catch {
      setSections([]);
    }
  }

  useEffect(() => {
    loadSections();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sid]);

  async function handleSubmit(e) {
    e.preventDefault();
    setAlert(null);
    if (!sid || sid <= 0) {
      setAlert({ type: 'danger', message: 'Please select a School first.' });
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('sections.php', {
        method: 'POST',
        body: {
          school_id: sid,
          class_id: parseInt(classId || '0', 10),
          name: secName.trim(),
          teacher_id: teacherSctId.trim(),
        },
      });
      setAlert({ type: 'success', message: data.message || 'Section created!' });
      setSecName('');
      await loadSections();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to create section' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(section) {
    const label = `Class ${section.class} - ${section.name}`;
    if (!window.confirm(`Delete "${label}"?`)) return;
    try {
      const data = await apiRequest(`sections.php?section_id=${section.section_id}`, { method: 'DELETE' });
      setAlert({ type: 'success', message: data.message || 'Section deleted.' });
      await loadSections();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not delete section' });
    }
  }

  return (
    <div className="view-panel">
      <div className="form-card-container">
        <div className="form-card-header">
          <h2>🏫 Create &amp; Manage Class Sections</h2>
          <p>Create sections (e.g. Section A, Section B) for each class and monitor live student strength.</p>
          <div style={{ marginTop: 10 }}>
            <span className="school-badge-pill">
              🏫 School: {getActiveSchoolName()}
              {sid > 0 ? ` (#${sid})` : ''}
            </span>
          </div>
        </div>

        <StatusAlert alert={alert} />

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <div className="form-row">
              <label htmlFor="secClassSelect">
                Select Class <span style={{ color: 'var(--primary)' }}>*</span>
              </label>
              <select id="secClassSelect" required value={classId} onChange={(e) => setClassId(e.target.value)}>
                <option value="">-- Choose Class --</option>
                {classes.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    Class {c.class}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label htmlFor="secNameInput">
                Section Name <span style={{ color: 'var(--primary)' }}>*</span>
              </label>
              <input
                type="text"
                id="secNameInput"
                required
                placeholder="e.g. A, B, Rose"
                value={secName}
                onChange={(e) => setSecName(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="form-row">
              <label htmlFor="secTeacherSelect">Class Teacher (Optional)</label>
              <select id="secTeacherSelect" value={teacherSctId} onChange={(e) => setTeacherSctId(e.target.value)}>
                <option value="">-- Optional: Assign Later --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.sct_id}>
                    👨‍🏫 {t.name} ({t.sct_id})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="btn-submit-action" disabled={submitting}>
            <span>＋</span> {submitting ? 'Creating section...' : 'Create Section'}
          </button>
        </form>

        <div className="table-container">
          <div className="table-header-box">
            <h4>Configured Class Sections &amp; Student Strength</h4>
            <button type="button" className="btn-back" style={{ padding: '4px 10px', fontSize: 12 }} onClick={loadSections}>
              ↻ Refresh
            </button>
          </div>
          <div className="table-scroll">
            <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Class</th>
                <th>Section Name</th>
                <th>Student Strength</th>
                <th>Class Teacher</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {sections.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 20 }}>
                    No sections created for this school yet.
                  </td>
                </tr>
              ) : (
                sections.map((sec) => {
                  const strength = Number(sec.student_strength || 0);
                  return (
                    <tr key={sec.section_id}>
                      <td>
                        <span style={{ fontWeight: 700, color: 'var(--primary)' }}>#{sec.section_id}</span>
                      </td>
                      <td>
                        <strong>Class {sec.class}</strong>
                      </td>
                      <td>
                        <span
                          style={{
                            background: '#ecfdf5',
                            color: '#047857',
                            padding: '3px 10px',
                            borderRadius: 6,
                            fontWeight: 700,
                          }}
                        >
                          Sec {sec.name}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            padding: '3px 10px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          🎓 {strength} Student{strength === 1 ? '' : 's'}
                        </span>
                      </td>
                      <td>
                        {sec.teacher_id ? (
                          <>
                            <span style={{ fontWeight: 600, color: '#0f172a' }}>{sec.teacher_name || 'Teacher'}</span>{' '}
                            <small style={{ color: 'var(--muted)' }}>({sec.teacher_id})</small>
                          </>
                        ) : (
                          <span style={{ color: 'var(--muted)' }}>Unassigned</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {strength === 0 ? (
                          <button
                            type="button"
                            style={{
                              padding: '4px 10px',
                              fontSize: 12,
                              background: '#fef2f2',
                              color: '#dc2626',
                              border: '1px solid #fecaca',
                              borderRadius: 6,
                              cursor: 'pointer',
                            }}
                            onClick={() => handleDelete(sec)}
                          >
                            🗑️ Delete
                          </button>
                        ) : (
                          <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>In Use</span>
                        )}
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
    </div>
  );
}
