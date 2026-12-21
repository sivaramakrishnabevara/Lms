import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../utils/api';
import StatusAlert from '../StatusAlert';

export default function EditTeacherModal({ teacher, subjects = [], onClose, onSaved }) {
  const [name, setName] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [sctId, setSctId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [qualification, setQualification] = useState('');
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    if (!teacher) return;
    setName(teacher.name || '');
    setMobileNo(teacher.mobile_no || '');
    setSctId(teacher.sct_id || '');
    setSubjectId(teacher.subject_id ? String(teacher.subject_id) : '');
    setQualification(teacher.qualification || '');
    setAlert(null);
  }, [teacher]);

  if (!teacher) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setAlert(null);
    try {
      const data = await apiRequest('onboard_teacher.php?action=update', {
        method: 'POST',
        body: {
          teacher_id: teacher.id,
          name: name.trim(),
          mobile_no: mobileNo.trim(),
          sct_id: sctId.trim(),
          subject_id: Number(subjectId || 0),
          qualification: qualification.trim(),
        },
      });
      if (typeof onSaved === 'function') onSaved(data.message || 'Teacher updated successfully.');
      onClose();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not update teacher details.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog-box" style={{ maxWidth: 480, width: '94%' }}>
        <div className="modal-dialog-header">
          <h3 style={{ margin: 0 }}>✏️ Edit Teacher Details</h3>
          <button type="button" className="modal-dialog-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <StatusAlert alert={alert} />

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="editTeaName">Full Name</label>
            <input
              id="editTeaName"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="form-row">
            <label htmlFor="editTeaMobile">Mobile Number (Login ID)</label>
            <input
              id="editTeaMobile"
              type="text"
              required
              value={mobileNo}
              onChange={(e) => setMobileNo(e.target.value)}
            />
          </div>
          <div className="form-row">
            <label htmlFor="editTeaSctId">Staff Code (sct_id)</label>
            <input
              id="editTeaSctId"
              type="text"
              value={sctId}
              onChange={(e) => setSctId(e.target.value)}
            />
          </div>
          <div className="form-row">
            <label htmlFor="editTeaSubject">Subject</label>
            <select
              id="editTeaSubject"
              required
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
            >
              <option value="">Select Subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject}
                </option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="editTeaQual">Qualification</label>
            <input
              id="editTeaQual"
              type="text"
              placeholder="e.g. M.Sc., B.Ed."
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
            <button type="button" className="btn-back" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-submit-action"
              disabled={saving}
              style={{ width: 'auto', marginTop: 0, padding: '9px 18px' }}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
