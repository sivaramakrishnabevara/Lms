import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function SuperadminDashboardView() {
  const {
    allSchools,
    loadSuperadminSchools,
    enterSchoolAdminPortal,
    openSuperadminMasterCatalog,
    setActiveView,
  } = useAuth();

  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      await loadSuperadminSchools();
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalSchools = allSchools.length;
  const activeSchools = allSchools.filter((s) => Number(s.is_active ?? 1) === 1).length;
  const disabledSchools = totalSchools - activeSchools;
  const usingSuperadmin = allSchools.filter((s) => Number(s.include_superadmin_content ?? 1) === 1).length;
  const schoolOnly = totalSchools - usingSuperadmin;

  const totalStudents = allSchools.reduce((sum, s) => sum + Number(s.student_count || 0), 0);
  const totalTeachers = allSchools.reduce((sum, s) => sum + Number(s.teacher_count || 0), 0);
  const totalParents = allSchools.reduce((sum, s) => sum + Number(s.parent_count || 0), 0);

  const activePct = totalSchools > 0 ? Math.round((activeSchools / totalSchools) * 100) : 0;
  const sharedPct = totalSchools > 0 ? Math.round((usingSuperadmin / totalSchools) * 100) : 0;

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 20 }}>
        <div>
          <h1 className="page-title">Superadmin Dashboard</h1>
          <p className="page-subtitle">
            Platform-wide overview of onboarded schools, shared Superadmin content adoption, and active users.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn-back" onClick={refresh} disabled={loading}>
            {loading ? 'Refreshing...' : '↻ Refresh'}
          </button>
          <button
            type="button"
            className="btn-admin btn-admin-primary"
            onClick={() => setActiveView('saOnboardSchool')}
          >
            <span>＋</span> Onboard School
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
          gap: 14,
          marginBottom: 22,
        }}
      >
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Schools Onboarded
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', marginTop: 6 }}>{totalSchools}</div>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600, marginTop: 4 }}>
            {activeSchools} Active · <span style={{ color: disabledSchools > 0 ? '#dc2626' : '#64748b' }}>{disabledSchools} Disabled</span>
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Using Shared Content
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#05b378', marginTop: 6 }}>{usingSuperadmin}</div>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginTop: 4 }}>
            {sharedPct}% using Superadmin content
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            School-Only Content
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#4f46e5', marginTop: 6 }}>{schoolOnly}</div>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginTop: 4 }}>
            {totalSchools > 0 ? 100 - sharedPct : 0}% self-managed only
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Total Students
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#2563eb', marginTop: 6 }}>{totalStudents}</div>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginTop: 4 }}>
            Across all registered schools
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Total Teachers
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#059669', marginTop: 6 }}>{totalTeachers}</div>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginTop: 4 }}>
            Total Parents: {totalParents}
          </div>
        </div>
      </div>

      {/* Breakdown Bars */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 14,
          marginBottom: 22,
        }}
      >
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong style={{ fontSize: 14, color: '#0f172a' }}>School Status Breakdown</strong>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#059669' }}>{activePct}% Active</span>
          </div>
          <div style={{ height: 10, background: '#fee2e2', borderRadius: 999, overflow: 'hidden', marginBottom: 10 }}>
            <div style={{ width: `${activePct}%`, height: '100%', background: '#05b378', transition: 'width 0.3s' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#475569' }}>
            <span>Active Schools: <strong>{activeSchools}</strong></span>
            <span>Disabled Schools: <strong>{disabledSchools}</strong></span>
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong style={{ fontSize: 14, color: '#0f172a' }}>Superadmin Content Adoption</strong>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#4f46e5' }}>{sharedPct}% Enabled</span>
          </div>
          <div style={{ height: 10, background: '#e0e7ff', borderRadius: 999, overflow: 'hidden', marginBottom: 10 }}>
            <div style={{ width: `${sharedPct}%`, height: '100%', background: '#4f46e5', transition: 'width 0.3s' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#475569' }}>
            <span>Using Shared Content: <strong>{usingSuperadmin}</strong></span>
            <span>School-Only Mode: <strong>{schoolOnly}</strong></span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="hub-grid" style={{ marginBottom: 22 }}>
        <div className="hub-card" style={{ cursor: 'pointer' }} onClick={() => setActiveView('superadmin')}>
          <div className="hub-card-icon" style={{ background: '#ecfdf5', color: '#059669' }}>🏫</div>
          <h3>Registered Schools</h3>
          <p>Inspect schools, reset admin passwords, disable/enable logins, or impersonate an admin.</p>
          <div className="hub-card-link" style={{ color: '#059669' }}>Manage Schools &rarr;</div>
        </div>
        <div className="hub-card" style={{ cursor: 'pointer' }} onClick={() => setActiveView('saOnboardSchool')}>
          <div className="hub-card-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>➕</div>
          <h3>Onboard New School</h3>
          <p>Add a new school with custom admin username, short code, and shared content setting.</p>
          <div className="hub-card-link" style={{ color: '#4f46e5' }}>Onboard School &rarr;</div>
        </div>
        <div className="hub-card" style={{ cursor: 'pointer' }} onClick={openSuperadminMasterCatalog}>
          <div className="hub-card-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>📁</div>
          <h3>Master Library</h3>
          <p>Browse and manage global Superadmin curriculum folders, videos, and MCQs.</p>
          <div className="hub-card-link" style={{ color: '#2563eb' }}>Open Library &rarr;</div>
        </div>
        <div className="hub-card" style={{ cursor: 'pointer' }} onClick={() => setActiveView('saTeachers')}>
          <div className="hub-card-icon" style={{ background: '#fef3c7', color: '#b45309' }}>👥</div>
          <h3>All Schools Directory</h3>
          <p>Review all teachers, students, exited staff, and TC student records across schools.</p>
          <div className="hub-card-link" style={{ color: '#b45309' }}>Open Directory &rarr;</div>
        </div>
      </div>

      {/* Schools Snapshot Table */}
      <div className="table-container" style={{ marginTop: 0 }}>
        <div className="table-header-box">
          <h4 style={{ margin: 0 }}>Schools Overview ({totalSchools})</h4>
          <button
            type="button"
            className="btn-back"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => setActiveView('superadmin')}
          >
            View All Actions &rarr;
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>School</th>
                <th>Status</th>
                <th>Content Mode</th>
                <th>Users (S / T / P)</th>
                <th style={{ textAlign: 'right' }}>Portal</th>
              </tr>
            </thead>
            <tbody>
              {allSchools.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    {loading ? 'Loading schools...' : 'No schools onboarded yet.'}
                  </td>
                </tr>
              ) : (
                allSchools.map((s) => {
                  const isActive = Number(s.is_active ?? 1) === 1;
                  const usesShared = Number(s.include_superadmin_content ?? 1) === 1;
                  return (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.school_name}</strong>
                        {s.Shortcode && (
                          <span style={{ marginLeft: 6, fontSize: 11, fontWeight: 700, color: '#64748b' }}>
                            ({s.Shortcode})
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: isActive ? '#d1fae5' : '#fee2e2',
                            color: isActive ? '#065f46' : '#b91c1c',
                          }}
                        >
                          {isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: usesShared ? '#eef2ff' : '#f1f5f9',
                            color: usesShared ? '#4338ca' : '#475569',
                          }}
                        >
                          {usesShared ? 'Using Shared Content' : 'School-Only'}
                        </span>
                      </td>
                      <td style={{ fontSize: 12.5, color: '#334155' }}>
                        <strong>{s.student_count || 0}</strong> S · <strong>{s.teacher_count || 0}</strong> T ·{' '}
                        <strong>{s.parent_count || 0}</strong> P
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-back"
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => enterSchoolAdminPortal(s.id)}
                        >
                          Enter Admin &rarr;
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
    </div>
  );
}
