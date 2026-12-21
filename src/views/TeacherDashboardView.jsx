import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

export default function TeacherDashboardView({ mode = 'dashboard' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [sectionFilter, setSectionFilter] = useState('all');
  const [search, setSearch] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setAlert(null);
    try {
      const res = await apiRequest('teacher_dashboard.php');
      setData(res);
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Could not load teacher dashboard.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const summary = data?.summary || {};
  const classSectionStats = Array.isArray(data?.class_section_stats) ? data.class_section_stats : [];
  const allMarks = Array.isArray(data?.student_marks) ? data.student_marks : [];
  const assignments = Array.isArray(data?.assignments) ? data.assignments : [];

  const q = search.trim().toLowerCase();
  const filteredMarks = allMarks.filter((m) => {
    if (sectionFilter !== 'all' && `${m.class_id}_${m.section_id}` !== sectionFilter) return false;
    if (q && !`${m.student_name || ''} ${m.adm_id || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const title =
    mode === 'assignments'
      ? '📋 Assignment Status'
      : mode === 'marks'
        ? '🏆 Student MCQ Marks (Section-wise)'
        : '📊 Teacher Dashboard';

  const subtitle =
    mode === 'assignments'
      ? 'Track completed vs pending topic quizzes across the sections you teach.'
      : mode === 'marks'
        ? 'View all student MCQ marks section-wise for the classes and sections assigned to you.'
        : 'Highest & lowest marks per class and section, assignment progress, and student MCQ scores.';

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn-back" onClick={loadData} disabled={loading}>
            {loading ? 'Loading...' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <StatusAlert alert={alert} />

      {loading && !data ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--muted)', fontWeight: 600 }}>
          Loading teacher analytics...
        </div>
      ) : (
        <>
          {/* Summary KPI Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: 14,
              marginBottom: 22,
            }}
          >
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 15 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                Sections Taught
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
                {Number(summary.sections_count || 0)}
              </div>
            </div>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 15 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                Total Students
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#4f46e5', marginTop: 4 }}>
                {Number(summary.students_count || 0)}
              </div>
            </div>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 15 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                MCQ Attempts
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#059669', marginTop: 4 }}>
                {Number(summary.attempts_count || 0)}
              </div>
            </div>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 15 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                Overall Avg Score
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
                {summary.avg_score_pct !== null && summary.avg_score_pct !== undefined
                  ? `${summary.avg_score_pct}%`
                  : '—'}
              </div>
            </div>
          </div>

          {/* Dashboard Mode: Highest & Lowest per Class & Section */}
          {mode === 'dashboard' && (
            <div style={{ marginBottom: 24 }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: '0 0 12px' }}>
                🏆 Highest &amp; Lowest Marks per Class &amp; Section
              </h3>
              {classSectionStats.length === 0 ? (
                <div
                  style={{
                    padding: 20,
                    border: '1px dashed #cbd5e1',
                    borderRadius: 12,
                    color: 'var(--muted)',
                    background: '#f8fafc',
                  }}
                >
                  No class/section assignments found for your account yet.
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(265px, 1fr))',
                    gap: 14,
                  }}
                >
                  {classSectionStats.map((st) => (
                    <div
                      key={`${st.class_id}_${st.section_id}`}
                      style={{
                        background: '#fff',
                        border: '1px solid #e2e8f0',
                        borderRadius: 12,
                        padding: 16,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 10,
                        }}
                      >
                        <strong style={{ fontSize: 14.5, color: '#0f172a' }}>
                          {st.class_name} · Sec {st.section_name}
                        </strong>
                        <span
                          style={{
                            background: '#eef2ff',
                            color: '#4338ca',
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          {st.student_count} Students
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12.5,
                          marginBottom: 6,
                          padding: '7px 10px',
                          background: '#ecfdf5',
                          borderRadius: 8,
                        }}
                      >
                        <span style={{ color: '#065f46', fontWeight: 700 }}>🏆 Highest</span>
                        <strong style={{ color: '#047857' }}>
                          {st.highest ? `${st.highest.student_name} (${st.highest.avg_score_pct}%)` : '—'}
                        </strong>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12.5,
                          marginBottom: 8,
                          padding: '7px 10px',
                          background: '#fef2f2',
                          borderRadius: 8,
                        }}
                      >
                        <span style={{ color: '#991b1b', fontWeight: 700 }}>📉 Lowest</span>
                        <strong style={{ color: '#dc2626' }}>
                          {st.lowest ? `${st.lowest.student_name} (${st.lowest.avg_score_pct}%)` : '—'}
                        </strong>
                      </div>

                      <div
                        style={{
                          fontSize: 12,
                          color: '#64748b',
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span>
                          Completed: <strong>{st.attempted_count}</strong>
                        </span>
                        <span>
                          Pending: <strong>{st.pending_count}</strong>
                        </span>
                        <span>
                          Avg: <strong>{st.avg_score_pct !== null ? `${st.avg_score_pct}%` : '—'}</strong>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Assignment Status Table */}
          {mode === 'assignments' && (
            <div className="table-container" style={{ marginTop: 0 }}>
              <div className="table-header-box">
                <h4 style={{ margin: 0 }}>📋 Assignment / Topic Quiz Completion Status</h4>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Topic / Video</th>
                      <th>Questions</th>
                      <th>Completed</th>
                      <th>Pending</th>
                      <th>Avg Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                          No published topic quizzes found yet.
                        </td>
                      </tr>
                    ) : (
                      assignments.map((a) => (
                        <tr key={a.video_id}>
                          <td>
                            <strong>{a.video_title}</strong>
                          </td>
                          <td>{a.mcq_count} MCQs</td>
                          <td>
                            <strong style={{ color: '#059669' }}>{a.completed_students}</strong> /{' '}
                            {a.assigned_students} ({a.completion_pct}%)
                          </td>
                          <td>
                            <strong style={{ color: '#d97706' }}>{a.pending_students}</strong>
                          </td>
                          <td>{a.avg_score_pct !== null ? <strong>{a.avg_score_pct}%</strong> : '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Student MCQ Marks Table (shown on Dashboard & Marks modes) */}
          {(mode === 'dashboard' || mode === 'marks') && (
            <div className="table-container" style={{ marginTop: 0 }}>
              <div className="table-header-box" style={{ flexWrap: 'wrap', gap: 10 }}>
                <h4 style={{ margin: 0 }}>Section-wise Student MCQ Marks ({filteredMarks.length})</h4>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <select
                    value={sectionFilter}
                    onChange={(e) => setSectionFilter(e.target.value)}
                    style={{ padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 12 }}
                  >
                    <option value="all">All Assigned Sections</option>
                    {classSectionStats.map((st) => (
                      <option key={`${st.class_id}_${st.section_id}`} value={`${st.class_id}_${st.section_id}`}>
                        {st.class_name} · Sec {st.section_name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="search"
                    placeholder="Search student or Adm ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{
                      padding: '4px 10px',
                      border: '1px solid #cbd5e1',
                      borderRadius: 8,
                      fontSize: 12,
                      minWidth: 185,
                    }}
                  />
                </div>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Adm ID</th>
                      <th>Student Name</th>
                      <th>Class &amp; Section</th>
                      <th>Attempts</th>
                      <th>Avg / Best Score</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMarks.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                          No students found in your assigned sections.
                        </td>
                      </tr>
                    ) : (
                      filteredMarks.map((m) => (
                        <tr key={m.student_id}>
                          <td>
                            <span style={{ fontWeight: 700, color: '#4f46e5' }}>{m.adm_id}</span>
                          </td>
                          <td>
                            <strong>{m.student_name}</strong>
                          </td>
                          <td>
                            {m.class_name} · Sec {m.section_name}
                          </td>
                          <td>{m.attempts_count}</td>
                          <td>
                            {m.avg_score_pct !== null ? (
                              <>
                                <strong>{m.avg_score_pct}%</strong>{' '}
                                <small style={{ color: '#64748b' }}>(Best: {m.best_score_pct}%)</small>
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td>
                            <span
                              style={{
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: 11,
                                fontWeight: 700,
                                background: m.assignment_status === 'Completed' ? '#d1fae5' : '#fef3c7',
                                color: m.assignment_status === 'Completed' ? '#065f46' : '#92400e',
                              }}
                            >
                              {m.assignment_status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
