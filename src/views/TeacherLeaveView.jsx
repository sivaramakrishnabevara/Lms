import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import StatusAlert from '../components/StatusAlert';
import {
  addDemoLeaveRequest,
  isAutoApprovedLeaveType,
  loadDemoLeaves,
  saveDemoLeaves,
} from '../utils/demoLeaveStore';

function calcDays(from, to) {
  if (!from || !to) return 0;
  const d1 = new Date(from);
  const d2 = new Date(to);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime()) || d2 < d1) return 0;
  return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24)) + 1;
}

export default function TeacherLeaveView() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [requests, setRequests] = useState(() => loadDemoLeaves());
  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [halfDaySession, setHalfDaySession] = useState('morning');
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [reason, setReason] = useState('');
  const [alert, setAlert] = useState(null);

  const myName = (user?.name || '').trim().toLowerCase();
  const myId = Number(user?.id || 0);

  // Requests belonging to this teacher (or demo seeded items)
  const myRequests = requests.filter(
    (r) => r.teacher_id === myId || r.teacher_id <= 3 || (r.teacher_name || '').toLowerCase() === myName
  );

  // Substitute allocations assigned to this teacher (or previewed)
  const mySubAssignments = requests.filter(
    (r) =>
      r.substitute_notified &&
      r.substitute_teacher_name &&
      (r.substitute_teacher_id === myId ||
        (myName && r.substitute_teacher_name.toLowerCase().includes(myName)))
  );

  const pendingCount = myRequests.filter((r) => r.status === 'Pending').length;
  const approvedCount = myRequests.filter((r) => r.status === 'Approved' || r.status === 'Auto-Approved').length;
  const rejectedCount = myRequests.filter((r) => r.status === 'Rejected').length;

  function handleSubmit(e) {
    e.preventDefault();
    setAlert(null);

    const days = leaveType === 'Half Day' ? 0.5 : calcDays(fromDate, toDate);
    if (days <= 0) {
      setAlert({ type: 'danger', message: 'Please select a valid date range (To Date must be on or after From Date).' });
      return;
    }
    if (!reason.trim()) {
      setAlert({ type: 'danger', message: 'Please provide a brief reason for leave.' });
      return;
    }

    const { item, list } = addDemoLeaveRequest({
      teacher_id: myId,
      teacher_name: user?.name || 'Faculty',
      subject_name: user?.subject_name || 'General',
      leave_type: leaveType,
      half_day_session: leaveType === 'Half Day' ? halfDaySession : null,
      from_date: fromDate,
      to_date: leaveType === 'Half Day' ? fromDate : toDate,
      days,
      reason: reason.trim(),
    });

    setRequests(list);
    setReason('');

    if (item.auto_approved) {
      setAlert({
        type: 'success',
        message: `${item.leave_type} was AUTO-APPROVED! Admin & Clerk have been notified to arrange a substitute teacher. (Demo mode — not saved to DB.)`,
      });
    } else {
      setAlert({
        type: 'success',
        message: `${item.leave_type} submitted as Pending for Admin approval. Admin & Clerk have been notified. (Demo mode — not saved to DB.)`,
      });
    }
  }

  function handleCancel(id) {
    if (!window.confirm('Cancel this pending leave request?')) return;
    const next = requests.filter((r) => r.id !== id);
    saveDemoLeaves(next);
    setRequests(next);
    setAlert({ type: 'success', message: 'Pending leave request removed from demo preview.' });
  }

  function statusStyle(status) {
    if (status === 'Auto-Approved') return { background: '#d1fae5', color: '#065f46', border: '1px solid #6ee7b7' };
    if (status === 'Approved') return { background: '#d1fae5', color: '#065f46' };
    if (status === 'Rejected') return { background: '#fee2e2', color: '#991b1b' };
    return { background: '#fef3c7', color: '#92400e' };
  }

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="page-title">Leave Requests</h1>
          <p className="page-subtitle">
            Apply for leave and check any substitute classes assigned to you.
          </p>
        </div>
      </div>

      {/* Demo mode notice */}
      <div
        style={{
          marginBottom: 14,
          padding: '10px 14px',
          borderRadius: 10,
          background: '#fffbeb',
          border: '1px solid #fde68a',
          color: '#92400e',
          fontSize: 12.5,
          fontWeight: 600,
        }}
      >
        Demo Mode Only (No DB) — Sick &amp; Emergency leaves are <strong>Auto-Approved</strong> and immediately notify Admin &amp; Clerk. If un-acted, a free subject faculty is allocated and notified.
      </div>

      <StatusAlert alert={alert} />

      {/* Substitute Alerts for this teacher */}
      {mySubAssignments.length > 0 && (
        <div
          style={{
            marginBottom: 18,
            padding: '12px 16px',
            borderRadius: 12,
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1e3a8a',
          }}
        >
          <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 6 }}>
            🔔 Substitute Class Alert(s) Assigned to You
          </div>
          {mySubAssignments.map((s) => (
            <div key={s.id} style={{ fontSize: 12.5, marginTop: 4 }}>
              Please attend <strong>{s.substitute_slot}</strong> covering for <strong>{s.teacher_name}</strong> ({s.subject_name}) on{' '}
              <code>{s.from_date === s.to_date ? s.from_date : `${s.from_date} → ${s.to_date}`}</code>.
              {s.advance_notified && (
                <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, color: '#047857' }}>
                  • Advance Notice Sent
                </span>
              )}
              {s.reminder_5min_scheduled && (
                <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, color: '#4338ca' }}>
                  • ⏰ 5-Min Prior Reminder Scheduled
                </span>
              )}
            </div>
          ))}
        </div>
      )}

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
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Requests</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{myRequests.length}</div>
        </div>
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#92400e', textTransform: 'uppercase' }}>Pending Approval</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{pendingCount}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #a7f3d0', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#065f46', textTransform: 'uppercase' }}>Approved / Auto</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669', marginTop: 4 }}>{approvedCount}</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase' }}>Rejected</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#dc2626', marginTop: 4 }}>{rejectedCount}</div>
        </div>
      </div>

      {/* Apply Form */}
      <div className="form-card-container" style={{ maxWidth: 680, marginBottom: 24 }}>
        <div className="form-card-header">
          <h2>Raise a Leave Request</h2>
          <p>
            {isAutoApprovedLeaveType(leaveType)
              ? `${leaveType} will be AUTO-APPROVED immediately and Admin & Clerk will be alerted.`
              : `${leaveType} requires School Admin approval.`}
          </p>
        </div>
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div className="form-row">
              <label htmlFor="lvType">Leave Type</label>
              <select id="lvType" value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
                <option value="Casual Leave">Casual Leave (Approval Required)</option>
                <option value="Sick Leave">Sick Leave (Auto-Approved)</option>
                <option value="Emergency">Emergency (Auto-Approved)</option>
                <option value="Earned Leave">Earned Leave (Approval Required)</option>
                <option value="Half Day">Half Day (Approval Required)</option>
              </select>
            </div>
            <div className="form-row">
              <label htmlFor="lvFrom">From Date</label>
              <input id="lvFrom" type="date" required value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            {leaveType === 'Half Day' ? (
              <div className="form-row">
                <label htmlFor="lvHalf">Which Half?</label>
                <select id="lvHalf" value={halfDaySession} onChange={(e) => setHalfDaySession(e.target.value)}>
                  <option value="morning">Morning Half (Periods 1–3)</option>
                  <option value="evening">Evening / Afternoon Half (Periods 4–6)</option>
                </select>
              </div>
            ) : (
              <div className="form-row">
                <label htmlFor="lvTo">To Date</label>
                <input id="lvTo" type="date" required value={toDate} onChange={(e) => setToDate(e.target.value)} />
              </div>
            )}
          </div>
          <div className="form-row">
            <label htmlFor="lvReason">Reason for Leave</label>
            <textarea
              id="lvReason"
              rows={2}
              required
              placeholder="Briefly describe the reason for leave..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12.5, color: '#64748b', fontWeight: 600 }}>
              Duration: <strong>{leaveType === 'Half Day' ? '0.5 Day' : `${calcDays(fromDate, toDate)} Day(s)`}</strong>
            </span>
            <button type="submit" className="btn-submit-action" style={{ width: 'auto', marginTop: 0, padding: '9px 20px' }}>
              {isAutoApprovedLeaveType(leaveType) ? 'Submit (Auto-Approve)' : 'Submit Leave Request'}
            </button>
          </div>
        </form>
      </div>

      {/* History Table */}
      <div className="table-container" style={{ marginTop: 0 }}>
        <div className="table-header-box">
          <h4 style={{ margin: 0 }}>Leave Requests ({myRequests.length})</h4>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Teacher</th>
                <th>Leave Type</th>
                <th>Dates</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Substitute Faculty</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {myRequests.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    No leave requests raised yet.
                  </td>
                </tr>
              ) : (
                myRequests.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.teacher_name}</strong>
                    </td>
                    <td>
                      {r.leave_type}
                      {r.leave_type === 'Half Day' && r.half_day_session && (
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#4338ca' }}>
                          {r.half_day_session === 'evening' ? 'Evening Half (P4–P6)' : 'Morning Half (P1–P3)'}
                        </div>
                      )}
                    </td>
                    <td>
                      <code>{r.from_date === r.to_date ? r.from_date : `${r.from_date} → ${r.to_date}`}</code>
                    </td>
                    <td style={{ fontSize: 12.5, color: '#334155' }}>{r.reason}</td>
                    <td>
                      <span
                        style={{
                          ...statusStyle(r.status),
                          padding: '2px 9px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5 }}>
                      {r.substitute_teacher_name ? (
                        <span style={{ color: '#047857', fontWeight: 600 }}>
                          {r.substitute_teacher_name}
                          {r.substitute_notified ? ' (Notified)' : ''}
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>Pending allocation</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {r.status === 'Pending' ? (
                        <button
                          type="button"
                          onClick={() => handleCancel(r.id)}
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
                          Cancel
                        </button>
                      ) : (
                        <span style={{ fontSize: 11.5, color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
