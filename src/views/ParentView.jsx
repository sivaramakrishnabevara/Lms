import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

export default function ParentView() {
  const {
    user,
    parentSchools,
    setParentSchools,
    activeParentSchool,
    setActiveParentSchool,
    setActiveStudentIdForBrowse,
    setActiveView,
    setCatalogNavIntent,
    getActiveSchoolName,
  } = useAuth();

  const [childrenList, setChildrenList] = useState([]);
  const [loadingChildren, setLoadingChildren] = useState(false);
  const [alert, setAlert] = useState(null);
  const [showingSelector, setShowingSelector] = useState(false);

  async function loadChildrenForSchool(schoolId, schoolsList = parentSchools) {
    const sid = parseInt(schoolId, 10);
    if (!sid || sid <= 0) {
      sessionStorage.removeItem('lms_parent_school_id');
      setActiveParentSchool(null);
      setShowingSelector(true);
      return;
    }

    const foundSchool = schoolsList.find((s) => Number(s.school_id) === sid);
    setActiveParentSchool(foundSchool || { school_id: sid, school_name: `School #${sid}` });
    sessionStorage.setItem('lms_parent_school_id', String(sid));
    setShowingSelector(false);
    setLoadingChildren(true);

    try {
      const mobile = user?.mobile_no || user?.phone || user?.username || '';
      const data = await apiRequest(
        `parent_api.php?action=children&mobile_no=${encodeURIComponent(mobile)}&parent_id=${user?.id || 0}&school_id=${sid}`
      );
      setChildrenList(Array.isArray(data.children) ? data.children : []);
    } catch (err) {
      setAlert({ type: 'danger', message: `Error loading children: ${err.message}` });
      setChildrenList([]);
    } finally {
      setLoadingChildren(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      let list = parentSchools;
      if (!list || list.length === 0) {
        try {
          const mobile = user?.mobile_no || user?.phone || user?.username || '';
          const data = await apiRequest(
            `parent_api.php?action=schools&mobile_no=${encodeURIComponent(mobile)}&parent_id=${user?.id || 0}`
          );
          list = Array.isArray(data.schools) ? data.schools : [];
          if (!cancelled) setParentSchools(list);
        } catch {
          list = [];
        }
      }
      if (cancelled) return;

      if (list.length > 1) {
        const saved = sessionStorage.getItem('lms_parent_school_id');
        if (saved && list.some((s) => Number(s.school_id) === Number(saved))) {
          await loadChildrenForSchool(saved, list);
        } else {
          setShowingSelector(true);
        }
      } else if (list.length === 1) {
        await loadChildrenForSchool(list[0].school_id, list);
      } else {
        setShowingSelector(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openChildCatalog(ch) {
    setActiveStudentIdForBrowse(Number(ch.id));
    setCatalogNavIntent((n) => ({
      nonce: n.nonce + 1,
      folderId: 0,
      folderName: '',
      customTitle: `${ch.name} · Class ${ch.class_name || ch.class_id}`,
      customSubtitle: `Parent Read-Only View (${getActiveSchoolName()})`,
    }));
    setActiveView('catalog');
  }

  const activeSchoolName = getActiveSchoolName();

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">👨‍👩‍👧 Parent Portal</h1>
          <p className="page-subtitle">View your children's details and learning materials.</p>
        </div>
        {parentSchools.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label htmlFor="parentHeaderSchoolSwitch" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
              School:
            </label>
            <select
              id="parentHeaderSchoolSwitch"
              value={activeParentSchool ? String(activeParentSchool.school_id) : '0'}
              onChange={(e) => loadChildrenForSchool(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                border: '1px solid var(--border)',
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              <option value="0">-- Choose School --</option>
              {parentSchools.map((sc) => (
                <option key={sc.school_id} value={String(sc.school_id)}>
                  {sc.school_name} ({sc.child_count} child{Number(sc.child_count) === 1 ? '' : 'ren'})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <StatusAlert alert={alert} />

      {showingSelector && parentSchools.length > 1 && (
        <div className="parent-section-box">
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>🏫 Select a School</h3>
          <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>
            Your mobile number is linked to children in multiple schools. Select which school you want to view:
          </p>
          <div className="child-card-grid">
            {parentSchools.map((sc) => (
              <div
                key={sc.school_id}
                className="child-card"
                style={{ cursor: 'pointer' }}
                onClick={() => loadChildrenForSchool(sc.school_id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 26 }}>🏫</span>
                  <span className="school-badge-pill">
                    {sc.child_count} Child{Number(sc.child_count) === 1 ? '' : 'ren'}
                  </span>
                </div>
                <div>
                  <h4 style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)' }}>{sc.school_name}</h4>
                  <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>{sc.school_address || ''}</p>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#d97706' }}>
                  View Children in This School &rarr;
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!showingSelector && (
        <div className="parent-section-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Children at {activeSchoolName}</h3>
              <p style={{ fontSize: 13, color: 'var(--muted)' }}>Showing children enrolled in this school only.</p>
            </div>
            <span className="school-badge-pill">🏫 {activeSchoolName}</span>
          </div>

          <div className="child-card-grid">
            {loadingChildren ? (
              <p style={{ color: 'var(--muted)' }}>Loading children...</p>
            ) : childrenList.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>
                {parentSchools.length === 0
                  ? 'No schools or children linked to this parent account yet.'
                  : 'No children enrolled in this school.'}
              </p>
            ) : (
              childrenList.map((ch) => (
                <div key={ch.id} className="child-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 26 }}>🎓</span>
                    <span className="school-badge-pill">Adm #{ch.adm_id}</span>
                  </div>
                  <div>
                    <h4 style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)' }}>{ch.name}</h4>
                    <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
                      Class {ch.class_name || ch.class_id} &middot; {ch.school_name || activeSchoolName}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-watch"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => openChildCatalog(ch)}
                  >
                    📚 Browse Class Lectures &rarr;
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
