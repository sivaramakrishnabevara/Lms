import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';
import PeopleDirectory from '../components/PeopleDirectory';

export default function AdminHubView() {
  const {
    role,
    user,
    activeSchool,
    isAdminLike,
    getActiveSchoolId,
    getActiveSchoolName,
    switchAdminView,
    pendingApprovalsCount,
    loadPendingApprovalsBadge,
    updateSuperadminContentPrefInState,
  } = useAuth();

  const sid = getActiveSchoolId();
  const initialEnabled = activeSchool
    ? Number(activeSchool.include_superadmin_content ?? 1) === 1
    : Number(user?.include_superadmin_content ?? 1) === 1;

  const [prefEnabled, setPrefEnabled] = useState(initialEnabled);
  const [prefBusy, setPrefBusy] = useState(false);
  const [prefAlert, setPrefAlert] = useState(null);

  useEffect(() => {
    setPrefAlert(null);
    loadPendingApprovalsBadge();
    if (!isAdminLike || sid <= 0) return;
    let cancelled = false;
    apiRequest(`school_onboard.php?school_id=${sid}`)
      .then((data) => {
        if (!cancelled && data.school) {
          const enabled = Number(data.school.include_superadmin_content ?? 1) === 1;
          setPrefEnabled(enabled);
          updateSuperadminContentPrefInState(sid, enabled);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sid, role]);

  async function handleToggle(checked) {
    if (!sid || sid <= 0) return;
    setPrefBusy(true);
    setPrefAlert(null);
    try {
      const data = await apiRequest('school_onboard.php', {
        method: 'PUT',
        body: { school_id: sid, include_superadmin_content: checked ? 1 : 0 },
      });
      const enabled = Number(data.include_superadmin_content ?? (checked ? 1 : 0)) === 1;
      setPrefEnabled(enabled);
      updateSuperadminContentPrefInState(sid, enabled);
      setPrefAlert({ type: 'success', message: data.message || 'Preference saved.' });
    } catch (err) {
      setPrefAlert({ type: 'danger', message: err.message });
    } finally {
      setPrefBusy(false);
    }
  }

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">Admin Management Hub</h1>
          <p className="page-subtitle">
            Manage courses, classes, timetables, student enrollments, and faculty in {getActiveSchoolName()}.
          </p>
        </div>
      </div>

      {isAdminLike && sid > 0 && (
        <div
          style={{
            background: '#fff',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: '16px 20px',
            marginBottom: 22,
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 14,
            }}
          >
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  📚 Superadmin Shared Curriculum
                </h3>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: prefEnabled ? '#ecfdf5' : '#fffbeb',
                    color: prefEnabled ? '#047857' : '#b45309',
                    border: `1px solid ${prefEnabled ? '#a7f3d0' : '#fde68a'}`,
                  }}
                >
                  {prefEnabled ? '✓ Enabled (Superadmin + School)' : '🔒 School-Only Mode'}
                </span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--muted)', margin: '5px 0 0' }}>
                Allow teachers and students in <strong>{getActiveSchoolName()}</strong> to view shared Superadmin
                folders and video lessons.
              </p>
            </div>
            <label
              className="toggle-switch-wrap"
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                border: '1px solid var(--border)',
                background: '#f8fafc',
                fontSize: 13,
                fontWeight: 700,
                color: '#0f172a',
              }}
            >
              <span className="toggle-switch">
                <input
                  type="checkbox"
                  checked={prefEnabled}
                  disabled={prefBusy}
                  onChange={(e) => handleToggle(e.target.checked)}
                />
                <span className="toggle-slider" />
              </span>
              <span>Allow Shared Content</span>
            </label>
          </div>
          <StatusAlert alert={prefAlert} />
        </div>
      )}

      <div className="hub-grid">
        <div className="hub-card" onClick={() => switchAdminView('catalog')}>
          <div className="hub-card-icon icon-catalog">📁</div>
          <h3>Course Catalog &amp; Library</h3>
          <p>Browse course folders, organize chapters, upload video lectures, and manage topic MCQs.</p>
          <div className="hub-card-link">Open Course Catalog &rarr;</div>
        </div>

        <div className="hub-card" onClick={() => switchAdminView('class')}>
          <div className="hub-card-icon" style={{ background: '#fef3c7', color: '#b45309' }}>
            📚
          </div>
          <h3>Onboard Class</h3>
          <p>Create grade levels for your school and automatically generate named sections in one step.</p>
          <div className="hub-card-link" style={{ color: '#b45309' }}>
            Open Class Onboarding &rarr;
          </div>
        </div>

        <div className="hub-card" onClick={() => switchAdminView('sections')}>
          <div className="hub-card-icon" style={{ background: '#f0fdf4', color: '#15803d' }}>
            🏫
          </div>
          <h3>Class Sections</h3>
          <p>Add or remove sections per class, assign class teachers, and monitor live student strength.</p>
          <div className="hub-card-link" style={{ color: '#15803d' }}>
            Open Class Sections &rarr;
          </div>
        </div>

        <div className="hub-card" onClick={() => switchAdminView('timetable')}>
          <div className="hub-card-icon" style={{ background: '#eef2ff', color: '#4338ca' }}>
            📅
          </div>
          <h3>Timetable Builder</h3>
          <p>Configure daily periods and assign available subject teachers using the split matrix editor.</p>
          <div className="hub-card-link" style={{ color: '#4338ca' }}>
            Create Timetable &rarr;
          </div>
        </div>

        <div className="hub-card" onClick={() => switchAdminView('showTimetable')}>
          <div className="hub-card-icon" style={{ background: '#ecfeff', color: '#0e7490' }}>
            📋
          </div>
          <h3>Show Timetable</h3>
          <p>Inspect the saved weekly schedule filtered by class, section, or faculty member and print cleanly.</p>
          <div className="hub-card-link" style={{ color: '#0e7490' }}>
            View Timetable &rarr;
          </div>
        </div>

        <div className="hub-card" onClick={() => switchAdminView('enroll')}>
          <div className="hub-card-icon icon-enroll">🔑</div>
          <h3>Enroll Students</h3>
          <p>Grant students additional course folder access and inspect active school enrollments.</p>
          <div className="hub-card-link">Enroll Student Access &rarr;</div>
        </div>

        <div className="hub-card" onClick={() => switchAdminView('student')}>
          <div className="hub-card-icon icon-student">🎓</div>
          <h3>Onboard Student</h3>
          <p>Register student and parent profiles with automatic admission IDs and class folder access.</p>
          <div className="hub-card-link">Open Student Form &rarr;</div>
        </div>

        <div className="hub-card" onClick={() => switchAdminView('teacher')}>
          <div className="hub-card-icon icon-teacher">👨‍🏫</div>
          <h3>Onboard Teacher</h3>
          <p>Register instructors with subject specialization, qualification, and staff codes.</p>
          <div className="hub-card-link">Open Teacher Form &rarr;</div>
        </div>

        <div className="hub-card" onClick={() => switchAdminView('teacherAttendance')}>
          <div className="hub-card-icon" style={{ background: '#ecfdf5', color: '#059669' }}>🗓️</div>
          <h3>Teacher Attendance</h3>
          <p>Track daily teacher attendance (Present, Absent, Half Day, On Leave — UI preview ready).</p>
          <div className="hub-card-link" style={{ color: '#059669' }}>Open Attendance &rarr;</div>
        </div>

        {String(role || '').toLowerCase() === 'admin' && (
          <div className="hub-card" onClick={() => switchAdminView('promote')}>
            <div className="hub-card-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>
              🎒
            </div>
            <h3>Promote &amp; Reassign</h3>
            <p>Promote students to the next class/section or fix mistaken student onboarding records.</p>
            <div className="hub-card-link" style={{ color: '#4f46e5' }}>
              Manage Students &rarr;
            </div>
          </div>
        )}

        <div className="hub-card" onClick={() => switchAdminView('approvals')}>
          <div className="hub-card-icon" style={{ background: '#fef2f2', color: '#dc2626' }}>
            🗑️
          </div>
          <h3>
            Deletion Approvals{' '}
            {pendingApprovalsCount > 0 && (
              <span
                style={{
                  background: '#ef4444',
                  color: 'white',
                  fontSize: 11.5,
                  padding: '2px 8px',
                  borderRadius: 12,
                  verticalAlign: 'middle',
                  marginLeft: 6,
                  fontWeight: 700,
                }}
              >
                {pendingApprovalsCount} Pending
              </span>
            )}
          </h3>
          <p>Review folder deletion requests submitted by faculty members and approve or reject them.</p>
          <div className="hub-card-link" style={{ color: '#dc2626' }}>
            Review Requests &rarr;
          </div>
        </div>
      </div>

      <PeopleDirectory schoolId={sid} isSuperadmin={false} />
    </div>
  );
}
