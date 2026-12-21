import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

const STATUS_OPTIONS = [
  { key: 'present', label: 'Present', bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
  { key: 'absent', label: 'Absent', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  { key: 'half_day', label: 'Half Day', bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
  { key: 'leave', label: 'On Leave', bg: '#e0e7ff', color: '#3730a3', border: '#a5b4fc' },
];

export default function TeacherAttendanceView() {
  const { getActiveSchoolId, getActiveSchoolName } = useAuth();
  const schoolId = getActiveSchoolId();

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [attendanceMap, setAttendanceMap] = useState({});
  const [remarksMap, setRemarksMap] = useState({});
  const [alert, setAlert] = useState(null);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = schoolId > 0 ? `?school_id=${schoolId}` : '';
      const data = await apiRequest(`onboard_teacher.php${qs}`);
      const list = (Array.isArray(data.teachers) ? data.teachers : []).filter((t) => !t.exit_date);
      setTeachers(list);
      setAttendanceMap((prev) => {
        const next = { ...prev };
        list.forEach((t) => {
          if (!next[t.id]) next[t.id] = 'present';
        });
        return next;
      });
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not load teachers list.' });
    } finally {
      setLoading(false);
    }
  }, [schoolId]);

  useEffect(() => {
    loadTeachers();
  }, [loadTeachers]);

  function markAllPresent() {
    const next = {};
    teachers.forEach((t) => {
      next[t.id] = 'present';
    });
    setAttendanceMap(next);
    setAlert({ type: 'success', message: 'All teachers marked Present (preview only — not saved to DB yet).' });
  }

  function handleSavePreview() {
    const counts = { present: 0, absent: 0, half_day: 0, leave: 0 };
    teachers.forEach((t) => {
      const st = attendanceMap[t.id] || 'present';
      counts[st] = (counts[st] || 0) + 1;
    });
    setAlert({
      type: 'success',
      message: `Preview saved for ${date}: ${counts.present} Present, ${counts.absent} Absent, ${counts.half_day} Half Day, ${counts.leave} On Leave. (Database storage will be connected later.)`,
    });
  }

  const q = search.trim().toLowerCase();
  const filtered = teachers.filter((t) => {
    if (!q) return true;
    return `${t.name || ''} ${t.sct_id || ''} ${t.subject_name || ''}`.toLowerCase().includes(q);
  });

  const summary = { present: 0, absent: 0, half_day: 0, leave: 0 };
  teachers.forEach((t) => {
    const st = attendanceMap[t.id] || 'present';
    summary[st] = (summary[st] || 0) + 1;
  });

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="page-title">Teacher Attendance</h1>
          <p className="page-subtitle">
            Daily attendance register for <strong>{getActiveSchoolName()}</strong>.
          </p>
        </div>
        <div className="header-actions" style={{ flexWrap: 'wrap' }}>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setAlert(null);
            }}
            style={{
              padding: '7px 11px',
              borderRadius: 9,
              border: '1px solid #cbd5e1',
              fontSize: 13,
              background: '#fff',
            }}
          />
          <button type="button" className="btn-back" onClick={markAllPresent}>
            Mark All Present
          </button>
          <button
            type="button"
            className="btn-admin btn-admin-primary"
            onClick={handleSavePreview}
            disabled={teachers.length === 0}
          >
            Save Attendance
          </button>
        </div>
      </div>

      {/* UI-only notice */}
      <div
        style={{
          marginBottom: 16,
          padding: '10px 14px',
          borderRadius: 10,
          background: '#fffbeb',
          border: '1px solid #fde68a',
          color: '#92400e',
          fontSize: 12.5,
          fontWeight: 600,
        }}
      >
        UI Preview Ready — Database saving is not enabled yet. Attendance marked here stays on this screen until backend storage is connected.
      </div>

      <StatusAlert alert={alert} />

      {/* Summary KPIs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Staff</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{teachers.length}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #a7f3d0', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#065f46', textTransform: 'uppercase' }}>Present</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669', marginTop: 4 }}>{summary.present}</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase' }}>Absent</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#dc2626', marginTop: 4 }}>{summary.absent}</div>
        </div>
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#92400e', textTransform: 'uppercase' }}>Half Day</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{summary.half_day}</div>
        </div>
        <div style={{ background: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#3730a3', textTransform: 'uppercase' }}>On Leave</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#4f46e5', marginTop: 4 }}>{summary.leave}</div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="table-container" style={{ marginTop: 0 }}>
        <div className="table-header-box" style={{ flexWrap: 'wrap', gap: 10 }}>
          <h4 style={{ margin: 0 }}>Attendance Sheet · {date}</h4>
          <input
            type="search"
            placeholder="Search teacher, staff code, or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: 12.5,
              minWidth: 230,
            }}
          />
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Staff Code</th>
                <th>Teacher Name</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    Loading teachers...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    No active teachers found.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => {
                  const currentStatus = attendanceMap[t.id] || 'present';
                  return (
                    <tr key={t.id}>
                      <td>
                        <span style={{ fontWeight: 700, color: '#059669' }}>{t.sct_id || `#${t.id}`}</span>
                      </td>
                      <td>
                        <strong>{t.name}</strong>
                      </td>
                      <td>{t.subject_name || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {STATUS_OPTIONS.map((opt) => {
                            const selected = currentStatus === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => setAttendanceMap((prev) => ({ ...prev, [t.id]: opt.key }))}
                                style={{
                                  padding: '4px 10px',
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  borderRadius: 999,
                                  border: `1.5px solid ${selected ? opt.border : '#e2e8f0'}`,
                                  background: selected ? opt.bg : '#ffffff',
                                  color: selected ? opt.color : '#64748b',
                                  cursor: 'pointer',
                                }}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td>
                        <input
                          type="text"
                          placeholder="Optional note..."
                          value={remarksMap[t.id] || ''}
                          onChange={(e) => setRemarksMap((prev) => ({ ...prev, [t.id]: e.target.value }))}
                          style={{
                            width: '100%',
                            minWidth: 150,
                            padding: '5px 8px',
                            fontSize: 12,
                            border: '1px solid #e2e8f0',
                            borderRadius: 7,
                          }}
                        />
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
  );
}
