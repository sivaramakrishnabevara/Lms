import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function SuperadminBanner() {
  const {
    role,
    allSchools,
    activeSchool,
    activeView,
    enterSchoolAdminPortal,
    exitToSuperadminHome,
    openSuperadminMasterCatalog,
  } = useAuth();

  if (role !== 'Superadmin') return null;

  let contextLabel = 'All Schools Overview';
  if (activeSchool) {
    contextLabel = `Managing: ${activeSchool.school_name} (#${activeSchool.id})`;
  } else if (activeView === 'catalog') {
    contextLabel = 'Master Content Library (All Content)';
  }

  const showExitBtn = Boolean(activeSchool || activeView === 'catalog');

  return (
    <div className="superadmin-banner">
      <div className="superadmin-banner-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 800 }}>🛡️ Superadmin Mode</span>
          <span
            style={{
              background: 'rgba(0,0,0,0.22)',
              padding: '4px 10px',
              borderRadius: 999,
              fontWeight: 600,
            }}
          >
            {contextLabel}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn-super-exit" onClick={openSuperadminMasterCatalog}>
            📁 Master Content Library
          </button>
          <label htmlFor="superadminSchoolSwitcher" style={{ fontWeight: 600, margin: 0 }}>
            Switch School Admin:
          </label>
          <select
            id="superadminSchoolSwitcher"
            value={activeSchool ? String(activeSchool.id) : '0'}
            onChange={(e) => {
              const sid = parseInt(e.target.value, 10);
              if (!sid || sid <= 0) exitToSuperadminHome();
              else enterSchoolAdminPortal(sid);
            }}
          >
            <option value="0">-- All Schools (Superadmin Home) --</option>
            {allSchools.map((s) => (
              <option key={s.id} value={String(s.id)}>
                🏫 {s.Shortcode ? `[${s.Shortcode}] ` : ''}
                {s.school_name} (#{s.id})
              </option>
            ))}
          </select>
          {showExitBtn && (
            <button type="button" className="btn-super-exit" onClick={exitToSuperadminHome}>
              &larr; All Schools
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
