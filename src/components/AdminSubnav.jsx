import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ChangePasswordModal from './modals/ChangePasswordModal';

function Icon({ name, size = 18 }) {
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
    case 'book':
      return (
        <svg {...props}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case 'students':
      return (
        <svg {...props}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'teachers':
      return (
        <svg {...props}>
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
        </svg>
      );
    case 'userPlus':
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8.5" cy="7" r="4" />
          <line x1="20" y1="8" x2="20" y2="14" />
          <line x1="23" y1="11" x2="17" y2="11" />
        </svg>
      );
    case 'list':
      return (
        <svg {...props}>
          <line x1="8" y1="6" x2="21" y2="6" />
          <line x1="8" y1="12" x2="21" y2="12" />
          <line x1="8" y1="18" x2="21" y2="18" />
          <circle cx="4" cy="6" r="1" />
          <circle cx="4" cy="12" r="1" />
          <circle cx="4" cy="18" r="1" />
        </svg>
      );
    case 'key':
      return (
        <svg {...props}>
          <circle cx="7.5" cy="15.5" r="5.5" />
          <path d="m21 2-9.6 9.6" />
          <path d="m15.5 7.5 3 3L22 7l-3-3" />
        </svg>
      );
    case 'layers':
      return (
        <svg {...props}>
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      );
    case 'grid':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <line x1="9" y1="4" x2="9" y2="20" />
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
    case 'exit':
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    case 'message':
      return (
        <svg {...props}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case 'alert':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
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
    default:
      return null;
  }
}

const ADMIN_MENU = [
  { key: 'hub', icon: 'dashboard', label: 'Dashboard' },
  { key: 'catalog', icon: 'folder', label: 'Course Library' },
  {
    id: 'students',
    icon: 'students',
    label: 'Students',
    children: [
      { key: 'student', icon: 'userPlus', label: 'Onboard Student' },
      { key: 'studentList', icon: 'list', label: 'Student List' },
      { key: 'enroll', icon: 'key', label: 'Course Enrollment' },
      { key: 'promote', icon: 'layers', label: 'Promote / Reassign', schoolAdminOnly: true },
      { key: 'tcStudents', icon: 'exit', label: 'Exited / TC Students' },
    ],
  },
  {
    id: 'teachers',
    icon: 'teachers',
    label: 'Teachers',
    children: [
      { key: 'teacher', icon: 'userPlus', label: 'Onboard Teacher' },
      { key: 'teacherList', icon: 'list', label: 'Teacher List' },
      { key: 'teacherAttendance', icon: 'calendar', label: 'Teacher Attendance' },
      { key: 'leaveManagement', icon: 'alert', label: 'Leave & Substitutes' },
      { key: 'exitedTeachers', icon: 'exit', label: 'Exited Teachers' },
    ],
  },
  {
    id: 'academics',
    icon: 'book',
    label: 'Academics',
    children: [
      { key: 'class', icon: 'book', label: 'Manage Classes' },
      { key: 'sections', icon: 'grid', label: 'Class Sections' },
      { key: 'timetable', icon: 'calendar', label: 'Build Timetable' },
      { key: 'showTimetable', icon: 'list', label: 'View Timetable' },
    ],
  },
  { key: 'circulars', icon: 'message', label: 'Circulars (WhatsApp)' },
  { key: 'clerks', icon: 'students', label: 'Office Clerks' },
  { key: 'approvals', icon: 'alert', label: 'Approvals', hasBadge: true },
];

export function AdminSidebar() {
  const { role, activeSchool, getActiveSchoolName, user, activeView, switchAdminView, pendingApprovalsCount, exitToSuperadminHome, logout } = useAuth();
  const [pinned, setPinned] = useState(false);
  const [openGroups, setOpenGroups] = useState(() => ({ students: true }));
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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
      setMenuOpen(false);
      menuTimerRef.current = null;
    }, 1500);
  }

  useEffect(() => () => cancelMenuClose(), []);

  const isSchoolAdmin = String(role || '').toLowerCase() === 'admin';
  const show = role === 'admin' || (role === 'Superadmin' && Boolean(activeSchool));

  useEffect(() => {
    ADMIN_MENU.forEach((item) => {
      if (item.children && item.children.some((c) => c.key === activeView)) {
        setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
      }
    });
  }, [activeView]);

  if (!show) return null;

  const schoolName = getActiveSchoolName() || 'School LMS';
  const roleLabel = isSchoolAdmin ? 'School Admin' : 'Superadmin';
  const avatarLetter = (user?.name || roleLabel || 'A')[0].toUpperCase();

  function toggleGroup(id) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <aside className={`one-sidebar ${pinned ? 'pinned' : ''}`} aria-label="Admin Navigation">
      <div className="one-sb-header">
        <div className="one-sb-brand">
          <div className="one-sb-logo">
            <Icon name="shield" size={20} />
          </div>
          <span className="one-sb-brand-text">School LMS</span>
        </div>
        <button
          type="button"
          className="one-sb-pin-btn"
          onClick={() => setPinned((p) => !p)}
          title={pinned ? 'Collapse sidebar (hover to expand)' : 'Keep sidebar expanded'}
        >
          <Icon name={pinned ? 'chevronLeft' : 'chevronRight'} size={15} />
        </button>
      </div>

      <div className="one-sb-scroll">
        {ADMIN_MENU.map((item) => {
          if (item.children) {
            const visibleChildren = item.children.filter((c) => !c.schoolAdminOnly || isSchoolAdmin);
            const groupViewKey = `group:${item.id}`;
            const hasActiveChild = activeView === groupViewKey || visibleChildren.some((c) => c.key === activeView);
            const isOpen = Boolean(openGroups[item.id]);
            return (
              <div key={item.id} className="one-sb-item">
                <button
                  type="button"
                  className={`one-sb-row ${hasActiveChild ? 'active-green' : ''}`}
                  onClick={() => {
                    switchAdminView(groupViewKey);
                    setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
                  }}
                  title={item.label}
                >
                  <span className="one-sb-row-left">
                    <span className="one-sb-icon">
                      <Icon name={item.icon} />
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
                      toggleGroup(item.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleGroup(item.id);
                      }
                    }}
                  >
                    <Icon name="chevronDown" size={16} />
                  </span>
                </button>
                <div className={`one-sb-submenu ${isOpen ? 'open' : ''}`}>
                  {visibleChildren.map((child) => (
                    <button
                      key={child.key}
                      type="button"
                      className={`one-sb-child ${activeView === child.key ? 'active-child' : ''}`}
                      onClick={() => switchAdminView(child.key)}
                    >
                      <span className="one-sb-icon">
                        <Icon name={child.icon} size={16} />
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
                onClick={() => switchAdminView(item.key)}
                title={item.label}
              >
                <span className="one-sb-row-left">
                  <span className="one-sb-icon">
                    <Icon name={item.icon} />
                  </span>
                  <span className="one-sb-label">{item.label}</span>
                </span>
                {item.hasBadge && pendingApprovalsCount > 0 && (
                  <span className="one-sb-badge">{pendingApprovalsCount}</span>
                )}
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
              <Icon name="lock" size={16} />
              <span>Change Password</span>
            </button>
            {isSchoolAdmin ? (
              <button
                type="button"
                className="account-menu-item danger"
                onClick={() => {
                  setMenuOpen(false);
                  logout(true);
                }}
              >
                <Icon name="exit" size={16} />
                <span>Logout</span>
              </button>
            ) : (
              <button
                type="button"
                className="account-menu-item"
                style={{ color: '#4f46e5' }}
                onClick={() => {
                  setMenuOpen(false);
                  exitToSuperadminHome();
                }}
              >
                <Icon name="chevronLeft" size={16} />
                <span>Back to Superadmin</span>
              </button>
            )}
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
            <div className="one-sb-footer-name" title={schoolName}>
              {schoolName}
            </div>
            <div className="one-sb-footer-role">{roleLabel}</div>
          </div>
        </button>
      </div>
      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />
    </aside>
  );
}

export default function AdminSubnav() {
  const { role, activeSchool, activeView, switchAdminView, pendingApprovalsCount } = useAuth();
  const show = role === 'admin' || (role === 'Superadmin' && Boolean(activeSchool));
  if (!show) return null;

  const isSchoolAdmin = String(role || '').toLowerCase() === 'admin';
  const flatItems = ADMIN_MENU.flatMap((item) =>
    item.children
      ? item.children.filter((c) => !c.schoolAdminOnly || isSchoolAdmin)
      : [item]
  );

  return (
    <nav className="admin-mobile-nav" aria-label="Admin Mobile Navigation">
      {flatItems.map((tab) => (
        <button
          key={tab.key}
          type="button"
          className={`mobile-nav-pill ${activeView === tab.key ? 'active' : ''}`}
          onClick={() => switchAdminView(tab.key)}
        >
          <span>{tab.label}</span>
          {tab.hasBadge && pendingApprovalsCount > 0 && (
            <span className="one-sb-badge" style={{ opacity: 1, width: 'auto', marginLeft: 4 }}>
              {pendingApprovalsCount}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}
