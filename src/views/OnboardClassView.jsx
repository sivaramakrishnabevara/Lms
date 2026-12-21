import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

const STANDARD_CLASSES = ['Nursery', 'LKG', 'UKG', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

export default function OnboardClassView() {
  const { getActiveSchoolId, getActiveSchoolName } = useAuth();
  const sid = getActiveSchoolId();

  const [classes, setClasses] = useState([]);
  const [className, setClassName] = useState('');
  const [createSections, setCreateSections] = useState(true);
  const [numSections, setNumSections] = useState(2);
  const [medium, setMedium] = useState('english');
  const [sectionNames, setSectionNames] = useState(['', '']);
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadClasses() {
    try {
      const data = await apiRequest(`onboard_class.php${sid > 0 ? `?school_id=${sid}` : ''}`);
      setClasses(Array.isArray(data.classes) ? data.classes : []);
    } catch {
      setClasses([]);
    }
  }

  useEffect(() => {
    loadClasses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sid]);

  function handleNumSectionsChange(val) {
    const n = Math.max(1, Math.min(26, parseInt(val || '1', 10) || 1));
    setNumSections(n);
    setSectionNames((prev) => Array.from({ length: n }, (_, i) => prev[i] ?? ''));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setAlert(null);
    if (!sid || sid <= 0) {
      setAlert({ type: 'danger', message: 'Please select a School first.' });
      return;
    }
    const trimmedNames = createSections ? sectionNames.slice(0, numSections).map((s) => s.trim()) : [];
    if (createSections && trimmedNames.some((s) => s === '')) {
      setAlert({ type: 'danger', message: 'Please enter a name for every section.' });
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('onboard_class.php', {
        method: 'POST',
        body: {
          school_id: sid,
          class_name: className.trim(),
          create_sections: createSections ? 1 : 0,
          num_sections: createSections ? numSections : 0,
          section_names: trimmedNames,
          medium,
        },
      });
      setAlert({ type: 'success', message: data.message || 'Class onboarded successfully!' });
      setClassName('');
      await loadClasses();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to onboard class.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="view-panel">
      <div className="form-card-container">
        <div className="form-card-header">
          <h2>📚 Onboard Class &amp; Auto-Create Sections</h2>
          <p>Register a class for your school and optionally auto-create sections (e.g. A, B, C) from the number of sections you choose.</p>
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
              <label htmlFor="clsNameInput">
                Class Name / Grade <span style={{ color: 'var(--primary)' }}>*</span>
              </label>
              <input
                type="text"
                id="clsNameInput"
                list="clsStandardSuggestions"
                required
                placeholder="e.g. 1, 2, LKG, UKG, 11"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                autoComplete="off"
              />
              <datalist id="clsStandardSuggestions">
                {STANDARD_CLASSES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="form-row" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <label style={{ marginBottom: 6 }}>Auto-Create Sections Option</label>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  fontWeight: 700,
                  color: '#0f172a',
                  margin: 0,
                  padding: '9px 12px',
                  background: '#f8fafc',
                  border: '1.5px solid var(--border)',
                  borderRadius: 10,
                }}
              >
                <input
                  type="checkbox"
                  checked={createSections}
                  onChange={(e) => setCreateSections(e.target.checked)}
                  style={{ width: 'auto', margin: 0, accentColor: 'var(--primary)' }}
                />
                <span>Create sections for this class automatically</span>
              </label>
            </div>
          </div>

          {createSections && (
            <div
              style={{
                padding: 14,
                background: '#f8fafc',
                border: '1px solid var(--border)',
                borderRadius: 12,
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                <div className="form-row" style={{ marginBottom: 0 }}>
                  <label htmlFor="clsNumSections">
                    No. of Sections <span style={{ color: 'var(--primary)' }}>*</span>
                  </label>
                  <input
                    type="number"
                    id="clsNumSections"
                    min={1}
                    max={26}
                    required={createSections}
                    value={numSections}
                    onChange={(e) => handleNumSectionsChange(e.target.value)}
                  />
                </div>
                <div className="form-row" style={{ marginBottom: 0 }}>
                  <label htmlFor="clsMediumSelect">Medium</label>
                  <select id="clsMediumSelect" value={medium} onChange={(e) => setMedium(e.target.value)}>
                    <option value="english">English</option>
                    <option value="telugu">Telugu</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: 10,
                  marginTop: 14,
                }}
              >
                {Array.from({ length: numSections }, (_, i) => (
                  <div key={i} className="form-row" style={{ marginBottom: 0 }}>
                    <label>Section {i + 1} Name *</label>
                    <input
                      type="text"
                      required
                      autoComplete="off"
                      placeholder={`Enter Section ${i + 1} name (e.g. Rose)`}
                      value={sectionNames[i] ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSectionNames((prev) => {
                          const next = [...prev];
                          next[i] = val;
                          return next;
                        });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <button type="submit" className="btn-submit-action" disabled={submitting}>
            <span>＋</span> {submitting ? 'Onboarding class...' : 'Onboard Class'}
          </button>
        </form>

        <div className="table-container">
          <div className="table-header-box">
            <h4>Classes &amp; Sections Summary (This School)</h4>
            <button type="button" className="btn-back" style={{ padding: '4px 10px', fontSize: 12 }} onClick={loadClasses}>
              ↻ Refresh
            </button>
          </div>
          <div className="table-scroll">
            <table>
            <thead>
              <tr>
                <th>Class ID</th>
                <th>Class</th>
                <th>No. of Sections</th>
                <th>Sections</th>
              </tr>
            </thead>
            <tbody>
              {classes.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)', padding: 20 }}>
                    No classes configured yet.
                  </td>
                </tr>
              ) : (
                classes.map((c) => {
                  const secs = Array.isArray(c.sections) ? c.sections : [];
                  return (
                    <tr key={c.id}>
                      <td>
                        <span style={{ fontWeight: 700, color: 'var(--primary)' }}>#{c.id}</span>
                      </td>
                      <td>
                        <strong>Class {c.class}</strong>
                      </td>
                      <td>
                        <span
                          style={{
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            padding: '3px 9px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {secs.length} Section{secs.length === 1 ? '' : 's'}
                        </span>
                      </td>
                      <td>
                        {secs.length > 0 ? (
                          secs.map((s) => (
                            <span
                              key={s.section_id || s.name}
                              style={{
                                display: 'inline-block',
                                background: '#ecfdf5',
                                color: '#047857',
                                border: '1px solid #a7f3d0',
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: 11.5,
                                fontWeight: 700,
                                marginRight: 4,
                                marginBottom: 3,
                              }}
                            >
                              Sec {s.name} ({s.student_strength || 0})
                            </span>
                          ))
                        ) : (
                          <span style={{ color: 'var(--muted)', fontSize: 12 }}>No sections yet</span>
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
