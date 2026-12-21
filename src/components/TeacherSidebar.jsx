import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import ChangePasswordModal from './modals/ChangePasswordModal';

function TIcon({ name, size = 18 }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.85,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };
  switch (name) {
    case 'shield':
      return (
        <svg {...props}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'dashboard':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'folder':
      return (
        <svg {...props}>
          <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
      );
    case 'activity':
      return (
        <svg {...props}>
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      );
    case 'check':
      return (
        <svg {...props}>
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case 'award':
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="7" />
          <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case 'chevronDown':
      return (
        <svg {...props} width={16} height={16}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      );
    case 'chevronLeft':
      return (
        <svg {...props} width={16} height={16}>
          <polyline points="15 18 9 12 15 6" />
        </svg>
      );
    case 'chevronRight':
      return (
        <svg {...props} width={16} height={16}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...props}>
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case 'exit':
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    default:
      return null;
  }
}

const TEACHER_MENU = [
  { key: 'teacherDashboard', icon: 'dashboard', label: 'Dashboard' },
  { key: 'catalog', icon: 'folder', label: 'My Library' },
  {
    id: 'progress',
    icon: 'activity',
    label: 'Class Progress',
    children: [
      { key: 'teacherAssignments', icon: 'check', label: 'Assignment Status' },
      { key: 'teacherMarks', icon: 'award', label: 'Student MCQ Marks' },
    ],
  },
  { key: 'teacherLeave', icon: 'check', label: 'Leave Requests' },
  { key: 'showTimetable', icon: 'calendar', label: 'Timetable' },
];

export function TeacherSidebar() {
  const { role, user, activeView, setActiveView, openShowTimetableView, logout } = useAuth();
  const [pinned, setPinned] = useState(false);
  const [openGroups, setOpenGroups] = useState(() => ({ progress: true }));
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [resignStatus, setResignStatus] = useState(null);
  const menuTimerRef = useRef(null);

  const isTeacherRole = String(role || '').toLowerCase() === 'teacher';

  useEffect(() => {
    let active = true;
    if (!isTeacherRole) {
      setResignStatus(null);
      return undefined;
    }
    apiRequest('onboard_teacher.php?action=my_resignation')
      .then((data) => {
        if (active) setResignStatus(data?.request?.status || null);
      })
      .catch(() => {
        // ignore status error
      });
    return () => {
      active = false;
    };
  }, [isTeacherRole, user?.id]);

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

  function cancelMenuClose() {
    if (menuTimerRef.current) {
      clearTimeout(menuTimerRef.current);
      menuTimerRef.current = null;
    }
  }

  function scheduleMenuClose() {
    cancelMenuClose();
    menuTimerRef.current = setTimeout(() => {
      setMenuOpen(false);
      menuTimerRef.current = null;
    }, 1500);
  }

  useEffect(() => () => cancelMenuClose(), []);

  useEffect(() => {
    TEACHER_MENU.forEach((item) => {
      if (item.children && item.children.some((c) => c.key === activeView)) {
        setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
      }
    });
  }, [activeView]);

  if (String(role || '').toLowerCase() !== 'teacher') return null;

  function handleNav(key) {
    if (key === 'showTimetable') {
      openShowTimetableView();
    } else {
      setActiveView(key);
    }
  }

  const teacherName = user?.name || 'Faculty';
  const avatarLetter = (teacherName || 'T')[0].toUpperCase();

  return (
    <aside className={`one-sidebar ${pinned ? 'pinned' : ''}`} aria-label="Teacher Navigation">
      <div className="one-sb-header">
        <div className="one-sb-brand">
          <div className="one-sb-logo">
            <TIcon name="shield" size={20} />
          </div>
          <span className="one-sb-brand-text">Teacher LMS</span>
        </div>
        <button
          type="button"
          className="one-sb-pin-btn"
          onClick={() => setPinned((p) => !p)}
          title={pinned ? 'Collapse sidebar (hover to expand)' : 'Keep sidebar expanded'}
        >
          <TIcon name={pinned ? 'chevronLeft' : 'chevronRight'} size={15} />
        </button>
      </div>

      <div className="one-sb-scroll">
        {TEACHER_MENU.map((item) => {
          if (item.children) {
            const groupViewKey = `group:${item.id}`;
            const hasActiveChild = activeView === groupViewKey || item.children.some((c) => c.key === activeView);
            const isOpen = Boolean(openGroups[item.id]);
            return (
              <div key={item.id} className="one-sb-item">
                <button
                  type="button"
                  className={`one-sb-row ${hasActiveChild ? 'active-green' : ''}`}
                  onClick={() => {
                    setActiveView(groupViewKey);
                    setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
                  }}
                  title={item.label}
                >
                  <span className="one-sb-row-left">
                    <span className="one-sb-icon">
                      <TIcon name={item.icon} />
                    </span>
                    <span className="one-sb-label">{item.label}</span>
                  </span>
                  <span
                    className={`one-sb-chevron ${isOpen ? 'open' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-label={isOpen ? `Collapse ${item.label}` : `Expand ${item.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenGroups((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        setOpenGroups((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                      }
                    }}
                  >
                    <TIcon name="chevronDown" size={16} />
                  </span>
                </button>
                <div className={`one-sb-submenu ${isOpen ? 'open' : ''}`}>
                  {item.children.map((child) => (
                    <button
                      key={child.key}
                      type="button"
                      className={`one-sb-child ${activeView === child.key ? 'active-child' : ''}`}
                      onClick={() => handleNav(child.key)}
                    >
                      <span className="one-sb-icon">
                        <TIcon name={child.icon} size={16} />
                      </span>
                      <span>{child.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          }

          const isActive = activeView === item.key;
          return (
            <div key={item.key} className="one-sb-item">
              <button
                type="button"
                className={`one-sb-row ${isActive ? 'active-green' : ''}`}
                onClick={() => handleNav(item.key)}
                title={item.label}
              >
                <span className="one-sb-row-left">
                  <span className="one-sb-icon">
                    <TIcon name={item.icon} />
                  </span>
                  <span className="one-sb-label">{item.label}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <div
        className="one-sb-footer-wrap"
        onMouseEnter={cancelMenuClose}
        onMouseLeave={() => {
          if (menuOpen) scheduleMenuClose();
        }}
        onBlur={(e) => {
          if (menuOpen && !e.currentTarget.contains(e.relatedTarget)) {
            scheduleMenuClose();
          }
        }}
        onFocus={cancelMenuClose}
      >
        {menuOpen && (
          <div className="one-sb-popover" role="menu">
            <button
              type="button"
              className="account-menu-item"
              onClick={() => {
                setMenuOpen(false);
                setPwModalOpen(true);
              }}
            >
              <TIcon name="lock" size={16} />
              <span>Change Password</span>
            </button>
            <button
              type="button"
              className="account-menu-item danger"
              onClick={() => {
                setMenuOpen(false);
                logout(true);
              }}
            >
              <TIcon name="exit" size={16} />
              <span>Logout</span>
            </button>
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
                setMenuOpen(false);
                handleResignClick();
              }}
            >
              <span>{resignStatus === 'pending' ? 'Resignation Pending' : 'Request Resignation'}</span>
            </button>
          </div>
        )}
        <button
          type="button"
          className="one-sb-footer-btn"
          onClick={() => setMenuOpen((o) => !o)}
          title="Account options"
        >
          <div className="one-sb-avatar">{avatarLetter}</div>
          <div className="one-sb-footer-text">
            <div className="one-sb-footer-name" title={teacherName}>
              {teacherName}
            </div>
            <div className="one-sb-footer-role">{user?.subject_name || 'Faculty'}</div>
          </div>
        </button>
      </div>
      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />
    </aside>
  );
}

export default function TeacherSubnav() {
  const { role, activeView, setActiveView, openShowTimetableView } = useAuth();
  if (String(role || '').toLowerCase() !== 'teacher') return null;

  const flatItems = TEACHER_MENU.flatMap((item) => (item.children ? item.children : [item]));

  function handleNav(key) {
    if (key === 'showTimetable') {
      openShowTimetableView();
    } else {
      setActiveView(key);
    }
  }

  return (
    <nav className="admin-mobile-nav" aria-label="Teacher Mobile Navigation">
      {flatItems.map((tab) => (
        <button
          key={tab.key}
          type="button"
          className={`mobile-nav-pill ${activeView === tab.key ? 'active' : ''}`}
          onClick={() => handleNav(tab.key)}
        >
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
