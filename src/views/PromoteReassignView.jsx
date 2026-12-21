import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

export default function PromoteReassignView() {
  const { role, getActiveSchoolId, getActiveSchoolName, switchAdminView } = useAuth();
  const isSchoolAdmin = String(role || '').toLowerCase() === 'admin';
  const schoolId = getActiveSchoolId();

  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [parents, setParents] = useState([]);

  // Promote filters & target
  const [fromClassId, setFromClassId] = useState('');
  const [fromSectionId, setFromSectionId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [toClassId, setToClassId] = useState('');
  const [toSectionId, setToSectionId] = useState('');
  const [removeOldFolder, setRemoveOldFolder] = useState(true);
  const [promoting, setPromoting] = useState(false);

  // Reassign form
  const [reassignStudentId, setReassignStudentId] = useState('');
  const [reassignName, setReassignName] = useState('');
  const [reassignAdmId, setReassignAdmId] = useState('');
  const [reassignClassId, setReassignClassId] = useState('');
  const [reassignSectionId, setReassignSectionId] = useState('');
  const [reassignParentId, setReassignParentId] = useState('');
  const [reassignPassword, setReassignPassword] = useState('');
  const [keepOldFolder, setKeepOldFolder] = useState(false);
  const [savingReassign, setSavingReassign] = useState(false);

  async function loadData() {
    if (!isSchoolAdmin) return;
    if (!schoolId || schoolId <= 0) {
      setAlert({ type: 'danger', message: 'Please select a School first.' });
      return;
    }
    setLoading(true);
    try {
      const [manageData, onboardData] = await Promise.all([
        apiRequest(`student_manage.php?school_id=${encodeURIComponent(schoolId)}`),
        apiRequest(`onboard_student.php?school_id=${encodeURIComponent(schoolId)}`).catch(() => ({})),
      ]);
      const stList = Array.isArray(manageData.students) ? manageData.students : [];
      setStudents(stList);
      setClasses(Array.isArray(manageData.classes) ? manageData.classes : []);
      setSections(Array.isArray(manageData.sections) ? manageData.sections : []);
      setParents(Array.isArray(onboardData?.parents) ? onboardData.parents : []);
      setSelectedIds(new Set());

      if (reassignStudentId) {
        const refreshed = stList.find((s) => String(s.id) === String(reassignStudentId));
        if (refreshed) prefillStudent(refreshed);
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Unable to load student management data.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId, isSchoolAdmin]);

  const fromSections = useMemo(
    () => (fromClassId ? sections.filter((s) => String(s.class_id) === String(fromClassId)) : sections),
    [sections, fromClassId]
  );

  const toSections = useMemo(
    () => (toClassId ? sections.filter((s) => String(s.class_id) === String(toClassId)) : sections),
    [sections, toClassId]
  );

  const reassignSections = useMemo(
    () => (reassignClassId ? sections.filter((s) => String(s.class_id) === String(reassignClassId)) : sections),
    [sections, reassignClassId]
  );

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      if (fromClassId && String(s.class_id || '') !== String(fromClassId)) return false;
      if (fromSectionId && String(s.section_id || '') !== String(fromSectionId)) return false;
      if (q) {
        const hay = `${s.name || ''} ${s.adm_id || ''} ${s.parent_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, fromClassId, fromSectionId, searchTerm]);

  if (!isSchoolAdmin) {
    return (
      <div className="view-panel">
        <div className="empty-state">
          <div style={{ fontSize: 34, marginBottom: 8 }}>🔒</div>
          <h3>School Admin Only</h3>
          <p>Only the School Admin can promote or reassign students.</p>
          <button type="button" className="btn-back" style={{ marginTop: 12 }} onClick={() => switchAdminView('hub')}>
            &larr; Back to Hub
          </button>
        </div>
      </div>
    );
  }

  function prefillStudent(stu) {
    if (!stu) return;
    setReassignStudentId(String(stu.id));
    setReassignName(stu.name || '');
    setReassignAdmId(stu.adm_id || '');
    setReassignClassId(stu.class_id ? String(stu.class_id) : '');
    setReassignSectionId(stu.section_id ? String(stu.section_id) : '');
    setReassignParentId(stu.parent_id ? String(stu.parent_id) : '');
    setReassignPassword('');
  }

  function handleSelectReassignId(idStr) {
    setReassignStudentId(idStr);
    if (!idStr) {
      setReassignName('');
      setReassignAdmId('');
      setReassignClassId('');
      setReassignSectionId('');
      setReassignParentId('');
      setReassignPassword('');
      return;
    }
    const found = students.find((s) => String(s.id) === String(idStr));
    if (found) prefillStudent(found);
  }

  function toggleStudent(id) {
    const num = Number(id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  }

  function toggleSelectAll(checked) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredStudents.forEach((s) => {
        if (checked) next.add(Number(s.id));
        else next.delete(Number(s.id));
      });
      return next;
    });
  }

  const allFilteredSelected =
    filteredStudents.length > 0 && filteredStudents.every((s) => selectedIds.has(Number(s.id)));

  async function handlePromoteSubmit() {
    if (!schoolId || schoolId <= 0) {
      setAlert({ type: 'danger', message: 'Please select a School first.' });
      return;
    }
    const ids = Array.from(selectedIds);
    if (ids.length === 0) {
      setAlert({ type: 'danger', message: 'Select at least one student from the roster table to promote.' });
      return;
    }
    if (!toClassId) {
      setAlert({ type: 'danger', message: 'Please choose a Target Class.' });
      return;
    }
    if (!toSectionId) {
      setAlert({ type: 'danger', message: 'Please choose a Target Section.' });
      return;
    }

    setPromoting(true);
    setAlert(null);
    try {
      const data = await apiRequest('student_manage.php?action=promote', {
        method: 'POST',
        body: {
          school_id: schoolId,
          student_ids: ids,
          to_class_id: parseInt(toClassId, 10),
          to_section_id: parseInt(toSectionId, 10),
          remove_old_class_folder: removeOldFolder,
        },
      });
      setAlert({
        type: 'success',
        message: data.message || `Promoted ${data.promoted_count || ids.length} student(s).`,
      });
      await loadData();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to promote students.' });
    } finally {
      setPromoting(false);
    }
  }

  async function handleReassignSubmit(e) {
    e.preventDefault();
    if (!reassignStudentId) {
      setAlert({ type: 'danger', message: 'Please select a student to reassign.' });
      return;
    }
    if (!reassignClassId || !reassignSectionId) {
      setAlert({ type: 'danger', message: 'Please select both Correct Class and Correct Section.' });
      return;
    }

    const payload = {
      student_id: parseInt(reassignStudentId, 10),
      name: reassignName.trim(),
      adm_id: reassignAdmId.trim(),
      class_id: parseInt(reassignClassId, 10),
      section_id: parseInt(reassignSectionId, 10),
      keep_old_class_folder: keepOldFolder,
    };
    if (reassignParentId) payload.parent_id = parseInt(reassignParentId, 10);
    if (reassignPassword.trim()) payload.password = reassignPassword.trim();

    setSavingReassign(true);
    setAlert(null);
    try {
      const data = await apiRequest('student_manage.php', {
        method: 'PUT',
        body: payload,
      });
      setAlert({ type: 'success', message: data.message || 'Student reassigned successfully!' });
      await loadData();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to reassign student.' });
    } finally {
      setSavingReassign(false);
    }
  }

  return (
    <div className="view-panel">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 18,
        }}
      >
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>
            🎒 Promote &amp; Reassign Students
          </h1>
          <p className="page-subtitle" style={{ marginTop: 4 }}>
            Promote students to the next class/section or correct mistaken onboarding records (School Admin only).
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            style={{
              background: '#eef2ff',
              color: '#4338ca',
              padding: '6px 12px',
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            🏫 {getActiveSchoolName()}
          </span>
          <button type="button" className="btn-back" onClick={loadData} disabled={loading}>
            🔄 Refresh
          </button>
          <button type="button" className="btn-back" onClick={() => switchAdminView('hub')}>
            &larr; Back to Hub
          </button>
        </div>
      </div>

      <StatusAlert alert={alert} />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
          gap: 20,
          alignItems: 'start',
          marginTop: 12,
        }}
      >
        {/* LEFT CARD: PROMOTE STUDENTS */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: 20,
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 17, color: '#1e293b' }}>🚀 Promote Students</h3>
            <span
              style={{
                background: '#dbeafe',
                color: '#1d4ed8',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {selectedIds.size} selected
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Filter Current Class</label>
              <select
                value={fromClassId}
                onChange={(e) => {
                  setFromClassId(e.target.value);
                  setFromSectionId('');
                }}
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.class || `Class #${c.id}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Filter Current Section</label>
              <select value={fromSectionId} onChange={(e) => setFromSectionId(e.target.value)}>
                <option value="">All Sections</option>
                {fromSections.map((sec) => (
                  <option key={sec.section_id} value={sec.section_id}>
                    {!fromClassId && sec.class ? `${sec.class} - ` : ''}Section {sec.name} ({sec.student_strength ?? 0})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row" style={{ marginBottom: 12 }}>
            <input
              type="text"
              placeholder="Search by student name, Admission ID, or parent..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div
            style={{
              maxHeight: 280,
              overflow: 'auto',
              border: '1px solid var(--border)',
              borderRadius: 10,
              marginBottom: 14,
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead style={{ background: '#f8fafc', position: 'sticky', top: 0, zIndex: 1 }}>
                <tr>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #e2e8f0', width: 34 }}>
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={(e) => toggleSelectAll(e.target.checked)}
                      title="Select all filtered students"
                      style={{ width: 'auto', margin: 0 }}
                    />
                  </th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Adm ID</th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>Student</th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                    Class / Sec
                  </th>
                  <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid #e2e8f0' }}>Fix</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 14, textAlign: 'center', color: 'var(--muted)' }}>
                      Loading students...
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 14, textAlign: 'center', color: 'var(--muted)' }}>
                      No matching students found.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => (
                    <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px 10px' }}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(Number(s.id))}
                          onChange={() => toggleStudent(s.id)}
                          style={{ width: 'auto', margin: 0 }}
                        />
                      </td>
                      <td style={{ padding: '8px 10px', fontWeight: 700, color: '#4f46e5' }}>
                        {s.adm_id || `#${s.id}`}
                      </td>
                      <td style={{ padding: '8px 10px' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{s.name || 'Student'}</div>
                        {s.parent_name && (
                          <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>Parent: {s.parent_name}</div>
                        )}
                      </td>
                      <td style={{ padding: '8px 10px' }}>
                        <span
                          style={{
                            background: '#f1f5f9',
                            color: '#334155',
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          {s.class_name || 'Unassigned'}
                          {s.section_name ? ` · Sec ${s.section_name}` : ''}
                        </span>
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => prefillStudent(s)}
                          style={{
                            padding: '4px 9px',
                            border: '1px solid #cbd5e1',
                            borderRadius: 6,
                            background: '#ffffff',
                            color: '#0f172a',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          ✏️ Reassign
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div
            style={{
              background: '#f8fafc',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: 12,
              marginBottom: 12,
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
              <div className="form-row" style={{ marginBottom: 0 }}>
                <label>Promote To Class *</label>
                <select
                  value={toClassId}
                  onChange={(e) => {
                    setToClassId(e.target.value);
                    setToSectionId('');
                  }}
                >
                  <option value="">Select Target Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.class || `Class #${c.id}`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-row" style={{ marginBottom: 0 }}>
                <label>Target Section *</label>
                <select value={toSectionId} onChange={(e) => setToSectionId(e.target.value)}>
                  <option value="">Select Target Section</option>
                  {toSections.map((sec) => (
                    <option key={sec.section_id} value={sec.section_id}>
                      {!toClassId && sec.class ? `${sec.class} - ` : ''}Section {sec.name} ({sec.student_strength ?? 0})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#334155', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={removeOldFolder}
                onChange={(e) => setRemoveOldFolder(e.target.checked)}
                style={{ width: 'auto', margin: 0 }}
              />
              <span>Remove old class folder access after promotion (keeps extra courses)</span>
            </label>
          </div>

          <button
            type="button"
            disabled={promoting}
            onClick={handlePromoteSubmit}
            style={{
              width: '100%',
              padding: '10px 16px',
              border: 'none',
              borderRadius: 10,
              background: '#4f46e5',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: 14,
              cursor: promoting ? 'not-allowed' : 'pointer',
              opacity: promoting ? 0.7 : 1,
            }}
          >
            {promoting ? 'Promoting...' : '🚀 Promote Selected Student(s)'}
          </button>
        </div>

        {/* RIGHT CARD: REASSIGN STUDENT */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: 20,
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <h3 style={{ margin: '0 0 4px', fontSize: 17, color: '#1e293b' }}>
            ✏️ Reassign Student (Fix Wrong Onboarding)
          </h3>
          <p style={{ margin: '0 0 14px', fontSize: 12.5, color: 'var(--muted)' }}>
            Select a student below or click <strong>Reassign</strong> on any row to correct their class, section, name,
            admission ID, parent, or password.
          </p>

          <form onSubmit={handleReassignSubmit}>
            <div className="form-row">
              <label>Select Student *</label>
              <select value={reassignStudentId} onChange={(e) => handleSelectReassignId(e.target.value)} required>
                <option value="">-- Choose a student --</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.adm_id ? `[${s.adm_id}] ` : ''}
                    {s.name || `Student #${s.id}`}
                    {s.class_name ? ` (${s.class_name}${s.section_name ? ` - Sec ${s.section_name}` : ''})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="form-row">
                <label>Student Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={reassignName}
                  onChange={(e) => setReassignName(e.target.value)}
                />
              </div>
              <div className="form-row">
                <label>Admission ID *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SCHS001"
                  value={reassignAdmId}
                  onChange={(e) => setReassignAdmId(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="form-row">
                <label>Correct Class *</label>
                <select
                  required
                  value={reassignClassId}
                  onChange={(e) => {
                    setReassignClassId(e.target.value);
                    setReassignSectionId('');
                  }}
                >
                  <option value="">Select Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.class || `Class #${c.id}`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label>Correct Section *</label>
                <select required value={reassignSectionId} onChange={(e) => setReassignSectionId(e.target.value)}>
                  <option value="">Select Section</option>
                  {reassignSections.map((sec) => (
                    <option key={sec.section_id} value={sec.section_id}>
                      Section {sec.name} ({sec.student_strength ?? 0})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="form-row">
                <label>Parent Account</label>
                <select value={reassignParentId} onChange={(e) => setReassignParentId(e.target.value)}>
                  <option value="">Keep Current Parent</option>
                  {parents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || `Parent #${p.id}`}
                      {p.mobile_no ? ` (${p.mobile_no})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label>Reset Password (Optional)</label>
                <input
                  type="password"
                  placeholder="Leave blank to keep existing"
                  value={reassignPassword}
                  onChange={(e) => setReassignPassword(e.target.value)}
                />
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12.5,
                color: '#334155',
                marginBottom: 14,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={keepOldFolder}
                onChange={(e) => setKeepOldFolder(e.target.checked)}
                style={{ width: 'auto', margin: 0 }}
              />
              <span>Keep old class folder access (unchecked cleans up mistaken class folder)</span>
            </label>

            <button
              type="submit"
              disabled={savingReassign}
              style={{
                width: '100%',
                padding: '10px 16px',
                border: 'none',
                borderRadius: 10,
                background: '#059669',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: 14,
                cursor: savingReassign ? 'not-allowed' : 'pointer',
                opacity: savingReassign ? 0.7 : 1,
              }}
            >
              {savingReassign ? 'Saving reassignment...' : '✅ Save Reassignment'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
