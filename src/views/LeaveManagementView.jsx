import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';
import { loadDemoLeaves, saveDemoLeaves } from '../utils/demoLeaveStore';

export default function LeaveManagementView() {
  const { getActiveSchoolId, getActiveSchoolName } = useAuth();
  const schoolId = getActiveSchoolId();

  const [leaves, setLeaves] = useState(() => loadDemoLeaves());
  const [teachers, setTeachers] = useState([]);
  const [alert, setAlert] = useState(null);
  const [previewLeave, setPreviewLeave] = useState(null);
  const [previewTab, setPreviewTab] = useState('advance'); // 'advance' | 'reminder'

  function buildTeacherWaMessage(leave, mode) {
    const school = getActiveSchoolName() || 'School';
    const subName = leave.substitute_teacher_name || 'Substitute Faculty';
    const halfText =
      leave.leave_type === 'Half Day'
        ? leave.half_day_session === 'evening'
          ? 'Half Day (Evening Half · P4–P6)'
          : 'Half Day (Morning Half · P1–P3)'
        : leave.leave_type;
    const dateText = leave.from_date === leave.to_date ? leave.from_date : `${leave.from_date} to ${leave.to_date}`;

    if (mode === 'reminder') {
      return [
        `⏰ *Class Reminder (Starts in 5 Mins)*`,
        '',
        `Dear ${subName},`,
        '',
        `Your substitute class is starting soon:`,
        `• *Class / Slot:* ${leave.substitute_slot}`,
        `• *Subject:* ${leave.subject_name}`,
        `• *Covering for:* ${leave.teacher_name}`,
        `• *Date:* ${dateText}`,
        '',
        `Please proceed to the classroom on time.`,
        '',
        `Regards,`,
        school,
      ].join('\n');
    }

    return [
      `*${school} — Substitute Class Assigned*`,
      '',
      `Dear ${subName},`,
      '',
      `${leave.teacher_name} (${leave.subject_name}) is on ${halfText} on ${dateText}.`,
      `You have been assigned to cover the following:`,
      '',
      `• ${leave.substitute_slot} | ${leave.subject_name}`,
      '',
      `You will also receive a reminder 5 minutes before the class starts.`,
      '',
      `Regards,`,
      school,
    ].join('\n');
  }

  function handleSendWhatsApp(leave, mode) {
    const matchedTeacher = teachers.find((t) => Number(t.id) === Number(leave.substitute_teacher_id));
    let digits = String(matchedTeacher?.mobile_no || '').replace(/\D+/g, '');
    if (digits.length === 10) digits = `91${digits}`;
    const msg = buildTeacherWaMessage(leave, mode);
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  useEffect(() => {
    const qs = schoolId > 0 ? `?school_id=${schoolId}` : '';
    apiRequest(`onboard_teacher.php${qs}`)
      .then((d) => {
        const list = (Array.isArray(d.teachers) ? d.teachers : []).filter((t) => !t.exit_date);
        setTeachers(list);
      })
      .catch(() => {
        // leave empty if unavailable
      });
  }, [schoolId]);

  function updateLeave(id, patch, msg) {
    const next = leaves.map((l) => (l.id === id ? { ...l, ...patch } : l));
    saveDemoLeaves(next);
    setLeaves(next);
    if (msg) setAlert({ type: 'success', message: msg });
  }

  function handleDecision(leave, decision) {
    updateLeave(
      leave.id,
      { status: decision },
      `Leave for "${leave.teacher_name}" marked as ${decision}. (Demo mode — not saved to DB.)`
    );
  }

  function handleAutoAllocate(leave) {
    const subjectNorm = String(leave.subject_name || '').trim().toLowerCase();
    const candidates = teachers.filter((t) => t.id !== leave.teacher_id);
    // Strict rule: ONLY a free teacher from the EXACT same subject may be auto-allocated
    const sameSubject = candidates.find(
      (t) => subjectNorm && String(t.subject_name || '').trim().toLowerCase() === subjectNorm
    );

    if (!sameSubject) {
      setAlert({
        type: 'danger',
        message: `No free "${leave.subject_name || 'same-subject'}" teacher found for auto-allocation. Only a matching subject teacher can be auto-assigned.`,
      });
      return;
    }

    const subName = `${sameSubject.name} (${sameSubject.subject_name})`;
    const halfLabel =
      leave.leave_type === 'Half Day'
        ? leave.half_day_session === 'evening'
          ? 'Evening Half (Periods 4–6)'
          : 'Morning Half (Periods 1–3)'
        : leave.substitute_slot;

    updateLeave(
      leave.id,
      {
        substitute_teacher_id: sameSubject.id,
        substitute_teacher_name: subName,
        substitute_slot: halfLabel,
        substitute_notified: true,
        advance_notified: true,
        reminder_5min_scheduled: true,
      },
      `Auto-allocated same-subject faculty "${subName}" for ${leave.teacher_name} (${halfLabel}). Advance notice sent + 5-minute prior class reminder scheduled! (Demo mode — not saved to DB.)`
    );
  }

  const autoApprovedAlerts = leaves.filter((l) => l.auto_approved && !l.substitute_teacher_name);
  const pendingCount = leaves.filter((l) => l.status === 'Pending').length;
  const unallocatedCount = leaves.filter(
    (l) => (l.status === 'Approved' || l.status === 'Auto-Approved') && !l.substitute_teacher_name
  ).length;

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
          <h1 className="page-title">Leave Approvals &amp; Substitutes</h1>
          <p className="page-subtitle">
            Review teacher leave requests for <strong>{getActiveSchoolName()}</strong> and allocate free subject faculty to cover classes.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn-back"
            onClick={() => setLeaves(loadDemoLeaves())}
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* Demo notice */}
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
        UI Preview Only (No DB) — Changes persist locally in browser storage for demo review.
      </div>

      <StatusAlert alert={alert} />

      {/* Urgent Auto-Approved Sick / Emergency Alert */}
      {autoApprovedAlerts.length > 0 && (
        <div
          style={{
            marginBottom: 18,
            padding: '12px 16px',
            borderRadius: 12,
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
          }}
        >
          <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 6 }}>
            🔔 Action Needed — Auto-Approved Leave Notification ({autoApprovedAlerts.length})
          </div>
          {autoApprovedAlerts.map((a) => (
            <div
              key={a.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                fontSize: 12.5,
                marginTop: 6,
              }}
            >
              <span>
                <strong>{a.teacher_name}</strong> ({a.subject_name}) is on <strong>{a.leave_type}</strong> ({a.from_date}). Needs substitute for <strong>{a.substitute_slot}</strong>.
              </span>
              <button
                type="button"
                onClick={() => handleAutoAllocate(a)}
                style={{
                  padding: '4px 10px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  borderRadius: 7,
                  border: 'none',
                  background: '#dc2626',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                Auto-Allocate Free Faculty
              </button>
            </div>
          ))}
        </div>
      )}

      {/* KPIs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Requests</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{leaves.length}</div>
        </div>
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#92400e', textTransform: 'uppercase' }}>Pending Approval</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{pendingCount}</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase' }}>Needs Substitute</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#dc2626', marginTop: 4 }}>{unallocatedCount}</div>
        </div>
      </div>

      {/* Table */}
      <div className="table-container" style={{ marginTop: 0 }}>
        <div className="table-header-box">
          <h4 style={{ margin: 0 }}>Teacher Leave Requests &amp; Substitute Allocation</h4>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Teacher &amp; Subject</th>
                <th>Leave Type</th>
                <th>Dates</th>
                <th>Status</th>
                <th>Substitute Allocation</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {leaves.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    No teacher leave requests found.
                  </td>
                </tr>
              ) : (
                leaves.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <strong>{l.teacher_name}</strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>
                        {l.subject_name} · {l.substitute_slot}
                      </div>
                    </td>
                    <td>
                      {l.leave_type}
                      {l.leave_type === 'Half Day' && l.half_day_session && (
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#4338ca' }}>
                          {l.half_day_session === 'evening' ? 'Evening Half (P4–P6)' : 'Morning Half (P1–P3)'}
                        </div>
                      )}
                      <div style={{ fontSize: 11, color: '#64748b' }}>{l.reason}</div>
                    </td>
                    <td>
                      <code>{l.from_date === l.to_date ? l.from_date : `${l.from_date} → ${l.to_date}`}</code>
                    </td>
                    <td>
                      <span
                        style={{
                          ...statusStyle(l.status),
                          padding: '2px 9px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5 }}>
                      {l.substitute_teacher_name ? (
                        <span style={{ color: '#047857', fontWeight: 700 }}>
                          {l.substitute_teacher_name}
                          <div style={{ fontSize: 11, fontWeight: 600, color: '#059669' }}>
                            ✓ Advance Notified
                          </div>
                          {l.reminder_5min_scheduled && (
                            <div style={{ fontSize: 10.5, fontWeight: 600, color: '#4338ca' }}>
                              ⏰ 5-min prior reminder set
                            </div>
                          )}
                        </span>
                      ) : (
                        <span style={{ color: '#d97706', fontWeight: 600 }}>Not allocated yet</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {l.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDecision(l, 'Approved')}
                            style={{
                              padding: '4px 9px',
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
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(l, 'Rejected')}
                            style={{
                              padding: '4px 9px',
                              fontSize: 11.5,
                              background: '#fef2f2',
                              color: '#dc2626',
                              border: '1px solid #fecaca',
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
                      {(l.status === 'Approved' || l.status === 'Auto-Approved') && !l.substitute_teacher_name && (
                        <button
                          type="button"
                          onClick={() => handleAutoAllocate(l)}
                          style={{
                            padding: '4px 9px',
                            fontSize: 11.5,
                            background: '#eef2ff',
                            color: '#4338ca',
                            border: '1px solid #c7d2fe',
                            borderRadius: 7,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Auto-Allocate Faculty
                        </button>
                      )}
                      {l.substitute_teacher_name && (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewTab('advance');
                            setPreviewLeave(l);
                          }}
                          style={{
                            padding: '4px 9px',
                            fontSize: 11.5,
                            background: '#ecfdf5',
                            color: '#047857',
                            border: '1px solid #a7f3d0',
                            borderRadius: 7,
                            fontWeight: 700,
                            cursor: 'pointer',
                            marginLeft: 4,
                          }}
                        >
                          WhatsApp Notice
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* WhatsApp Preview Modal (Advance Notice & 5-Min Prior Reminder) */}
      {previewLeave && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewLeave(null);
          }}
        >
          <div className="modal-dialog-box" style={{ maxWidth: 500, width: '94%' }}>
            <div className="modal-dialog-header">
              <h3 style={{ margin: 0 }}>WhatsApp Teacher Notification Preview</h3>
              <button type="button" className="modal-dialog-close" onClick={() => setPreviewLeave(null)}>
                &times;
              </button>
            </div>

            <div style={{ display: 'inline-flex', gap: 6, background: '#f1f5f9', padding: 4, borderRadius: 9, marginBottom: 12 }}>
              <button
                type="button"
                onClick={() => setPreviewTab('advance')}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: previewTab === 'advance' ? '#05b378' : 'transparent',
                  color: previewTab === 'advance' ? '#fff' : '#475569',
                }}
              >
                Advance Notice
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('reminder')}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: previewTab === 'reminder' ? '#4f46e5' : 'transparent',
                  color: previewTab === 'reminder' ? '#fff' : '#475569',
                }}
              >
                5-Min Prior Reminder
              </button>
            </div>

            <div
              style={{
                background: '#e7f8ef',
                border: '1px solid #a7f3d0',
                borderRadius: 12,
                padding: 14,
                fontSize: 13,
                lineHeight: 1.55,
                whiteSpace: 'pre-wrap',
                color: '#0f172a',
                marginBottom: 14,
              }}
            >
              {buildTeacherWaMessage(previewLeave, previewTab)}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn-back" onClick={() => setPreviewLeave(null)}>
                Close
              </button>
              <button
                type="button"
                onClick={() => handleSendWhatsApp(previewLeave, previewTab)}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#05b378',
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Send on WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
