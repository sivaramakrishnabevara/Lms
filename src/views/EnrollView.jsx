import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

export default function EnrollView() {
  const { getActiveSchoolId, getSchoolFilterQuerySuffix } = useAuth();
  const sid = getActiveSchoolId();
  const qs = sid > 0 ? `&school_id=${sid}` : '';

  const [students, setStudents] = useState([]);
  const [folders, setFolders] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [manualStudentId, setManualStudentId] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadStudentsAndFolders() {
    try {
      const stuData = await apiRequest(`index.php?action=list_students${qs}`);
      setStudents(Array.isArray(stuData.students) ? stuData.students : []);
    } catch {
      setStudents([]);
    }
    try {
      const fData = await apiRequest(`index.php?action=list_all_folders&root_only=1${getSchoolFilterQuerySuffix()}`);
      setFolders(Array.isArray(fData.folders) ? fData.folders : []);
    } catch {
      setFolders([]);
    }
  }

  async function loadEnrollments() {
    try {
      const data = await apiRequest(`index.php?action=list_enrollments${qs}`);
      setEnrollments(Array.isArray(data.enrollments) ? data.enrollments : []);
    } catch {
      setEnrollments([]);
    }
  }

  useEffect(() => {
    loadStudentsAndFolders();
    loadEnrollments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sid]);

  async function handleSubmit(e) {
    e.preventDefault();
    setAlert(null);
    const studentId =
      selectedStudent === '__manual__' ? parseInt(manualStudentId || '0', 10) : parseInt(selectedStudent || '0', 10);
    const folderId = parseInt(selectedFolder || '0', 10);

    if (!studentId || studentId <= 0 || !folderId || folderId <= 0) {
      setAlert({ type: 'danger', message: 'Please select both a valid student and a folder.' });
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('index.php?action=Student_access', {
        method: 'POST',
        body: { student_id: studentId, folder_id: folderId },
      });
      setAlert({ type: 'success', message: data.message || 'Folder access successfully granted to student!' });
      setSelectedStudent('');
      setManualStudentId('');
      setSelectedFolder('');
      await loadEnrollments();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to enroll student' });
    } finally {
      setSubmitting(false);
    }
  }

  const q = searchQuery.toLowerCase().trim();
  const filteredStudents = !q
    ? students
    : students.filter((s) => {
        const id = String(s.id || '');
        const adm = String(s.adm_id || '');
        const name = (s.name || '').toLowerCase();
        const phone = (s.phone || '').toLowerCase();
        const pName = (s.parent_name || '').toLowerCase();
        const cls = String(s.class_name || s.class_id || '').toLowerCase();
        return id.includes(q) || adm.includes(q) || name.includes(q) || phone.includes(q) || pName.includes(q) || cls.includes(q);
      });

  return (
    <div className="view-panel">
      <div className="form-card-container">
        <div className="form-card-header">
          <h2>🔑 Enroll Student to Course / Folder</h2>
          <p>Grant a student access to a parent course folder. All subfolders and videos inside will be accessible to this student.</p>
        </div>

        <StatusAlert alert={alert} />

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="enrollStudentSelect">Select Student</label>
            <select
              id="enrollStudentSelect"
              required
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
            >
              <option value="">-- Choose a Student --</option>
              {students.map((s) => {
                const classText = s.class_name ? ` (Class: ${s.class_name})` : s.class_id ? ` (Class ID: ${s.class_id})` : '';
                const admText = s.adm_id ? `Adm #${s.adm_id}` : `ID #${s.id}`;
                return (
                  <option key={s.id} value={String(s.id)}>
                    {`${admText} - ${s.name || 'Unnamed'}${s.phone ? ` | Parent: ${s.phone}` : ''}${classText}`}
                  </option>
                );
              })}
              <option value="__manual__">✏️ Enter Student ID manually...</option>
            </select>
          </div>

          {selectedStudent === '__manual__' && (
            <div className="form-row">
              <label htmlFor="enrollStudentIdManual">Or Enter Student ID Directly</label>
              <input
                type="number"
                id="enrollStudentIdManual"
                placeholder="e.g. 1"
                min="1"
                required
                value={manualStudentId}
                onChange={(e) => setManualStudentId(e.target.value)}
              />
            </div>
          )}

          <div className="form-row">
            <label htmlFor="enrollFolderSelect">Select Course / Folder to Grant Access</label>
            <select
              id="enrollFolderSelect"
              required
              value={selectedFolder}
              onChange={(e) => setSelectedFolder(e.target.value)}
            >
              <option value="">-- Choose Course Folder --</option>
              {folders.map((f) => (
                <option key={f.folder_id} value={String(f.folder_id)}>
                  📁 {f.full_path ? String(f.full_path).split('/').map((s) => s.trim()).join(' / ') : f.folder_name}
                  {f.teacher_name ? ` (👨‍🏫 ${f.teacher_name})` : ''}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn-submit-action" disabled={submitting}>
            <span>✓</span> {submitting ? 'Enrolling student...' : 'Grant Access & Enroll'}
          </button>
        </form>

        <div className="table-container">
          <div className="table-header-box">
            <h4>Active Student Enrollments</h4>
            <button type="button" className="btn-back" style={{ padding: '4px 10px', fontSize: 12 }} onClick={loadEnrollments}>
              ↻ Refresh List
            </button>
          </div>
          <div className="table-scroll">
            <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Phone</th>
                <th>Granted Folder</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                    No active enrollments recorded yet.
                  </td>
                </tr>
              ) : (
                enrollments.map((item, idx) => (
                  <tr key={`${item.student_id}-${item.folder_id}-${idx}`}>
                    <td>
                      <strong>{item.student_name || 'Student'}</strong> (
                      {item.adm_id ? `Adm #${item.adm_id}` : `ID #${item.student_id}`})
                    </td>
                    <td>{item.phone || '-'}</td>
                    <td>
                      <span
                        style={{
                          background: '#eff6ff',
                          color: '#1d4ed8',
                          padding: '4px 10px',
                          borderRadius: 6,
                          fontWeight: 600,
                        }}
                      >
                        📁 {item.folder_name} (ID: {item.folder_id})
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            </table>
          </div>
        </div>

        <div className="table-container" style={{ marginTop: 28 }}>
          <div className="table-header-box">
            <h4>📋 Registered Students (This School)</h4>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Filter by Name, Adm ID, Phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  padding: '6px 10px',
                  fontSize: 12.5,
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  width: 230,
                  background: '#fff',
                }}
              />
              <button
                type="button"
                className="btn-back"
                style={{ padding: '5px 10px', fontSize: 12 }}
                onClick={loadStudentsAndFolders}
              >
                ↻ Refresh
              </button>
            </div>
          </div>
          <div className="table-scroll">
            <table>
            <thead>
              <tr>
                <th style={{ width: 110 }}>Adm ID</th>
                <th>Student Name</th>
                <th>Parent / Mobile</th>
                <th>Class</th>
                <th style={{ textAlign: 'right' }}>Quick Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: 16 }}>
                    No registered students found for this school.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                        {s.adm_id ? `#${s.adm_id}` : `#${s.id}`}
                      </span>
                      <br />
                      <small style={{ color: 'var(--muted)' }}>ID: {s.id}</small>
                    </td>
                    <td>
                      <strong>{s.name || 'Unnamed'}</strong>
                    </td>
                    <td>
                      {s.parent_name || s.phone ? (
                        <>
                          <strong>{s.parent_name || 'Parent'}</strong>
                          <br />
                          <small>
                            <code>{s.phone || '-'}</code>
                          </small>
                        </>
                      ) : (
                        <span style={{ color: 'var(--muted)' }}>None</span>
                      )}
                    </td>
                    <td>
                      <span
                        style={{
                          background: '#e2e8f0',
                          color: '#334155',
                          padding: '2px 8px',
                          borderRadius: 4,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {s.class_name ? `Class ${s.class_name}` : s.class_id ? `Class ${s.class_id}` : '-'}
                        {s.section_name ? ` · Sec ${s.section_name}` : ''}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        style={{
                          padding: '4px 10px',
                          fontSize: 12,
                          background: '#e0e7ff',
                          color: '#3730a3',
                          border: '1px solid #c7d2fe',
                          borderRadius: 6,
                          cursor: 'pointer',
                        }}
                        onClick={() => setSelectedStudent(String(s.id))}
                      >
                        ➕ Select to Enroll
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
    </div>
  );
}
