import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ShowTimetableView() {
  const {
    role,
    user,
    isAdminLike,
    getActiveSchoolId,
    getActiveSchoolName,
    closeShowTimetableView,
    switchAdminView,
  } = useAuth();
  const sid = getActiveSchoolId();

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [matrix, setMatrix] = useState([]);
  const [entriesCount, setEntriesCount] = useState(0);
  const [periodsPerDay, setPeriodsPerDay] = useState(6);
  const [sameAllDays, setSameAllDays] = useState(false);

  const [classId, setClassId] = useState('0');
  const [sectionId, setSectionId] = useState('0');
  const [teacherId, setTeacherId] = useState('0');
  const [alert, setAlert] = useState(null);

  async function loadMatrix(cId, sId, tId) {
    const qs = new URLSearchParams();
    if (sid > 0) qs.set('school_id', String(sid));
    if (Number(cId) > 0) qs.set('class_id', String(cId));
    if (Number(sId) > 0) qs.set('section_id', String(sId));
    if (Number(tId) > 0) qs.set('teacher_id', String(tId));

    try {
      const data = await apiRequest(`timetable.php?${qs.toString()}`);
      const m = Array.isArray(data.matrix) ? data.matrix : [];
      setMatrix(m);
      setEntriesCount(Array.isArray(data.entries) ? data.entries.length : 0);
      setPeriodsPerDay(data.periods_per_day || m.length || 6);
      if (data.school) {
        setSameAllDays(Boolean(data.school.same_timetable_all_days));
      }
    } catch (err) {
      setAlert({ type: 'danger', message: err.message });
    }
  }

  async function loadData(preserveFilters = false) {
    setAlert(null);
    if (sid <= 0 && role === 'parent') {
      setAlert({ type: 'danger', message: 'Please select a school first to view its timetable.' });
      return;
    }

    try {
      const data = await apiRequest(`timetable.php${sid > 0 ? `?school_id=${sid}` : ''}`);
      const clsList = Array.isArray(data.classes) ? data.classes : [];
      const secList = Array.isArray(data.sections) ? data.sections : [];
      const teaList = Array.isArray(data.teachers) ? data.teachers : [];
      setClasses(clsList);
      setSections(secList);
      setTeachers(teaList);

      let nextC = classId;
      let nextS = sectionId;
      let nextT = teacherId;

      if (!preserveFilters) {
        nextC = '0';
        nextS = '0';
        nextT = '0';
        if (role === 'student' && Number(user?.class_id) > 0) {
          nextC = String(user.class_id);
          if (Number(user?.section_id) > 0) nextS = String(user.section_id);
        } else if (role === 'teacher' && Number(user?.id) > 0) {
          nextT = String(user.id);
        } else if (secList.length > 0 && Number(secList[0].class_id) > 0) {
          nextC = String(secList[0].class_id);
          nextS = String(secList[0].section_id);
        }
        setClassId(nextC);
        setSectionId(nextS);
        setTeacherId(nextT);
      }

      await loadMatrix(nextC, nextS, nextT);
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not load existing timetable.' });
    }
  }

  useEffect(() => {
    loadData(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sid, role]);

  const cidNum = parseInt(classId || '0', 10);
  const clsObj = classes.find((c) => Number(c.id) === cidNum);
  const clsName = clsObj ? String(clsObj.class) : '';
  const matchingSections =
    cidNum > 0 ? sections.filter((s) => Number(s.class_id) === cidNum || (clsName !== '' && String(s.class) === clsName)) : [];

  const clsText = cidNum > 0 ? `Class ${clsName || cidNum}` : 'All Classes';
  const secText =
    Number(sectionId) > 0
      ? `Section ${matchingSections.find((s) => Number(s.section_id) === Number(sectionId))?.name || sectionId}`
      : 'All Sections';
  const teaText =
    Number(teacherId) > 0 ? teachers.find((t) => Number(t.id) === Number(teacherId))?.name || 'Teacher' : 'All Teachers';

  return (
    <div className="view-panel">
      <div className="form-card-container show-tt-card-print" style={{ maxWidth: 1400 }}>
        <div className="page-header" style={{ marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22 }}>📋 Existing School Timetable</h2>
            <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13.5 }}>
              Viewing existing saved timetable for {getActiveSchoolName()}.
            </p>
          </div>
          <div className="header-actions show-tt-no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn-back" onClick={closeShowTimetableView}>
              &larr; Back
            </button>
            {isAdminLike && (
              <button
                type="button"
                className="btn-back"
                onClick={() => switchAdminView('timetable')}
                style={{ borderColor: '#c7d2fe', color: '#4338ca', background: '#eef2ff' }}
              >
                ✏️ Create / Edit Timetable
              </button>
            )}
            <button type="button" className="btn-back" onClick={() => window.print()} style={{ borderColor: '#cbd5e1' }}>
              🖨️ Print
            </button>
          </div>
        </div>

        <StatusAlert alert={alert} className="show-tt-no-print" />

        <div className="show-tt-summary-bar">
          <span className="show-tt-pill">
            🏫 {getActiveSchoolName()}
            {sid > 0 ? ` (#${sid})` : ''}
          </span>
          <span className="show-tt-pill">⏱️ {periodsPerDay} Periods / Day</span>
          <span className="show-tt-pill">{sameAllDays ? '🔁 Same for All Days' : '📅 Day-Specific Schedule'}</span>
          <span
            className="show-tt-pill"
            style={{ background: '#eef2ff', color: '#4338ca', borderColor: '#c7d2fe' }}
          >
            📌 {entriesCount} Slot{entriesCount === 1 ? '' : 's'} Found
          </span>
        </div>

        <div className="show-tt-filter-bar show-tt-no-print">
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label htmlFor="showTtClassSelect">Class</label>
            <select
              id="showTtClassSelect"
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                setSectionId('0');
                loadMatrix(e.target.value, '0', teacherId);
              }}
            >
              <option value="0">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  Class {c.class}
                </option>
              ))}
            </select>
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label htmlFor="showTtSectionSelect">Section</label>
            <select
              id="showTtSectionSelect"
              value={sectionId}
              onChange={(e) => {
                setSectionId(e.target.value);
                loadMatrix(classId, e.target.value, teacherId);
              }}
            >
              <option value="0">All Sections</option>
              {matchingSections.map((s) => (
                <option key={s.section_id} value={String(s.section_id)}>
                  Section {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label htmlFor="showTtTeacherSelect">Teacher</label>
            <select
              id="showTtTeacherSelect"
              value={teacherId}
              onChange={(e) => {
                setTeacherId(e.target.value);
                loadMatrix(classId, sectionId, e.target.value);
              }}
            >
              <option value="0">All Teachers</option>
              {teachers.map((t) => {
                const qualPart = t.qualification ? ` · ${t.qualification}` : '';
                const myTag = role === 'teacher' && Number(user?.id) === Number(t.id) ? ' (My Schedule)' : '';
                return (
                  <option key={t.id} value={String(t.id)}>
                    {t.name} ({t.subject_name || 'Faculty'}
                    {qualPart}){myTag}
                  </option>
                );
              })}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="btn-back"
              style={{ padding: '10px 14px', fontSize: 13 }}
              onClick={() => {
                setClassId('0');
                setSectionId('0');
                setTeacherId('0');
                loadMatrix('0', '0', '0');
              }}
            >
              Clear Filters
            </button>
            <button
              type="button"
              className="btn-submit-action"
              style={{ width: 'auto', marginTop: 0, padding: '10px 16px', fontSize: 13 }}
              onClick={() => loadData(true)}
            >
              ↻ Refresh
            </button>
          </div>
        </div>

        <div className="table-container" style={{ marginTop: 0 }}>
          <div className="table-header-box" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h4 style={{ margin: 0 }}>📅 Existing Timetable Grid</h4>
              <small style={{ color: 'var(--muted)', fontSize: 12 }}>
                {matrix.length} period row(s) · {clsText} · {secText} · {teaText}
              </small>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 780 }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ width: 105, textAlign: 'center', border: '1px solid var(--border)' }}>Period</th>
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
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 24 }}>
                      No timetable rows configured yet.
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
                          const slots = pRow.days && Array.isArray(pRow.days[day]) ? pRow.days[day] : [];
                          return (
                            <td
                              key={day}
                              style={{
                                border: '1px solid var(--border)',
                                padding: 8,
                                verticalAlign: 'top',
                                minWidth: 125,
                                background: '#fff',
                              }}
                            >
                              {slots.length === 0 ? (
                                <div
                                  style={{
                                    textAlign: 'center',
                                    padding: '10px 4px',
                                    color: '#cbd5e1',
                                    fontSize: 12,
                                    fontWeight: 600,
                                  }}
                                >
                                  &mdash;
                                </div>
                              ) : (
                                slots.map((slot) => (
                                  <div key={slot.id} className="show-tt-slot-card">
                                    {(cidNum <= 0 || Number(sectionId) <= 0 || Number(teacherId) > 0) && (
                                      <div style={{ fontSize: 10.5, color: '#047857', fontWeight: 700, marginBottom: 2 }}>
                                        Class {slot.class_name} &middot; Sec {slot.section_name}
                                      </div>
                                    )}
                                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1e1b4b' }}>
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
                {matrix.length > 0 && entriesCount === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        textAlign: 'center',
                        padding: 14,
                        background: '#fffbeb',
                        color: '#92400e',
                        fontSize: 12.5,
                        fontWeight: 600,
                        border: '1px solid var(--border)',
                      }}
                    >
                      No existing timetable slots match the selected filter yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
