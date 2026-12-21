import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../utils/api';
import StatusAlert from './StatusAlert';
import EditTeacherModal from './modals/EditTeacherModal';

export default function PeopleDirectory({
  schoolId = 0,
  isSuperadmin = false,
  schools = [],
  initialTab = 'teachers',
}) {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const [filterSchoolId, setFilterSchoolId] = useState(0);
  const [teachers, setTeachers] = useState([]);
  const [exitedTeachers, setExitedTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [students, setStudents] = useState([]);
  const [tcStudents, setTcStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [alert, setAlert] = useState(null);

  const effectiveSchoolId = isSuperadmin ? Number(filterSchoolId || 0) : Number(schoolId || 0);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    try {
      const sQs = effectiveSchoolId > 0 ? `?include_exited=1&school_id=${effectiveSchoolId}` : '?include_exited=1';
      const tQs = effectiveSchoolId > 0 ? `?include_exited=1&school_id=${effectiveSchoolId}` : '?include_exited=1';
      const [tData, sData] = await Promise.all([
        apiRequest(`onboard_teacher.php${tQs}`),
        apiRequest(`onboard_student.php${sQs}`),
      ]);
      const allTeachers = Array.isArray(tData.teachers) ? tData.teachers : [];
      setSubjects(Array.isArray(tData.subjects) ? tData.subjects : []);
      setTeachers(allTeachers.filter((t) => !t.exit_date));
      setExitedTeachers(allTeachers.filter((t) => Boolean(t.exit_date)));
      const allStudents = Array.isArray(sData.students) ? sData.students : [];
      setStudents(allStudents.filter((st) => !st.tc_date));
      setTcStudents(allStudents.filter((st) => Boolean(st.tc_date)));
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to load directory.' });
    } finally {
      setLoading(false);
    }
  }, [effectiveSchoolId]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  async function handleResetPassword(teacher) {
    const newPass = window.prompt(
      `Enter new password for teacher "${teacher.name}" (leave blank to cancel):`
    );
    if (!newPass || !newPass.trim()) return;
    setBusyId(teacher.id);
    setAlert(null);
    try {
      const data = await apiRequest('onboard_teacher.php', {
        method: 'PUT',
        body: { teacher_id: teacher.id, new_password: newPass.trim() },
      });
      setAlert({ type: 'success', message: data.message || `Password updated for "${teacher.name}".` });
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not reset teacher password.' });
    } finally {
      setBusyId(null);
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
    setBusyId(teacher.id);
    setAlert(null);
    try {
      const data = await apiRequest(`onboard_teacher.php?teacher_id=${teacher.id}`, {
        method: 'DELETE',
      });
      setAlert({ type: 'success', message: data.message || `Teacher "${teacher.name}" offboarded.` });
      await loadDirectory();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not offboard teacher.' });
    } finally {
      setBusyId(null);
    }
  }

  async function handleReviewResignation(teacher, decision) {
    const note =
      decision === 'approved'
        ? `Approve resignation for "${teacher.name}"? Their login will be blocked and exit_date will be set to today.`
        : `Reject resignation request for "${teacher.name}"?`;
    if (!window.confirm(note)) return;
    const reviewNote = window.prompt('Optional admin note (leave blank to skip):') || '';
    setBusyId(teacher.id);
    setAlert(null);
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
      await loadDirectory();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not review resignation request.' });
    } finally {
      setBusyId(null);
    }
  }

  async function handleIssueTc(student) {
    const reason = window.prompt(
      `Reason for "${student.name}" leaving (e.g. New School, Completion of 10th, Relocation):`
    );
    if (reason === null) return;
    if (
      !window.confirm(
        `Issue TC / offboard "${student.name}"? Their login will be blocked and TC date will be set to today.`
      )
    ) {
      return;
    }
    setBusyId(`s_${student.id}`);
    setAlert(null);
    try {
      const data = await apiRequest('onboard_student.php?action=issue_tc', {
        method: 'POST',
        body: {
          student_id: student.id,
          leaving_reason: reason.trim() || 'Transferred / Offboarded',
        },
      });
      setAlert({ type: 'success', message: data.message });
      await loadDirectory();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not issue TC.' });
    } finally {
      setBusyId(null);
    }
  }

  const tColSpan = isSuperadmin ? 6 : 5;
  const sColSpan = isSuperadmin ? 6 : 5;
  const eColSpan = isSuperadmin ? 7 : 6;
  const tcColSpan = isSuperadmin ? 7 : 6;
  const pendingCount = teachers.filter((t) => t.resignation_status === 'pending' && !t.exit_date).length;

  return (
    <div style={{ marginTop: 26 }}>
      <StatusAlert alert={alert} />
      <div className="table-container" style={{ marginTop: 0 }}>
        <div className="table-header-box" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h4 style={{ margin: 0 }}>👥 Teachers &amp; Students Directory</h4>
            <div style={{ display: 'inline-flex', gap: 4, background: '#f1f5f9', padding: 3, borderRadius: 8 }}>
              <button
                type="button"
                onClick={() => setTab('teachers')}
                style={{
                  padding: '4px 10px',
                  border: 'none',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: tab === 'teachers' ? '#0f172a' : 'transparent',
                  color: tab === 'teachers' ? '#fff' : '#475569',
                }}
              >
                Teachers ({teachers.length})
                {pendingCount > 0 ? ` · ${pendingCount} Pending` : ''}
              </button>
              <button
                type="button"
                onClick={() => setTab('students')}
                style={{
                  padding: '4px 10px',
                  border: 'none',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: tab === 'students' ? '#0f172a' : 'transparent',
                  color: tab === 'students' ? '#fff' : '#475569',
                }}
              >
                Students ({students.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('exited')}
                style={{
                  padding: '4px 10px',
                  border: 'none',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: tab === 'exited' ? '#0f172a' : 'transparent',
                  color: tab === 'exited' ? '#fff' : '#475569',
                }}
              >
                Exited / Offboarded ({exitedTeachers.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('tc')}
                style={{
                  padding: '4px 10px',
                  border: 'none',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: tab === 'tc' ? '#0f172a' : 'transparent',
                  color: tab === 'tc' ? '#fff' : '#475569',
                }}
              >
                Exited / TC Students ({tcStudents.length})
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {isSuperadmin && (
              <select
                value={filterSchoolId}
                onChange={(e) => setFilterSchoolId(Number(e.target.value))}
                style={{ padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 12 }}
              >
                <option value={0}>All Schools</option>
                {schools.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.school_name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              className="btn-back"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={loadDirectory}
              disabled={loading}
            >
              {loading ? 'Loading...' : '↻ Refresh'}
            </button>
          </div>
        </div>

        <div className="table-scroll">
          {tab === 'teachers' ? (
            <table>
              <thead>
                <tr>
                  <th>Staff Code</th>
                  <th>Name</th>
                  {isSuperadmin && <th>School</th>}
                  <th>Mobile</th>
                  <th>Subject &amp; Qualification</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && teachers.length === 0 ? (
                  <tr>
                    <td colSpan={tColSpan} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                      Loading teachers...
                    </td>
                  </tr>
                ) : teachers.length === 0 ? (
                  <tr>
                    <td colSpan={tColSpan} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                      No active teachers found.
                    </td>
                  </tr>
                ) : (
                  teachers.map((t) => {
                    const isPending = t.resignation_status === 'pending' && !t.exit_date;
                    return (
                      <tr key={t.id}>
                        <td>
                          <span style={{ fontWeight: 700, color: '#059669' }}>{t.sct_id || `#${t.id}`}</span>
                        </td>
                        <td>
                          <strong>{t.name}</strong>
                          {isPending && (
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
                        {isSuperadmin && <td>{t.school_name || `School #${t.school_id}`}</td>}
                        <td>
                          <code>{t.mobile_no}</code>
                        </td>
                        <td>
                          <span
                            style={{
                              background: '#ecfdf5',
                              color: '#047857',
                              padding: '2px 8px',
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 700,
                            }}
                          >
                            {t.subject_name || 'Subject'}
                            {t.qualification ? ` · ${t.qualification}` : ''}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {isPending && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === t.id}
                                onClick={() => handleReviewResignation(t, 'approved')}
                                style={{
                                  padding: '4px 8px',
                                  fontSize: 11.5,
                                  background: '#ecfdf5',
                                  color: '#059669',
                                  border: '1px solid #a7f3d0',
                                  borderRadius: 7,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  marginRight: 4,
                                }}
                              >
                                ✅ Approve
                              </button>
                              <button
                                type="button"
                                disabled={busyId === t.id}
                                onClick={() => handleReviewResignation(t, 'rejected')}
                                style={{
                                  padding: '4px 8px',
                                  fontSize: 11.5,
                                  background: '#fffbeb',
                                  color: '#b45309',
                                  border: '1px solid #fde68a',
                                  borderRadius: 7,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  marginRight: 4,
                                }}
                              >
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => setEditingTeacher(t)}
                            style={{
                              padding: '4px 9px',
                              fontSize: 11.5,
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              border: '1px solid #bfdbfe',
                              borderRadius: 7,
                              fontWeight: 600,
                              cursor: 'pointer',
                              marginRight: 4,
                            }}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleResetPassword(t)}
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
                            🔑 Reset Pass
                          </button>
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleOffboardTeacher(t)}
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
                    );
                  })
                )}
              </tbody>
            </table>
          ) : tab === 'students' ? (
            <table>
              <thead>
                <tr>
                  <th>Adm ID</th>
                  <th>Name</th>
                  {isSuperadmin && <th>School</th>}
                  <th>Class &amp; Section</th>
                  <th>Parent Contact</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && students.length === 0 ? (
                  <tr>
                    <td colSpan={sColSpan} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                      Loading students...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={sColSpan} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                      No students found.
                    </td>
                  </tr>
                ) : (
                  students.map((st) => (
                    <tr key={st.id}>
                      <td>
                        <span style={{ fontWeight: 700, color: '#4f46e5' }}>{st.adm_id || `#${st.id}`}</span>
                      </td>
                      <td>
                        <strong>{st.name}</strong>
                      </td>
                      {isSuperadmin && <td>{st.school_name || `School #${st.school_id}`}</td>}
                      <td>
                        <span
                          style={{
                            background: '#eef2ff',
                            color: '#4338ca',
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 11.5,
                            fontWeight: 700,
                          }}
                        >
                          {st.class_name || `Class #${st.class_id}`}
                          {st.section_name ? ` · Sec ${st.section_name}` : ''}
                        </span>
                      </td>
                      <td style={{ fontSize: 12.5, color: '#334155' }}>
                        {st.parent_name
                          ? `${st.parent_name}${st.parent_mobile ? ` · ${st.parent_mobile}` : ''}`
                          : st.parent_mobile || '—'}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          disabled={busyId === `s_${st.id}`}
                          onClick={() => handleIssueTc(st)}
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
                          Offboard / TC
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : tab === 'exited' ? (
            <table>
              <thead>
                <tr>
                  <th>Staff Code</th>
                  <th>Name</th>
                  {isSuperadmin && <th>School</th>}
                  <th>Mobile</th>
                  <th>Subject &amp; Qualification</th>
                  <th>Status</th>
                  <th>Exit Date</th>
                </tr>
              </thead>
              <tbody>
                {loading && exitedTeachers.length === 0 ? (
                  <tr>
                    <td colSpan={eColSpan} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                      Loading exited teachers...
                    </td>
                  </tr>
                ) : exitedTeachers.length === 0 ? (
                  <tr>
                    <td colSpan={eColSpan} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                      No resigned or offboarded teachers.
                    </td>
                  </tr>
                ) : (
                  exitedTeachers.map((t) => {
                    const isResigned = t.exit_type === 'resigned' || t.resignation_status === 'approved';
                    return (
                      <tr key={t.id} style={{ opacity: 0.86 }}>
                        <td>
                          <span style={{ fontWeight: 700, color: '#64748b' }}>{t.sct_id || `#${t.id}`}</span>
                        </td>
                        <td>
                          <strong>{t.name}</strong>
                        </td>
                        {isSuperadmin && <td>{t.school_name || `School #${t.school_id}`}</td>}
                        <td>
                          <code>{t.mobile_no}</code>
                        </td>
                        <td>
                          <span
                            style={{
                              background: '#f1f5f9',
                              color: '#334155',
                              padding: '2px 8px',
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 700,
                            }}
                          >
                            {t.subject_name || 'Subject'}
                            {t.qualification ? ` · ${t.qualification}` : ''}
                          </span>
                        </td>
                        <td>
                          {isResigned ? (
                            <span
                              title={t.resignation_reason || 'Resignation approved'}
                              style={{
                                background: '#fef3c7',
                                color: '#92400e',
                                border: '1px solid #fde68a',
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              Resigned
                            </span>
                          ) : (
                            <span
                              style={{
                                background: '#fef2f2',
                                color: '#dc2626',
                                border: '1px solid #fecaca',
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              Offboarded
                            </span>
                          )}
                        </td>
                        <td>
                          <code>{t.exit_date || '—'}</code>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Adm ID</th>
                  <th>Name</th>
                  {isSuperadmin && <th>School</th>}
                  <th>Join Date</th>
                  <th>Classes Studied</th>
                  <th>TC Date</th>
                  <th>Reason for Leaving</th>
                </tr>
              </thead>
              <tbody>
                {loading && tcStudents.length === 0 ? (
                  <tr>
                    <td colSpan={tcColSpan} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                      Loading TC students...
                    </td>
                  </tr>
                ) : tcStudents.length === 0 ? (
                  <tr>
                    <td colSpan={tcColSpan} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                      No exited / TC students found.
                    </td>
                  </tr>
                ) : (
                  tcStudents.map((st) => {
                    const joinedLbl = st.joined_class_name || st.class_name || '—';
                    const tillLbl = st.studied_till_class_name || st.class_name || '—';
                    const classesStudied =
                      joinedLbl !== '—' && tillLbl !== '—' && joinedLbl !== tillLbl
                        ? `${joinedLbl} → ${tillLbl}`
                        : tillLbl !== '—'
                          ? tillLbl
                          : joinedLbl;
                    return (
                      <tr key={st.id} style={{ opacity: 0.9 }}>
                        <td>
                          <span style={{ fontWeight: 700, color: '#64748b' }}>{st.adm_id || `#${st.id}`}</span>
                        </td>
                        <td>
                          <strong>{st.name}</strong>
                        </td>
                        {isSuperadmin && <td>{st.school_name || `School #${st.school_id}`}</td>}
                        <td>
                          <code>{st.join_date || '—'}</code>
                        </td>
                        <td>
                          <span
                            style={{
                              background: '#eef2ff',
                              color: '#4338ca',
                              padding: '2px 8px',
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 700,
                            }}
                          >
                            {classesStudied}
                          </span>
                        </td>
                        <td>
                          <code>{st.tc_date || '—'}</code>
                        </td>
                        <td style={{ fontSize: 12.5, color: '#334155' }}>{st.leaving_reason || '—'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <EditTeacherModal
        teacher={editingTeacher}
        subjects={subjects}
        onClose={() => setEditingTeacher(null)}
        onSaved={(msg) => {
          setAlert({ type: 'success', message: msg });
          loadDirectory();
        }}
      />
    </div>
  );
}
