import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredAuth, setUnauthorizedHandler } from '../utils/api';

const AuthContext = createContext(null);

function normalizeRole(rawRole) {
  const norm = String(rawRole || 'student').trim().toLowerCase();
  return norm === 'superadmin' ? 'Superadmin' : norm;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const stored = getStoredAuth();
    if (!stored || !stored.token || !stored.user) return null;
    return {
      token: stored.token,
      role: normalizeRole(stored.role || stored.user?.role),
      user: stored.user,
      schools: Array.isArray(stored.schools) ? stored.schools : stored.user?.schools || [],
    };
  });

  const [verifyingSession, setVerifyingSession] = useState(() => Boolean(session?.token));
  const [activeView, setActiveView] = useState(() => {
    try {
      return sessionStorage.getItem('lms_active_view') || 'catalog';
    } catch {
      return 'catalog';
    }
  });
  const [previousView, setPreviousView] = useState('catalog');

  const [allSchools, setAllSchools] = useState([]);
  const [activeSchool, setActiveSchool] = useState(null);
  const [parentSchools, setParentSchools] = useState([]);
  const [activeParentSchool, setActiveParentSchool] = useState(null);
  const [activeStudentIdForBrowse, setActiveStudentIdForBrowse] = useState(0);
  const [selectedContentGroup, setSelectedContentGroup] = useState(null);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [catalogNavIntent, setCatalogNavIntent] = useState({ nonce: 0, folderId: 0, folderName: '' });
  const [catalogRefreshTick, setCatalogRefreshTick] = useState(0);

  const logout = useCallback((confirmFirst = false) => {
    if (confirmFirst && !window.confirm('Are you sure you want to log out?')) {
      return;
    }
    localStorage.removeItem('lms_auth');
    localStorage.removeItem('lms_student');
    sessionStorage.removeItem('lms_super_school_id');
    sessionStorage.removeItem('lms_parent_school_id');
    sessionStorage.removeItem('lms_active_view');
    setSession(null);
    setAllSchools([]);
    setActiveSchool(null);
    setParentSchools([]);
    setActiveParentSchool(null);
    setActiveStudentIdForBrowse(0);
    setSelectedContentGroup(null);
    setPendingApprovalsCount(0);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => logout(false));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const role = session?.role || 'student';
  const user = session?.user || null;
  const token = session?.token || '';
  const isAdminLike = role === 'admin' || role === 'Superadmin';

  const getActiveSchoolId = useCallback(() => {
    if (role === 'Superadmin') {
      return activeSchool ? Number(activeSchool.id) : 0;
    }
    if (role === 'parent') {
      return activeParentSchool ? Number(activeParentSchool.school_id) : Number(user?.school_id || 0);
    }
    return Number(user?.school_id || 0);
  }, [role, activeSchool, activeParentSchool, user]);

  const getActiveSchoolName = useCallback(() => {
    if (role === 'Superadmin') {
      return activeSchool ? activeSchool.school_name : 'All Schools';
    }
    if (role === 'parent' && activeParentSchool) {
      return activeParentSchool.school_name;
    }
    const sid = getActiveSchoolId();
    return user?.school_name || (sid ? `School #${sid}` : 'LMS Platform');
  }, [role, activeSchool, activeParentSchool, user, getActiveSchoolId]);

  const getSchoolFilterQuerySuffix = useCallback(() => {
    const sid = getActiveSchoolId();
    if (role === 'Superadmin') {
      return sid > 0 ? `&school_id=${sid}` : '';
    }
    if (role === 'parent') {
      const stuId = Number(activeStudentIdForBrowse || 0);
      return `${stuId > 0 ? `&stu_id=${stuId}` : ''}${sid > 0 ? `&school_id=${sid}` : ''}`;
    }
    if (role === 'student' && user?.id) {
      return `&stu_id=${Number(user.id)}${sid > 0 ? `&school_id=${sid}` : ''}`;
    }
    if (role === 'teacher' && user?.id) {
      return `${sid > 0 ? `&school_id=${sid}` : ''}&teacher_id=${Number(user.id)}`;
    }
    return sid > 0 ? `&school_id=${sid}` : '';
  }, [role, activeStudentIdForBrowse, user, getActiveSchoolId]);

  const canModifyContentItem = useCallback(
    (createdBy) => {
      if (role === 'Superadmin') return true;
      const owner = String(createdBy || 'Superadmin').trim().toLowerCase();
      if (!owner || owner === 'superadmin') return false;
      const mySchool = String(user?.school_name || getActiveSchoolName() || '').trim().toLowerCase();
      return mySchool !== '' && owner === mySchool;
    },
    [role, user, getActiveSchoolName]
  );

  const getCreatorContextForMutations = useCallback(() => {
    if (role === 'Superadmin') {
      if (activeSchool) {
        return {
          school_id: Number(activeSchool.id || 0),
          created_by: activeSchool.school_name || 'Superadmin',
        };
      }
      if (selectedContentGroup) {
        return {
          school_id: Number(selectedContentGroup.school_id || 0),
          created_by: selectedContentGroup.group_key || 'Superadmin',
        };
      }
      return { school_id: 0, created_by: 'Superadmin' };
    }
    return {
      school_id: getActiveSchoolId(),
      created_by: getActiveSchoolName(),
    };
  }, [role, activeSchool, selectedContentGroup, getActiveSchoolId, getActiveSchoolName]);

  const loadPendingApprovalsBadge = useCallback(
    async (explicitSid = null) => {
      if (!isAdminLike) return;
      try {
        const sid = explicitSid !== null ? Number(explicitSid) : getActiveSchoolId();
        const data = await apiRequest(`index.php?action=list_delete_requests${sid > 0 ? `&school_id=${sid}` : ''}`);
        const count = (data.requests || []).filter((r) => r.status === 'pending').length;
        setPendingApprovalsCount(count);
      } catch {
        // ignore badge failure
      }
    },
    [isAdminLike, getActiveSchoolId]
  );

  const loadSuperadminSchools = useCallback(async () => {
    try {
      const data = await apiRequest('school_onboard.php');
      const list = Array.isArray(data.schools) ? data.schools : [];
      setAllSchools(list);
      return list;
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    if (!session?.token || verifyingSession) return;
    try {
      if (activeView) {
        sessionStorage.setItem('lms_active_view', activeView);
      }
    } catch {
      // ignore storage errors
    }
  }, [session?.token, verifyingSession, activeView]);

  const bootstrapRoleWorkspace = useCallback(
    async (sess) => {
      let savedView = '';
      try {
        savedView = sessionStorage.getItem('lms_active_view') || '';
      } catch {
        savedView = '';
      }

      const r = normalizeRole(sess.role);
      if (r === 'Superadmin') {
        const schools = await loadSuperadminSchools();
        const savedSid = sessionStorage.getItem('lms_super_school_id');
        if (savedSid && Number(savedSid) > 0) {
          const found = schools.find((s) => Number(s.id) === Number(savedSid));
          if (found) {
            setActiveSchool(found);
            const allowedImpersonated = [
              'hub', 'catalog', 'class', 'sections', 'timetable', 'showTimetable',
              'enroll', 'student', 'studentList', 'tcStudents', 'teacher', 'teacherList',
              'teacherAttendance', 'leaveManagement', 'exitedTeachers', 'circulars', 'clerks', 'approvals',
              'group:students', 'group:teachers', 'group:academics',
            ];
            setActiveView(allowedImpersonated.includes(savedView) ? savedView : 'hub');
            loadPendingApprovalsBadge(found.id);
            return;
          }
        }
        setActiveSchool(null);
        const allowedSa = [
          'saDashboard', 'superadmin', 'saOnboardSchool', 'catalog',
          'saTeachers', 'saStudents', 'saExitedTeachers', 'saTcStudents',
          'group:saDirectory',
        ];
        setActiveView(allowedSa.includes(savedView) ? savedView : 'saDashboard');
      } else if (r === 'admin') {
        const allowedAdmin = [
          'hub', 'catalog', 'class', 'sections', 'timetable', 'showTimetable',
          'enroll', 'student', 'studentList', 'promote', 'tcStudents',
          'teacher', 'teacherList', 'teacherAttendance', 'leaveManagement', 'exitedTeachers', 'circulars', 'clerks', 'approvals',
          'group:students', 'group:teachers', 'group:academics',
        ];
        setActiveView(allowedAdmin.includes(savedView) ? savedView : 'hub');
        loadPendingApprovalsBadge(sess.user?.school_id || 0);
      } else if (r === 'clerk') {
        const allowedClerk = ['circulars', 'teacherAttendance', 'leaveManagement'];
        setActiveView(allowedClerk.includes(savedView) ? savedView : 'circulars');
      } else if (r === 'teacher') {
        const allowedTeacher = [
          'teacherDashboard', 'teacherAssignments', 'teacherMarks', 'teacherLeave',
          'catalog', 'showTimetable', 'group:progress',
        ];
        const nextView = allowedTeacher.includes(savedView) ? savedView : 'catalog';
        if (nextView === 'catalog') {
          setCatalogNavIntent((n) => ({ nonce: n.nonce + 1, folderId: 0, folderName: '' }));
        }
        setActiveView(nextView);
      } else if (r === 'parent') {
        setParentSchools(Array.isArray(sess.schools) ? sess.schools : []);
        setActiveView(savedView === 'showTimetable' ? 'showTimetable' : 'parent');
      } else {
        setActiveStudentIdForBrowse(Number(sess.user?.id || 0));
        const nextView = savedView === 'showTimetable' ? 'showTimetable' : 'catalog';
        if (nextView === 'catalog') {
          setCatalogNavIntent((n) => ({ nonce: n.nonce + 1, folderId: 0, folderName: '' }));
        }
        setActiveView(nextView);
      }
    },
    [loadSuperadminSchools, loadPendingApprovalsBadge]
  );

  useEffect(() => {
    let cancelled = false;
    async function verifyOnLoad() {
      if (!session?.token) {
        setVerifyingSession(false);
        return;
      }
      try {
        await apiRequest('api/auth/verify_token.php', { token: session.token });
        if (!cancelled) {
          await bootstrapRoleWorkspace(session);
        }
      } catch {
        if (!cancelled) {
          logout(false);
        }
      } finally {
        if (!cancelled) {
          setVerifyingSession(false);
        }
      }
    }
    verifyOnLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const completeLogin = useCallback(
    async (data) => {
      const userObj = data.user || {};
      const resolvedRole = normalizeRole(data.role || userObj.role || 'student');
      const authData = {
        token: data.token || '',
        role: resolvedRole,
        user: userObj,
        schools: data.schools || userObj.schools || [],
        login_time: new Date().toISOString(),
      };
      localStorage.setItem('lms_auth', JSON.stringify(authData));
      localStorage.setItem('lms_student', JSON.stringify(userObj));
      setSession({
        token: authData.token,
        role: resolvedRole,
        user: userObj,
        schools: authData.schools,
      });
      await bootstrapRoleWorkspace({
        token: authData.token,
        role: resolvedRole,
        user: userObj,
        schools: authData.schools,
      });
    },
    [bootstrapRoleWorkspace]
  );

  const switchAdminView = useCallback(
    (viewKey) => {
      if (viewKey === 'catalog') {
        setCatalogNavIntent((n) => ({ nonce: n.nonce + 1, folderId: 0, folderName: '' }));
      }
      if (viewKey === 'hub') {
        loadPendingApprovalsBadge();
      }
      setActiveView(viewKey);
    },
    [loadPendingApprovalsBadge]
  );

  const enterSchoolAdminPortal = useCallback(
    (schoolId) => {
      const school = allSchools.find((s) => Number(s.id) === Number(schoolId));
      if (!school) return;
      setActiveSchool(school);
      setSelectedContentGroup(null);
      sessionStorage.setItem('lms_super_school_id', String(school.id));
      loadPendingApprovalsBadge(school.id);
      setActiveView('hub');
    },
    [allSchools, loadPendingApprovalsBadge]
  );

  const exitToSuperadminHome = useCallback(() => {
    setActiveSchool(null);
    setSelectedContentGroup(null);
    sessionStorage.removeItem('lms_super_school_id');
    setActiveView('saDashboard');
    loadSuperadminSchools();
  }, [loadSuperadminSchools]);

  const openSuperadminMasterCatalog = useCallback(() => {
    if (role !== 'Superadmin') return;
    setActiveSchool(null);
    setSelectedContentGroup(null);
    sessionStorage.removeItem('lms_super_school_id');
    setCatalogNavIntent((n) => ({ nonce: n.nonce + 1, folderId: 0, folderName: '' }));
    setActiveView('catalog');
  }, [role]);

  const openShowTimetableView = useCallback(() => {
    if (activeView !== 'showTimetable') {
      setPreviousView(activeView);
    }
    setActiveView('showTimetable');
  }, [activeView]);

  const closeShowTimetableView = useCallback(() => {
    if (role === 'admin' || (role === 'Superadmin' && activeSchool)) {
      setActiveView('hub');
      return;
    }
    if (role === 'parent') {
      setActiveView('parent');
      return;
    }
    setActiveView(previousView && previousView !== 'showTimetable' ? previousView : 'catalog');
  }, [role, activeSchool, previousView]);

  const updateSuperadminContentPrefInState = useCallback(
    (sid, enabled) => {
      const val = enabled ? 1 : 0;
      setAllSchools((prev) =>
        prev.map((s) => (Number(s.id) === Number(sid) ? { ...s, include_superadmin_content: val } : s))
      );
      setActiveSchool((prev) =>
        prev && Number(prev.id) === Number(sid) ? { ...prev, include_superadmin_content: val } : prev
      );
      if (role === 'admin') {
        setSession((prev) => {
          if (!prev?.user) return prev;
          const next = { ...prev, user: { ...prev.user, include_superadmin_content: val } };
          try {
            const raw = localStorage.getItem('lms_auth');
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed?.user) {
                parsed.user.include_superadmin_content = val;
                localStorage.setItem('lms_auth', JSON.stringify(parsed));
              }
            }
          } catch {
            // ignore
          }
          return next;
        });
      }
    },
    [role]
  );

  const bumpCatalogRefresh = useCallback(() => {
    setCatalogRefreshTick((t) => t + 1);
  }, []);

  const value = {
    session,
    verifyingSession,
    isAuthenticated: Boolean(session?.token && session?.user),
    role,
    user,
    token,
    isAdminLike,
    activeView,
    setActiveView,
    switchAdminView,
    allSchools,
    setAllSchools,
    loadSuperadminSchools,
    activeSchool,
    setActiveSchool,
    enterSchoolAdminPortal,
    exitToSuperadminHome,
    openSuperadminMasterCatalog,
    parentSchools,
    setParentSchools,
    activeParentSchool,
    setActiveParentSchool,
    activeStudentIdForBrowse,
    setActiveStudentIdForBrowse,
    selectedContentGroup,
    setSelectedContentGroup,
    pendingApprovalsCount,
    loadPendingApprovalsBadge,
    catalogNavIntent,
    setCatalogNavIntent,
    catalogRefreshTick,
    bumpCatalogRefresh,
    getActiveSchoolId,
    getActiveSchoolName,
    getSchoolFilterQuerySuffix,
    canModifyContentItem,
    getCreatorContextForMutations,
    openShowTimetableView,
    closeShowTimetableView,
    updateSuperadminContentPrefInState,
    completeLogin,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
