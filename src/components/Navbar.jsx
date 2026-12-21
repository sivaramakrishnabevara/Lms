import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import ChangePasswordModal from './modals/ChangePasswordModal';

export default function Navbar() {
  const {
    role,
    user,
    activeSchool,
    activeView,
    switchAdminView,
    exitToSuperadminHome,
    openShowTimetableView,
    setActiveView,
    setCatalogNavIntent,
    logout,
  } = useAuth();

  const isTeacher = String(role || '').toLowerCase() === 'teacher';
  const isClerk = String(role || '').toLowerCase() === 'clerk';
  const hasSidebar = role === 'admin' || role === 'Superadmin' || isTeacher || isClerk;

  let brandTitle = user?.school_name || 'Student Portal';
  let brandSubtitle = `Adm ID: ${user?.adm_id || user?.id || ''} · Class ${user?.class_name || ''}`;
  let roleBadge = 'Student';
  let avatarLetter = (user?.name || 'S')[0].toUpperCase();
  let showTimetableBtn = !hasSidebar;

  if (role === 'Superadmin') {
    if (activeSchool) {
      brandTitle = activeSchool.school_name;
      brandSubtitle = 'School Admin View';
    } else if (activeView === 'catalog') {
      brandTitle = 'Master Library';
      brandSubtitle = 'All Schools Content';
      showTimetableBtn = false;
    } else {
      brandTitle = 'Superadmin Control';
      brandSubtitle = 'Platform Governance';
      showTimetableBtn = false;
    }
    roleBadge = 'Superadmin';
    avatarLetter = 'S';
  } else if (role === 'admin') {
    brandTitle = user?.school_name || 'School Admin';
    brandSubtitle = 'School Management Portal';
    roleBadge = 'School Admin';
    avatarLetter = (user?.name || 'A')[0].toUpperCase();
  } else if (role === 'teacher') {
    brandTitle = user?.school_name || 'Teacher Workspace';
    const teaSubParts = [user?.subject_name || 'Faculty'];
    if (user?.qualification) teaSubParts.push(user.qualification);
    brandSubtitle = teaSubParts.join(' · ');
    roleBadge = 'Teacher';
    avatarLetter = (user?.name || 'T')[0].toUpperCase();
  } else if (role === 'clerk') {
    brandTitle = user?.school_name || 'Clerk Desk';
    brandSubtitle = 'WhatsApp Circulars & Parent Messaging';
    roleBadge = 'Clerk';
    avatarLetter = (user?.name || 'C')[0].toUpperCase();
  } else if (role === 'parent') {
    brandTitle = 'Parent Portal';
    brandSubtitle = 'Children & Class Progress';
    roleBadge = 'Parent';
    avatarLetter = (user?.name || 'P')[0].toUpperCase();
  }

  function handleBrandClick() {
    if (role === 'Superadmin') {
      if (activeSchool) {
        switchAdminView('hub');
      } else {
        exitToSuperadminHome();
      }
    } else if (role === 'admin') {
      switchAdminView('hub');
    } else if (role === 'clerk') {
    brandTitle = user?.school_name || 'Clerk Desk';
    brandSubtitle = 'WhatsApp Circulars & Parent Messaging';
    roleBadge = 'Clerk';
    avatarLetter = (user?.name || 'C')[0].toUpperCase();
  } else if (role === 'parent') {
      setActiveView('parent');
    } else {
      setCatalogNavIntent((n) => ({ nonce: n.nonce + 1, folderId: 0, folderName: '' }));
      setActiveView('catalog');
    }
  }

  const [resignStatus, setResignStatus] = useState(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const menuTimerRef = useRef(null);

  function cancelMenuClose() {
    if (menuTimerRef.current) {
      clearTimeout(menuTimerRef.current);
      menuTimerRef.current = null;
    }
  }

  function scheduleMenuClose() {
    cancelMenuClose();
    menuTimerRef.current = setTimeout(() => {
      setUserMenuOpen(false);
      menuTimerRef.current = null;
    }, 1500);
  }

  useEffect(() => () => cancelMenuClose(), []);

  useEffect(() => {
    let active = true;
    if (!isTeacher) {
      setResignStatus(null);
      return undefined;
    }
    apiRequest('onboard_teacher.php?action=my_resignation')
      .then((data) => {
        if (active) setResignStatus(data?.request?.status || null);
      })
      .catch(() => {
        // ignore status fetch error
      });
    return () => {
      active = false;
    };
  }, [isTeacher, user?.id]);

  async function handleResignClick() {
    const reason = window.prompt('Enter reason for resignation (optional):');
    if (reason === null) return;
    if (
      !window.confirm(
        'Submit resignation request? Once your School Admin approves, your login will be deactivated.'
      )
    ) {
      return;
    }
    try {
      const data = await apiRequest('onboard_teacher.php?action=resign', {
        method: 'POST',
        body: { reason: reason.trim() },
      });
      setResignStatus('pending');
      window.alert(data.message || 'Resignation request submitted.');
    } catch (err) {
      window.alert(err.message || 'Could not submit resignation request.');
    }
  }

  return (
    <header className="top-bar">
      <div className="top-bar-inner">
        <button type="button" className="top-bar-brand" onClick={handleBrandClick}>
          <span className="top-bar-mark">{avatarLetter}</span>
          <span className="top-bar-titles">
            <span className="top-bar-title">{brandTitle}</span>
            <span className="top-bar-subtitle">{brandSubtitle}</span>
          </span>
        </button>

        <div className="top-bar-right">
          {showTimetableBtn && (
            <button
              type="button"
              className="top-bar-action"
              onClick={openShowTimetableView}
              title="Show Existing Timetable"
            >
              Timetable
            </button>
          )}

          <div
            className="top-bar-user-wrap"
            onMouseEnter={cancelMenuClose}
            onMouseLeave={() => {
              if (userMenuOpen) scheduleMenuClose();
            }}
            onBlur={(e) => {
              if (userMenuOpen && !e.currentTarget.contains(e.relatedTarget)) {
                scheduleMenuClose();
              }
            }}
            onFocus={cancelMenuClose}
          >
            <button
              type="button"
              className="top-bar-user-btn"
              onClick={() => setUserMenuOpen((o) => !o)}
              title="Account menu"
            >
              <div className="top-bar-avatar">{avatarLetter}</div>
              <div className="top-bar-user-meta">
                <div className="top-bar-user-name">{user?.name || 'User'}</div>
                <div className="top-bar-user-role">{roleBadge}</div>
              </div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {userMenuOpen && (
              <div className="top-bar-dropdown" role="menu">
                <button
                  type="button"
                  className="account-menu-item"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setPwModalOpen(true);
                  }}
                >
                  <span>Change Password</span>
                </button>
                <button
                  type="button"
                  className="account-menu-item danger"
                  onClick={() => {
                    setUserMenuOpen(false);
                    logout(true);
                  }}
                >
                  <span>Logout</span>
                </button>
                {isTeacher && (
                  <>
                    <div style={{ height: 1, background: '#f1f5f9', margin: '4px 6px' }} />
                    <button
                      type="button"
                      className="account-menu-item"
                      style={{
                        fontSize: 11.5,
                        color: resignStatus === 'pending' ? '#92400e' : '#94a3b8',
                        fontWeight: 500,
                      }}
                      onClick={() => {
                        setUserMenuOpen(false);
                        handleResignClick();
                      }}
                    >
                      <span>{resignStatus === 'pending' ? 'Resignation Pending' : 'Request Resignation'}</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />
    </header>
  );
}
