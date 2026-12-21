import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

function formatWaPhone(raw) {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  // Default Indian country code (+91) for 10-digit local numbers
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default function CircularsView() {
  const { getActiveSchoolId, getActiveSchoolName } = useAuth();
  const schoolId = getActiveSchoolId();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);

  const [schoolName, setSchoolName] = useState(getActiveSchoolName() || 'School');
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [parents, setParents] = useState([]);
  const [history, setHistory] = useState([]);

  // Composer state
  const [circularType, setCircularType] = useState('general'); // 'general' | 'fee_due'
  const [scope, setScope] = useState('all'); // 'all' | 'class'
  const [selectedClassId, setSelectedClassId] = useState(0);
  const [selectedSectionId, setSelectedSectionId] = useState(0);
  const [title, setTitle] = useState('');
  const [messageBody, setMessageBody] = useState(
    'This is to inform you that the school will remain closed tomorrow on account of a public holiday. Regular classes will resume the next working day.'
  );
  const [defaultFeeAmount, setDefaultFeeAmount] = useState('');
  const [feeByStudent, setFeeByStudent] = useState({});
  const [sentParentIds, setSentParentIds] = useState(() => new Set());

  const loadData = useCallback(async () => {
    if (!schoolId || schoolId <= 0) return;
    setLoading(true);
    try {
      const data = await apiRequest(`circulars.php?school_id=${schoolId}`);
      if (data.school?.school_name) setSchoolName(data.school.school_name);
      setClasses(Array.isArray(data.classes) ? data.classes : []);
      setSections(Array.isArray(data.sections) ? data.sections : []);
      setParents(Array.isArray(data.parents) ? data.parents : []);
      setHistory(Array.isArray(data.circulars) ? data.circulars : []);
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not load circulars data.' });
    } finally {
      setLoading(false);
    }
  }, [schoolId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleTypeChange(nextType) {
    setCircularType(nextType);
    if (nextType === 'fee_due') {
      setTitle((t) => (t.trim() ? t : 'School Fee Due Reminder'));
      setMessageBody('The school fee is due for your ward(s). Here is the detailed list:');
    } else {
      setTitle((t) => (t === 'School Fee Due Reminder' ? 'School Holiday Notice' : t));
      setMessageBody(
        'This is to inform you that the school will remain closed tomorrow on account of a public holiday. Regular classes will resume the next working day.'
      );
    }
  }

  const availableSections = useMemo(() => {
    if (selectedClassId <= 0) return [];
    return sections.filter((s) => Number(s.class_id) === Number(selectedClassId));
  }, [sections, selectedClassId]);

  // Filter parents & their wards based on scope ('all' vs 'class' / section)
  const recipients = useMemo(() => {
    const out = [];
    for (const p of parents) {
      const matchedWards =
        scope === 'all'
          ? p.wards
          : p.wards.filter((w) => {
              if (selectedClassId > 0 && Number(w.class_id) !== Number(selectedClassId)) return false;
              if (selectedSectionId > 0 && Number(w.section_id) !== Number(selectedSectionId)) return false;
              return true;
            });
      if (matchedWards.length > 0) {
        out.push({ ...p, matchedWards });
      }
    }
    return out;
  }, [parents, scope, selectedClassId, selectedSectionId]);

  function buildMessageForParent(parent) {
    const heading = title.trim() || (circularType === 'fee_due' ? 'School Fee Due Reminder' : 'School Circular');
    const lines = [`*${schoolName} — ${heading}*`, '', `Dear ${parent.parent_name},`];

    if (circularType === 'fee_due') {
      lines.push(messageBody.trim() || 'The school fee is due for your ward(s). Here is the detailed list:');
      lines.push('');
      let totalPending = 0;
      parent.matchedWards.forEach((w, idx) => {
        const rawAmt = feeByStudent[w.student_id] ?? defaultFeeAmount ?? '';
        const numAmt = Number(rawAmt || 0);
        if (!Number.isNaN(numAmt) && numAmt > 0) totalPending += numAmt;
        const secPart = w.section_name ? ` - Sec ${w.section_name}` : '';
        const amtText = rawAmt !== '' && !Number.isNaN(numAmt) ? `₹${numAmt.toLocaleString('en-IN')}` : 'Pending';
        lines.push(`${idx + 1}. ${w.student_name} (${w.class_name}${secPart}) — Amount Pending: ${amtText}`);
      });
      if (totalPending > 0) {
        lines.push('');
        lines.push(`*Total Pending: ₹${totalPending.toLocaleString('en-IN')}*`);
      }
      lines.push('');
      lines.push('Kindly clear the pending fee at the earliest. Please ignore if already paid.');
    } else {
      lines.push('');
      lines.push(messageBody.trim());
    }

    lines.push('');
    lines.push(`Regards,`);
    lines.push(`${schoolName}`);
    return lines.join('\n');
  }

  function applyDefaultFeeToAll() {
    if (!defaultFeeAmount.trim()) return;
    const next = {};
    recipients.forEach((p) => {
      p.matchedWards.forEach((w) => {
        next[w.student_id] = defaultFeeAmount.trim();
      });
    });
    setFeeByStudent(next);
  }

  function handleOpenWhatsApp(parent) {
    const waPhone = formatWaPhone(parent.parent_mobile);
    if (!waPhone) {
      setAlert({ type: 'danger', message: `No valid mobile number found for ${parent.parent_name}.` });
      return;
    }
    const text = buildMessageForParent(parent);
    const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setSentParentIds((prev) => {
      const next = new Set(prev);
      next.add(parent.parent_id);
      return next;
    });
  }

  async function handleSaveCircular() {
    if (!title.trim() || !messageBody.trim()) {
      setAlert({ type: 'danger', message: 'Please enter both Circular Title and Message.' });
      return;
    }
    setSaving(true);
    setAlert(null);
    try {
      const data = await apiRequest('circulars.php', {
        method: 'POST',
        body: {
          school_id: schoolId,
          title: title.trim(),
          circular_type: circularType,
          scope,
          class_id: scope === 'class' ? selectedClassId : 0,
          section_id: scope === 'class' ? selectedSectionId : 0,
          message_body: messageBody.trim(),
          recipients_count: recipients.length,
        },
      });
      setAlert({ type: 'success', message: data.message || 'Circular saved to history.' });
      await loadData();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not save circular.' });
    } finally {
      setSaving(false);
    }
  }

  const previewParent = recipients[0] || {
    parent_id: 0,
    parent_name: 'Parent Name',
    parent_mobile: '9876543210',
    matchedWards: [
      { student_id: -1, student_name: 'Student 1', class_name: 'Class 6', section_name: 'A' },
      { student_id: -2, student_name: 'Student 2', class_name: 'Class 9', section_name: 'B' },
    ],
  };

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">WhatsApp Circulars</h1>
          <p className="page-subtitle">
            Send class-specific or school-wide circulars directly to parents on WhatsApp — with automatic ward-wise fee lists.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn-back" onClick={loadData} disabled={loading}>
            {loading ? 'Loading...' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <StatusAlert alert={alert} />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 18,
          marginBottom: 24,
        }}
      >
        {/* Left: Composer */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 20 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Compose Circular</h3>

          {/* Type Selector */}
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>Circular Type</div>
            <div style={{ display: 'inline-flex', gap: 6, background: '#f1f5f9', padding: 4, borderRadius: 10 }}>
              <button
                type="button"
                onClick={() => handleTypeChange('general')}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  borderRadius: 7,
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: circularType === 'general' ? '#0f172a' : 'transparent',
                  color: circularType === 'general' ? '#fff' : '#475569',
                }}
              >
                General (e.g. Holiday)
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('fee_due')}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  borderRadius: 7,
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: circularType === 'fee_due' ? '#05b378' : 'transparent',
                  color: circularType === 'fee_due' ? '#fff' : '#475569',
                }}
              >
                Fee Due (Ward-wise List)
              </button>
            </div>
          </div>

          {/* Scope Selector */}
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>Target Audience</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="circ_scope"
                  checked={scope === 'all'}
                  onChange={() => {
                    setScope('all');
                    setSelectedClassId(0);
                    setSelectedSectionId(0);
                  }}
                  style={{ width: 'auto', margin: 0 }}
                />
                Common (All Classes)
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="circ_scope"
                  checked={scope === 'class'}
                  onChange={() => setScope('class')}
                  style={{ width: 'auto', margin: 0 }}
                />
                Class-Specific
              </label>
            </div>
          </div>

          {scope === 'class' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <div className="form-row" style={{ marginBottom: 0 }}>
                <label htmlFor="circClass">Class</label>
                <select
                  id="circClass"
                  value={selectedClassId}
                  onChange={(e) => {
                    setSelectedClassId(Number(e.target.value));
                    setSelectedSectionId(0);
                  }}
                >
                  <option value={0}>Select Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.class_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-row" style={{ marginBottom: 0 }}>
                <label htmlFor="circSection">Section (Optional)</label>
                <select
                  id="circSection"
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(Number(e.target.value))}
                  disabled={selectedClassId <= 0}
                >
                  <option value={0}>All Sections</option>
                  {availableSections.map((s) => (
                    <option key={s.section_id} value={s.section_id}>
                      Section {s.section_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="form-row">
            <label htmlFor="circTitle">Circular Title</label>
            <input
              id="circTitle"
              type="text"
              placeholder={circularType === 'fee_due' ? 'School Fee Due Reminder' : 'School Holiday Notice'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-row">
            <label htmlFor="circBody">
              {circularType === 'fee_due' ? 'Intro Line (ward list is auto-appended)' : 'Circular Message'}
            </label>
            <textarea
              id="circBody"
              rows={3}
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
            />
          </div>

          {circularType === 'fee_due' && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 14 }}>
              <div className="form-row" style={{ marginBottom: 0, flex: 1 }}>
                <label htmlFor="circDefaultFee">Quick Default Amount (₹)</label>
                <input
                  id="circDefaultFee"
                  type="number"
                  min="0"
                  placeholder="e.g. 5000"
                  value={defaultFeeAmount}
                  onChange={(e) => setDefaultFeeAmount(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn-back"
                style={{ padding: '9px 12px', fontSize: 12, whiteSpace: 'nowrap' }}
                onClick={applyDefaultFeeToAll}
              >
                Apply to All
              </button>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              className="btn-submit-action"
              disabled={saving}
              onClick={handleSaveCircular}
              style={{ width: 'auto', marginTop: 0, padding: '9px 18px' }}
            >
              {saving ? 'Saving...' : 'Save Circular to History'}
            </button>
          </div>
        </div>

        {/* Right: WhatsApp Live Preview */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 20 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
            Live WhatsApp Preview
          </h3>
          <div
            style={{
              background: '#e7f8ef',
              border: '1px solid #a7f3d0',
              borderRadius: 12,
              padding: 16,
              fontSize: 13,
              lineHeight: 1.55,
              color: '#0f172a',
              whiteSpace: 'pre-wrap',
              fontFamily: 'inherit',
            }}
          >
            {buildMessageForParent(previewParent)}
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
            {circularType === 'fee_due'
              ? 'Each parent automatically gets a personalized message listing all of their wards and pending amounts.'
              : 'Each parent receives one generic message (deduplicated even if they have multiple children).'}
          </div>
        </div>
      </div>

      {/* Recipients List */}
      <div className="table-container" style={{ marginTop: 0, marginBottom: 24 }}>
        <div className="table-header-box" style={{ flexWrap: 'wrap', gap: 8 }}>
          <h4 style={{ margin: 0 }}>
            Parent Recipients ({recipients.length})
            {sentParentIds.size > 0 && (
              <span style={{ marginLeft: 8, fontSize: 12, color: '#059669', fontWeight: 700 }}>
                · {sentParentIds.size} Opened in WhatsApp
              </span>
            )}
          </h4>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Parent Name</th>
                <th>Mobile</th>
                <th>Ward(s) &amp; {circularType === 'fee_due' ? 'Pending Amount (₹)' : 'Class'}</th>
                <th style={{ textAlign: 'right' }}>WhatsApp</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    Loading parents...
                  </td>
                </tr>
              ) : recipients.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    No matching parent recipients found.
                  </td>
                </tr>
              ) : (
                recipients.map((p) => {
                  const wasSent = sentParentIds.has(p.parent_id);
                  return (
                    <tr key={p.parent_id}>
                      <td>
                        <strong>{p.parent_name}</strong>
                      </td>
                      <td>
                        <code>{p.parent_mobile || '—'}</code>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {p.matchedWards.map((w) => (
                            <div
                              key={w.student_id}
                              style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12.5 }}
                            >
                              <span>
                                <strong>{w.student_name}</strong>{' '}
                                <span style={{ color: '#64748b' }}>
                                  ({w.class_name}
                                  {w.section_name ? ` - Sec ${w.section_name}` : ''})
                                </span>
                              </span>
                              {circularType === 'fee_due' && (
                                <input
                                  type="number"
                                  min="0"
                                  placeholder="₹ Pending"
                                  value={feeByStudent[w.student_id] ?? ''}
                                  onChange={(e) =>
                                    setFeeByStudent((prev) => ({
                                      ...prev,
                                      [w.student_id]: e.target.value,
                                    }))
                                  }
                                  style={{
                                    width: 110,
                                    padding: '4px 8px',
                                    fontSize: 12,
                                    border: '1px solid #cbd5e1',
                                    borderRadius: 6,
                                  }}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenWhatsApp(p)}
                          style={{
                            padding: '6px 12px',
                            fontSize: 12,
                            fontWeight: 700,
                            borderRadius: 8,
                            border: 'none',
                            background: wasSent ? '#ecfdf5' : '#05b378',
                            color: wasSent ? '#047857' : '#ffffff',
                            cursor: 'pointer',
                          }}
                        >
                          {wasSent ? '✓ Resend on WhatsApp' : 'Send on WhatsApp'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Saved Circular History */}
      <div className="table-container" style={{ marginTop: 0 }}>
        <div className="table-header-box">
          <h4 style={{ margin: 0 }}>Circular History ({history.length})</h4>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Audience</th>
                <th>Recipients</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    No saved circulars yet.
                  </td>
                </tr>
              ) : (
                history.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <strong>{h.title}</strong>
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 700,
                          background: h.circular_type === 'fee_due' ? '#fef3c7' : '#eef2ff',
                          color: h.circular_type === 'fee_due' ? '#92400e' : '#4338ca',
                        }}
                      >
                        {h.circular_type === 'fee_due' ? 'Fee Due' : 'General'}
                      </span>
                    </td>
                    <td>{h.scope === 'class' ? h.class_name || `Class #${h.class_id}` : 'All Classes'}</td>
                    <td>{h.recipients_count}</td>
                    <td>
                      <code>{h.created_at}</code>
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
