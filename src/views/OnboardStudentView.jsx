import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

export default function OnboardStudentView() {
  const { activeSchool, user, getActiveSchoolId, getActiveSchoolName } = useAuth();
  const sid = getActiveSchoolId();

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [parents, setParents] = useState([]);
  const [shortcode, setShortcode] = useState('');

  const [name, setName] = useState('');
  const [admNum, setAdmNum] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [password, setPassword] = useState('');
  const [existingParentId, setExistingParentId] = useState('0');
  const [parentName, setParentName] = useState('');
  const [parentMobile, setParentMobile] = useState('');
  const [parentAddress, setParentAddress] = useState('');
  const [parentPassword, setParentPassword] = useState('');

  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadMetadata() {
    try {
      const data = await apiRequest(`onboard_student.php${sid > 0 ? `?school_id=${sid}` : ''}`);
      setClasses(Array.isArray(data.classes) ? data.classes : []);
      setSections(Array.isArray(data.sections) ? data.sections : []);
      setParents(Array.isArray(data.parents) ? data.parents : []);
      const sc = data.school?.Shortcode
        ? String(data.school.Shortcode).toUpperCase()
        : String(activeSchool?.Shortcode || user?.Shortcode || '').toUpperCase();
      setShortcode(sc);
      if (data.next_adm_number) {
        setAdmNum((prev) => prev || String(data.next_adm_number));
      }
    } catch {
      setClasses([]);
    }
  }

  useEffect(() => {
    loadMetadata();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sid]);

  const cidNum = parseInt(classId || '0', 10);
  const selectedClass = classes.find((c) => Number(c.id) === cidNum);
  const clsName = selectedClass ? String(selectedClass.class) : '';
  const matchingSections =
    cidNum > 0
      ? sections.filter((s) => Number(s.class_id) === cidNum || (clsName !== '' && String(s.class) === clsName))
      : [];
  const secIdNum = parseInt(sectionId || '0', 10);
  const selectedSec = matchingSections.find((s) => Number(s.section_id) === secIdNum);

  async function handleSubmit(e) {
    e.preventDefault();
    setAlert(null);
    if (!sid || sid <= 0) {
      setAlert({ type: 'danger', message: 'Please select a School first (Superadmin: choose a school from the top switcher).' });
      return;
    }
    if (!cidNum || cidNum <= 0) {
      setAlert({ type: 'danger', message: 'Please select a valid class for the student.' });
      return;
    }
    if (!secIdNum || secIdNum <= 0) {
      setAlert({ type: 'danger', message: 'Both Class and Section are mandatory for student onboarding.' });
      return;
    }

    setSubmitting(true);
    const fullAdmId = shortcode ? `${shortcode}${admNum.trim()}` : admNum.trim();
    try {
      const data = await apiRequest('onboard_student.php', {
        method: 'POST',
        body: {
          school_id: sid,
          name: name.trim(),
          adm_id: fullAdmId,
          adm_number: admNum.trim(),
          class_id: cidNum,
          section_id: secIdNum,
          password: password.trim() || 'Lms@123',
          existing_parent_id: parseInt(existingParentId || '0', 10),
          parent_name: parentName.trim(),
          parent_mobile: parentMobile.trim(),
          parent_address: parentAddress.trim(),
          parent_password: parentPassword.trim() || 'Lms@123',
        },
      });
      setAlert({ type: 'success', message: data.message || 'Student onboarded successfully!' });
      setName('');
      setAdmNum('');
      setClassId('');
      setSectionId('');
      setPassword('');
      setExistingParentId('0');
      setParentName('');
      setParentMobile('');
      setParentAddress('');
      setParentPassword('');
      await loadMetadata();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to onboard student' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="view-panel">
      <div className="form-card-container">
        <div className="form-card-header">
          <h2>🎓 Onboard New Student &amp; Parent</h2>
          <p>
            Create a student profile, link or create a parent/guardian account, generate portal credentials, and assign class folder access.
          </p>
          <div style={{ marginTop: 10 }}>
            <span className="school-badge-pill">
              🏫 School: {getActiveSchoolName()}
              {sid > 0 ? ` (#${sid})` : ''}
            </span>
          </div>
        </div>

        <StatusAlert alert={alert} />

        <form onSubmit={handleSubmit}>
          <h4 style={{ fontSize: 14, fontWeight: 800, color: 'var(--primary)', marginBottom: 12 }}>
            1. Student Details
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
            <div className="form-row">
              <label htmlFor="stuName">Student Full Name</label>
              <input
                type="text"
                id="stuName"
                required
                placeholder="e.g. Rahul Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="form-row">
              <label htmlFor="stuAdmNum">
                Admission Number (Student Login) <span style={{ color: 'var(--primary)' }}>*</span>
              </label>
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
                  id="stuAdmNum"
                  required
                  inputMode="numeric"
                  pattern="[0-9]+"
                  placeholder="e.g. 0001"
                  value={admNum}
                  onChange={(e) => setAdmNum(e.target.value.replace(/[^0-9]/g, ''))}
                  style={{ borderRadius: '0 10px 10px 0', flex: 1 }}
                  autoComplete="off"
                />
              </div>
              {shortcode && (
                <small style={{ display: 'block', marginTop: 5, fontSize: 12, color: '#1d4ed8', fontWeight: 700 }}>
                  {admNum.trim()
                    ? `🪪 Student Login Admission ID: ${shortcode}${admNum.trim()}`
                    : `🪪 Format: ${shortcode} + number (e.g. ${shortcode}0001)`}
                </small>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
            <div className="form-row">
              <label htmlFor="stuClassSelect">
                Select Class / Grade <span style={{ color: 'var(--primary)' }}>*</span>
              </label>
              <select
                id="stuClassSelect"
                required
                value={classId}
                onChange={(e) => {
                  setClassId(e.target.value);
                  setSectionId('');
                }}
              >
                <option value="">-- Choose Class for Student --</option>
                {classes.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    Class {c.class}
                    {c.folder_id ? ` (Auto-links to Folder #${c.folder_id})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label htmlFor="stuSectionSelect">
                Select Section <span style={{ color: 'var(--primary)' }}>*</span>
              </label>
              <select id="stuSectionSelect" required value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
                {cidNum <= 0 ? (
                  <option value="">-- Select Class First --</option>
                ) : matchingSections.length === 0 ? (
                  <option value="">
                    -- No Sections Created for Class {clsName || cidNum} (Create Sections First) --
                  </option>
                ) : (
                  <>
                    <option value="">-- Choose Section for Class {clsName} --</option>
                    {matchingSections.map((s) => {
                      const cnt = Number(s.student_strength || 0);
                      return (
                        <option key={s.section_id} value={String(s.section_id)}>
                          Sec {s.name} (Strength: {cnt} student{cnt === 1 ? '' : 's'})
                        </option>
                      );
                    })}
                  </>
                )}
              </select>

              {cidNum > 0 && (
                <div
                  style={{
                    marginTop: 6,
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    fontSize: 12,
                    color: '#1e40af',
                    lineHeight: 1.45,
                  }}
                >
                  {matchingSections.length === 0 ? (
                    <>
                      ⚠️ <strong>Section Required:</strong> Class {clsName || cidNum} has no sections yet. Please create
                      sections under <strong>📚 Onboard Class</strong> or <strong>🏫 Sections</strong> before onboarding.
                    </>
                  ) : (
                    <>
                      <div>
                        {selectedSec ? (
                          <>
                            👥 <strong>Selected Section "{selectedSec.name}" Strength:</strong>{' '}
                            {selectedSec.student_strength} student
                            {Number(selectedSec.student_strength) === 1 ? '' : 's'}
                          </>
                        ) : (
                          <>
                            👥 <strong>Class {clsName} Section Strengths:</strong> Select a section above
                          </>
                        )}
                      </div>
                      <div style={{ marginTop: 4 }}>
                        {matchingSections.map((s) => {
                          const isCur = Number(s.section_id) === secIdNum;
                          const cnt = Number(s.student_strength || 0);
                          return (
                            <span
                              key={s.section_id}
                              style={{
                                display: 'inline-block',
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontWeight: 700,
                                marginRight: 6,
                                marginTop: 4,
                                background: isCur ? '#1d4ed8' : '#dbeafe',
                                color: isCur ? '#fff' : '#1e40af',
                              }}
                            >
                              Sec {s.name}: {cnt} student{cnt === 1 ? '' : 's'}
                            </span>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="form-row">
            <label htmlFor="stuPassword">Student Password</label>
            <input
              type="password"
              id="stuPassword"
              placeholder="Default: Lms@123"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
            />
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '14px 0 18px' }} />
          <h4 style={{ fontSize: 14, fontWeight: 800, color: '#d97706', marginBottom: 12 }}>
            2. Parent / Guardian Details
          </h4>

          <div className="form-row">
            <label htmlFor="stuExistingParentSelect">
              Select Existing Parent (for siblings in same school) or Create New
            </label>
            <select
              id="stuExistingParentSelect"
              value={existingParentId}
              onChange={(e) => setExistingParentId(e.target.value)}
            >
              <option value="0">+ Create New Parent / Link by Mobile Number</option>
              {parents.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  👨‍👩‍👧 {p.name} (Mobile: {p.mobile_no})
                </option>
              ))}
            </select>
          </div>

          {parseInt(existingParentId || '0', 10) === 0 && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
                <div className="form-row">
                  <label htmlFor="stuParentName">Parent Full Name</label>
                  <input
                    type="text"
                    id="stuParentName"
                    placeholder="e.g. Suresh Sharma"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    autoComplete="off"
                  />
                </div>
                <div className="form-row">
                  <label htmlFor="stuParentMobile">Parent Mobile Number (Parent Login)</label>
                  <input
                    type="tel"
                    id="stuParentMobile"
                    placeholder="e.g. 9876543210"
                    value={parentMobile}
                    onChange={(e) => setParentMobile(e.target.value)}
                    autoComplete="off"
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
                <div className="form-row">
                  <label htmlFor="stuParentAddress">Address</label>
                  <input
                    type="text"
                    id="stuParentAddress"
                    placeholder="e.g. Banjara Hills, Hyderabad"
                    value={parentAddress}
                    onChange={(e) => setParentAddress(e.target.value)}
                    autoComplete="off"
                  />
                </div>
                <div className="form-row">
                  <label htmlFor="stuParentPassword">Parent Password</label>
                  <input
                    type="password"
                    id="stuParentPassword"
                    placeholder="Default: Lms@123"
                    value={parentPassword}
                    onChange={(e) => setParentPassword(e.target.value)}
                    autoComplete="off"
                  />
                </div>
              </div>
            </div>
          )}

          <small style={{ display: 'block', color: 'var(--muted)', marginBottom: 16, fontSize: 12, lineHeight: 1.4 }}>
            ⚡ <strong>Implicit Access Enabled:</strong> Student immediately receives access to their class folder, and the
            Parent login will automatically display all children linked in this school.
          </small>

          <button type="submit" className="btn-submit-action" disabled={submitting}>
            <span>＋</span> {submitting ? 'Onboarding student & parent...' : 'Onboard Student & Parent'}
          </button>
        </form>
      </div>
    </div>
  );
}
