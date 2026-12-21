import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getSectionsForClass(classes, sections, classIdVal) {
  const cid = parseInt(classIdVal || '0', 10);
  if (!cid || cid <= 0) return [];
  const clsObj = classes.find((c) => Number(c.id) === cid);
  const clsName = clsObj ? String(clsObj.class) : '';
  return sections.filter((s) => Number(s.class_id) === cid || (clsName !== '' && String(s.class) === clsName));
}

export default function TimetableBuilderView() {
  const { getActiveSchoolId, getActiveSchoolName, switchAdminView } = useAuth();
  const sid = getActiveSchoolId();

  const [numPeriods, setNumPeriods] = useState(6);
  const [sameAllDays, setSameAllDays] = useState(false);
  const [splitActive, setSplitActive] = useState(false);

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [matrix, setMatrix] = useState([]);

  const [dayOfWeek, setDayOfWeek] = useState('Monday');
  const [periodNo, setPeriodNo] = useState(1);
  const [subjectId, setSubjectId] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [teacherId, setTeacherId] = useState('');

  const [gridClassId, setGridClassId] = useState('0');
  const [gridSectionId, setGridSectionId] = useState('0');

  const [availableTeachers, setAvailableTeachers] = useState([]);
  const [bookedCount, setBookedCount] = useState(0);
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function fetchMatrix(periodsCount, gClsId, gSecId) {
    if (!sid || sid <= 0) return;
    const qs = new URLSearchParams({
      school_id: String(sid),
      num_periods: String(Math.max(1, Math.min(12, periodsCount || 6))),
    });
    if (Number(gClsId) > 0) qs.set('class_id', String(gClsId));
    if (Number(gSecId) > 0) qs.set('section_id', String(gSecId));
    try {
      const data = await apiRequest(`timetable.php?${qs.toString()}`);
      setMatrix(Array.isArray(data.matrix) ? data.matrix : []);
    } catch {
      // ignore matrix fetch error
    }
  }

  async function fetchAvailableTeachers(pNo, sameAll, dayVal, subId) {
    if (!sid || sid <= 0 || !subId || Number(subId) <= 0) {
      setAvailableTeachers([]);
      setBookedCount(0);
      return;
    }
    try {
      const qs = new URLSearchParams({
        action: 'available_teachers',
        school_id: String(sid),
        period_no: String(pNo),
        same_for_all_days: sameAll ? '1' : '0',
        day_of_week: dayVal,
        subject_id: String(subId),
      });
      const data = await apiRequest(`timetable.php?${qs.toString()}`);
      const list = Array.isArray(data.available_teachers) ? data.available_teachers : [];
      setAvailableTeachers(list);
      setBookedCount(Number(data.booked_count || 0));
      setTeacherId((prev) => (prev && list.some((t) => String(t.id) === String(prev)) ? prev : ''));
    } catch {
      setAvailableTeachers([]);
    }
  }

  async function loadAll(preserveSplit = false) {
    if (!preserveSplit) setSplitActive(false);
    try {
      const data = await apiRequest(`timetable.php${sid > 0 ? `?school_id=${sid}` : ''}`);
      const clsList = Array.isArray(data.classes) ? data.classes : [];
      const secList = Array.isArray(data.sections) ? data.sections : [];
      setClasses(clsList);
      setSections(secList);
      setSubjects(Array.isArray(data.subjects) ? data.subjects : []);
      setMatrix(Array.isArray(data.matrix) ? data.matrix : []);

      const nextPeriods = data.school?.periods_per_day ? Number(data.school.periods_per_day) : numPeriods;
      const nextSame = data.school ? Boolean(data.school.same_timetable_all_days) : sameAllDays;
      setNumPeriods(nextPeriods);
      setSameAllDays(nextSame);

      let nextGCls = gridClassId;
      let nextGSec = gridSectionId;
      if (Number(gridClassId) <= 0 && secList.length > 0 && Number(secList[0].class_id) > 0) {
        nextGCls = String(secList[0].class_id);
        nextGSec = String(secList[0].section_id);
        setGridClassId(nextGCls);
        setGridSectionId(nextGSec);
      }
      await fetchMatrix(nextPeriods, nextGCls, nextGSec);
      await fetchAvailableTeachers(periodNo, nextSame, dayOfWeek, subjectId);
    } catch (err) {
      setAlert({ type: 'danger', message: err.message });
    }
  }

  useEffect(() => {
    loadAll(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sid]);

  async function saveConfig(nextPeriods, nextSame) {
    if (!sid || sid <= 0) return;
    try {
      await apiRequest('timetable.php?action=save_config', {
        method: 'POST',
        body: {
          school_id: sid,
          num_periods: nextPeriods,
          same_for_all_days: nextSame,
        },
      });
    } catch {
      // ignore config persistence error
    }
  }

  async function handlePeriodsChange(val, persist = true) {
    const clamped = Math.max(1, Math.min(12, parseInt(val || '6', 10) || 6));
    setNumPeriods(clamped);
    const nextP = periodNo >= 1 && periodNo <= clamped ? periodNo : 1;
    setPeriodNo(nextP);
    if (persist) await saveConfig(clamped, sameAllDays);
    await fetchMatrix(clamped, gridClassId, gridSectionId);
    await fetchAvailableTeachers(nextP, sameAllDays, dayOfWeek, subjectId);
  }

  async function handleSameAllToggle(checked) {
    setSameAllDays(checked);
    await saveConfig(numPeriods, checked);
    await fetchAvailableTeachers(periodNo, checked, dayOfWeek, subjectId);
  }

  function openAssignSplit(pNo = null, dayName = null) {
    const nextP = pNo !== null ? Number(pNo) : periodNo;
    const nextDay = dayName !== null && !sameAllDays ? dayName : dayOfWeek;
    setSplitActive(true);
    setPeriodNo(nextP);
    setDayOfWeek(nextDay);
    if (Number(gridClassId) > 0) {
      setClassId(gridClassId);
      if (Number(gridSectionId) > 0) setSectionId(gridSectionId);
    }
    fetchAvailableTeachers(nextP, sameAllDays, nextDay, subjectId);
  }

  async function handleAssignSubmit(e) {
    e.preventDefault();
    setAlert(null);
    if (!sid || sid <= 0) {
      setAlert({ type: 'danger', message: 'Please select a School first.' });
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('timetable.php', {
        method: 'POST',
        body: {
          school_id: sid,
          num_periods: numPeriods,
          same_for_all_days: sameAllDays,
          day_of_week: dayOfWeek,
          period_no: parseInt(String(periodNo), 10),
          subject_id: parseInt(subjectId || '0', 10),
          class_id: parseInt(classId || '0', 10),
          section_id: parseInt(sectionId || '0', 10),
          teacher_id: parseInt(teacherId || '0', 10),
        },
      });
      setAlert({ type: 'success', message: data.message || 'Period assigned!' });
      await loadAll(true);
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not assign timetable period.' });
      await fetchAvailableTeachers(periodNo, sameAllDays, dayOfWeek, subjectId);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteEntry(slotId, label) {
    if (!window.confirm(`Remove "${label}" from the timetable?`)) return;
    try {
      const data = await apiRequest(`timetable.php?id=${slotId}&school_id=${sid}`, { method: 'DELETE' });
      setAlert({ type: 'success', message: data.message || 'Entry removed.' });
      await loadAll(true);
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not remove entry.' });
    }
  }

  const formSections = getSectionsForClass(classes, sections, classId);
  const gridSections = getSectionsForClass(classes, sections, gridClassId);
  const dayText = sameAllDays ? 'All Days (Mon - Sat)' : dayOfWeek;

  const gridClsName =
    Number(gridClassId) > 0
      ? `Class ${classes.find((c) => Number(c.id) === Number(gridClassId))?.class || gridClassId}`
      : 'All Classes';
  const gridSecName =
    Number(gridSectionId) > 0
      ? `Section ${gridSections.find((s) => Number(s.section_id) === Number(gridSectionId))?.name || gridSectionId}`
      : 'All Sections';

  return (
    <div className="view-panel">
      <div className="form-card-container" style={{ maxWidth: 1480 }}>
        <div className="form-card-header">
          <h2>📅 Create &amp; Manage Timetable</h2>
          <p>
            Adjust No. of Periods to update the matrix rows immediately. Click <strong>+ Assign</strong> on any slot to
            split the view and assign a teacher.
          </p>
          <div style={{ marginTop: 10 }}>
            <span className="school-badge-pill">
              🏫 School: {getActiveSchoolName()}
              {sid > 0 ? ` (#${sid})` : ''}
            </span>
          </div>
        </div>

        <StatusAlert alert={alert} />

        <div className="tt-top-config">
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label htmlFor="ttNumPeriods">
              No. of Periods per Day <span style={{ color: 'var(--primary)' }}>*</span>
            </label>
            <input
              type="number"
              id="ttNumPeriods"
              min={1}
              max={12}
              required
              value={numPeriods}
              onChange={(e) => handlePeriodsChange(e.target.value, false)}
              onBlur={(e) => handlePeriodsChange(e.target.value, true)}
            />
          </div>
          <div className="form-row" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <label style={{ marginBottom: 6 }}>Schedule Repeat Mode</label>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                cursor: 'pointer',
                fontWeight: 700,
                color: '#0f172a',
                margin: 0,
                padding: '9px 12px',
                background: '#fff',
                border: '1.5px solid var(--border)',
                borderRadius: 10,
              }}
            >
              <input
                type="checkbox"
                checked={sameAllDays}
                onChange={(e) => handleSameAllToggle(e.target.checked)}
                style={{ width: 'auto', margin: 0, accentColor: 'var(--primary)' }}
              />
              <span>Same timetable for all days</span>
            </label>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
            <button
              type="button"
              className="btn-submit-action"
              style={{ width: 'auto', marginTop: 0, padding: '10px 18px', fontSize: 13.5 }}
              onClick={() => openAssignSplit()}
            >
              <span>＋</span> Assign Period
            </button>
          </div>
        </div>

        <div className={`tt-split-layout ${splitActive ? 'tt-split-active' : ''}`}>
          {splitActive && (
            <div className="tt-assign-pane">
              <div className="tt-assign-pane-header">
                <div>
                  <h4 style={{ margin: 0, fontSize: 16, color: '#1e1b4b' }}>👨‍🏫 Assign Teacher to Timetable</h4>
                  <small
                    style={{
                      display: 'inline-block',
                      marginTop: 4,
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#4f46e5',
                      background: '#eef2ff',
                      padding: '2px 8px',
                      borderRadius: 999,
                    }}
                  >
                    {sameAllDays ? `Period ${periodNo} · All Days (Mon – Sat)` : `Period ${periodNo} · ${dayOfWeek}`}
                  </small>
                </div>
                <button
                  type="button"
                  className="btn-back"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => setSplitActive(false)}
                >
                  &times; Close
                </button>
              </div>

              <form onSubmit={handleAssignSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
                  {!sameAllDays && (
                    <div className="form-row">
                      <label htmlFor="ttDaySelect">
                        Day of Week <span style={{ color: 'var(--primary)' }}>*</span>
                      </label>
                      <select
                        id="ttDaySelect"
                        value={dayOfWeek}
                        onChange={(e) => {
                          setDayOfWeek(e.target.value);
                          fetchAvailableTeachers(periodNo, sameAllDays, e.target.value, subjectId);
                        }}
                      >
                        {WEEKDAYS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="form-row">
                    <label htmlFor="ttPeriodSelect">
                      1. Period <span style={{ color: 'var(--primary)' }}>*</span>
                    </label>
                    <select
                      id="ttPeriodSelect"
                      required
                      value={periodNo}
                      onChange={(e) => {
                        const p = parseInt(e.target.value, 10) || 1;
                        setPeriodNo(p);
                        fetchAvailableTeachers(p, sameAllDays, dayOfWeek, subjectId);
                      }}
                    >
                      {Array.from({ length: numPeriods }, (_, i) => i + 1).map((p) => (
                        <option key={p} value={p}>
                          Period {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row">
                    <label htmlFor="ttSubjectSelect">
                      2. Subject <span style={{ color: 'var(--primary)' }}>*</span>
                    </label>
                    <select
                      id="ttSubjectSelect"
                      required
                      value={subjectId}
                      onChange={(e) => {
                        setSubjectId(e.target.value);
                        fetchAvailableTeachers(periodNo, sameAllDays, dayOfWeek, e.target.value);
                      }}
                    >
                      <option value="">-- Choose Subject --</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.subject}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row">
                    <label htmlFor="ttClassSelect">
                      3. Class <span style={{ color: 'var(--primary)' }}>*</span>
                    </label>
                    <select
                      id="ttClassSelect"
                      required
                      value={classId}
                      onChange={(e) => {
                        const cid = e.target.value;
                        setClassId(cid);
                        setSectionId('');
                        if (Number(cid) > 0) {
                          setGridClassId(cid);
                          setGridSectionId('0');
                          fetchMatrix(numPeriods, cid, '0');
                        }
                      }}
                    >
                      <option value="">-- Choose Class --</option>
                      {classes.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          Class {c.class}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row">
                    <label htmlFor="ttSectionSelect">
                      4. Section <span style={{ color: 'var(--primary)' }}>*</span>
                    </label>
                    <select
                      id="ttSectionSelect"
                      required
                      value={sectionId}
                      onChange={(e) => {
                        const sec = e.target.value;
                        setSectionId(sec);
                        if (Number(classId) > 0 && Number(sec) > 0) {
                          setGridClassId(classId);
                          setGridSectionId(sec);
                          fetchMatrix(numPeriods, classId, sec);
                        }
                      }}
                    >
                      {Number(classId) <= 0 ? (
                        <option value="">-- Select Class First --</option>
                      ) : formSections.length === 0 ? (
                        <option value="">-- No sections for class --</option>
                      ) : (
                        <>
                          <option value="">-- Choose Section --</option>
                          {formSections.map((s) => (
                            <option key={s.section_id} value={String(s.section_id)}>
                              Section {s.name}
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <label htmlFor="ttTeacherSelect">
                    5. Teacher (Available for Selected Slot) <span style={{ color: 'var(--primary)' }}>*</span>
                  </label>
                  <select id="ttTeacherSelect" required value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                    {Number(subjectId) <= 0 ? (
                      <option value="">-- Select Subject First --</option>
                    ) : availableTeachers.length === 0 ? (
                      <option value="">
                        -- No free subject teachers for Period {periodNo} ({dayText}) --
                      </option>
                    ) : (
                      <>
                        <option value="">-- Choose Available Subject Teacher --</option>
                        {availableTeachers.map((t) => (
                          <option key={t.id} value={String(t.id)}>
                            {t.name} ({t.subject_name || 'Faculty'}
                            {t.qualification ? ` · ${t.qualification}` : ''} · {t.sct_id})
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                  <small
                    style={{
                      display: 'block',
                      marginTop: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      color:
                        Number(subjectId) <= 0
                          ? '#64748b'
                          : availableTeachers.length === 0
                            ? '#b45309'
                            : '#059669',
                    }}
                  >
                    {Number(subjectId) <= 0
                      ? 'Choose a Subject above to see available teachers specialized in that subject.'
                      : availableTeachers.length === 0
                        ? bookedCount > 0
                          ? `All ${bookedCount} teacher(s) for this subject are already booked for Period ${periodNo} on ${dayText}.`
                          : 'No teachers specialized in this subject are onboarded in this school yet.'
                        : bookedCount > 0
                          ? `✓ ${availableTeachers.length} subject teacher(s) available for Period ${periodNo} (${dayText}) · ${bookedCount} already-booked hidden.`
                          : `✓ ${availableTeachers.length} subject teacher(s) free for Period ${periodNo} (${dayText}).`}
                  </small>
                </div>

                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="submit"
                    className="btn-submit-action"
                    style={{ flex: 1, minWidth: 190 }}
                    disabled={submitting}
                  >
                    <span>＋</span> {submitting ? 'Saving timetable...' : 'Assign Period to Timetable'}
                  </button>
                  <button
                    type="button"
                    className="btn-back"
                    style={{ padding: '11px 16px' }}
                    onClick={() => setSplitActive(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="tt-matrix-pane">
            <div className="table-container" style={{ marginTop: 0 }}>
              <div className="table-header-box" style={{ flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h4 style={{ margin: 0 }}>📅 School Timetable Matrix</h4>
                  <small style={{ color: 'var(--muted)', fontSize: 12 }}>
                    Showing {matrix.length} period row(s) · {gridClsName} · {gridSecName}
                  </small>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    value={gridClassId}
                    onChange={(e) => {
                      const cid = e.target.value;
                      setGridClassId(cid);
                      const matching = getSectionsForClass(classes, sections, cid);
                      const firstSecId = matching.length > 0 ? String(matching[0].section_id) : '0';
                      setGridSectionId(firstSecId);
                      fetchMatrix(numPeriods, cid, firstSecId);
                    }}
                    style={{ padding: '5px 10px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                  >
                    <option value="0">All Classes</option>
                    {classes.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        Class {c.class}
                      </option>
                    ))}
                  </select>
                  <select
                    value={gridSectionId}
                    onChange={(e) => {
                      setGridSectionId(e.target.value);
                      fetchMatrix(numPeriods, gridClassId, e.target.value);
                    }}
                    style={{ padding: '5px 10px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                  >
                    <option value="0">All Sections</option>
                    {gridSections.map((s) => (
                      <option key={s.section_id} value={String(s.section_id)}>
                        Section {s.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn-back"
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() => switchAdminView('showTimetable')}
                  >
                    📋 Show Timetable
                  </button>
                  <button
                    type="button"
                    className="btn-back"
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() => loadAll(true)}
                  >
                    ↻ Refresh
                  </button>
                </div>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 740 }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      <th style={{ width: 92, textAlign: 'center', border: '1px solid var(--border)' }}>Period</th>
                      {WEEKDAYS.map((d) => (
                        <th key={d} style={{ textAlign: 'center', border: '1px solid var(--border)' }}>
                          {d}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 20 }}>
                          Set No. of Periods above to display the timetable rows.
                        </td>
                      </tr>
                    ) : (
                      matrix.map((pRow) => {
                        const pNo = Number(pRow.period_no);
                        return (
                          <tr key={pNo}>
                            <td
                              style={{
                                border: '1px solid var(--border)',
                                background: '#f8fafc',
                                textAlign: 'center',
                                fontWeight: 800,
                                color: '#3730a3',
                                verticalAlign: 'middle',
                              }}
                            >
                              Period {pNo}
                            </td>
                            {WEEKDAYS.map((day) => {
                              const isTarget = splitActive && pNo === periodNo && (sameAllDays || day === dayOfWeek);
                              const slots = pRow.days && Array.isArray(pRow.days[day]) ? pRow.days[day] : [];
                              return (
                                <td
                                  key={day}
                                  className={isTarget ? 'tt-cell-active' : ''}
                                  style={{
                                    border: '1px solid var(--border)',
                                    padding: 8,
                                    verticalAlign: 'top',
                                    minWidth: 110,
                                    background: '#fff',
                                  }}
                                >
                                  {slots.length === 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => openAssignSplit(pNo, day)}
                                      style={{
                                        width: '100%',
                                        padding: '8px 6px',
                                        border: '1px dashed #cbd5e1',
                                        borderRadius: 8,
                                        background: '#f8fafc',
                                        color: '#64748b',
                                        fontSize: 11.5,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      + Assign
                                    </button>
                                  ) : (
                                    slots.map((slot) => (
                                      <div
                                        key={slot.id}
                                        style={{
                                          background: '#eef2ff',
                                          border: '1px solid #c7d2fe',
                                          borderRadius: 8,
                                          padding: '7px 8px',
                                          marginBottom: 4,
                                          position: 'relative',
                                        }}
                                      >
                                        <button
                                          type="button"
                                          title="Remove slot"
                                          onClick={() =>
                                            handleDeleteEntry(slot.id, `Period ${pNo} (${day}) - ${slot.teacher_name}`)
                                          }
                                          style={{
                                            position: 'absolute',
                                            top: 4,
                                            right: 5,
                                            border: 'none',
                                            background: 'none',
                                            color: '#dc2626',
                                            fontWeight: 800,
                                            fontSize: 12,
                                            cursor: 'pointer',
                                            padding: 0,
                                            lineHeight: 1,
                                          }}
                                        >
                                          &times;
                                        </button>
                                        {(Number(gridClassId) <= 0 || Number(gridSectionId) <= 0) && (
                                          <div style={{ fontSize: 10.5, color: '#047857', fontWeight: 700, marginBottom: 2 }}>
                                            Class {slot.class_name} · Sec {slot.section_name}
                                          </div>
                                        )}
                                        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1e1b4b', paddingRight: 14 }}>
                                          {slot.subject_name}
                                        </div>
                                        <div style={{ fontSize: 11.5, color: '#4338ca', fontWeight: 600, marginTop: 2 }}>
                                          👨‍🏫 {slot.teacher_name}
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
