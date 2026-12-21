import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ChangePasswordModal from './modals/ChangePasswordModal';

function CIcon({ name, size = 18 }) {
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
    case 'check':
      return (
        <svg {...props}>
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case 'message':
      return (
        <svg {...props}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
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
    default:
      return null;
  }
}

export function ClerkSidebar() {
  const { role, user, activeView, setActiveView, logout } = useAuth();
  const [pinned, setPinned] = useState(false);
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

  if (String(role || '').toLowerCase() !== 'clerk') return null;

  const displayName = user?.name || 'Clerk';
  const avatarLetter = (displayName || 'C')[0].toUpperCase();

  return (
    <aside className={`one-sidebar ${pinned ? 'pinned' : ''}`} aria-label="Clerk Navigation">
      <div className="one-sb-header">
        <div className="one-sb-brand">
          <div className="one-sb-logo">
            <CIcon name="shield" size={20} />
          </div>
          <span className="one-sb-brand-text">Clerk Desk</span>
        </div>
        <button
          type="button"
          className="one-sb-pin-btn"
          onClick={() => setPinned((p) => !p)}
          title={pinned ? 'Collapse sidebar (hover to expand)' : 'Keep sidebar expanded'}
        >
          <CIcon name={pinned ? 'chevronLeft' : 'chevronRight'} size={15} />
        </button>
      </div>

      <div className="one-sb-scroll">
        <div className="one-sb-item">
          <button
            type="button"
            className={`one-sb-row ${activeView === 'circulars' ? 'active-green' : ''}`}
            onClick={() => setActiveView('circulars')}
            title="WhatsApp Circulars"
          >
            <span className="one-sb-row-left">
              <span className="one-sb-icon">
                <CIcon name="message" />
              </span>
              <span className="one-sb-label">WhatsApp Circulars</span>
            </span>
          </button>
        </div>
        <div className="one-sb-item">
          <button
            type="button"
            className={`one-sb-row ${activeView === 'teacherAttendance' ? 'active-green' : ''}`}
            onClick={() => setActiveView('teacherAttendance')}
            title="Teacher Attendance"
          >
            <span className="one-sb-row-left">
              <span className="one-sb-icon">
                <CIcon name="check" />
              </span>
              <span className="one-sb-label">Teacher Attendance</span>
            </span>
          </button>
        </div>
        <div className="one-sb-item">
          <button
            type="button"
            className={`one-sb-row ${activeView === 'leaveManagement' ? 'active-green' : ''}`}
            onClick={() => setActiveView('leaveManagement')}
            title="Leave & Substitutes"
          >
            <span className="one-sb-row-left">
              <span className="one-sb-icon">
                <CIcon name="shield" />
              </span>
              <span className="one-sb-label">Leave &amp; Substitutes</span>
            </span>
          </button>
        </div>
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
              <CIcon name="lock" size={16} />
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
              <CIcon name="exit" size={16} />
              <span>Logout</span>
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
            <div className="one-sb-footer-name" title={displayName}>
              {displayName}
            </div>
            <div className="one-sb-footer-role">Office Clerk</div>
          </div>
        </button>
      </div>
      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />
    </aside>
  );
}

export default function ClerkSubnav() {
  const { role, activeView, setActiveView } = useAuth();
  if (String(role || '').toLowerCase() !== 'clerk') return null;

  return (
    <nav className="admin-mobile-nav" aria-label="Clerk Mobile Navigation">
      <button
        type="button"
        className={`mobile-nav-pill ${activeView === 'circulars' ? 'active' : ''}`}
        onClick={() => setActiveView('circulars')}
      >
        <span>WhatsApp Circulars</span>
      </button>
      <button
        type="button"
        className={`mobile-nav-pill ${activeView === 'teacherAttendance' ? 'active' : ''}`}
        onClick={() => setActiveView('teacherAttendance')}
      >
        <span>Teacher Attendance</span>
      </button>
    </nav>
  );
}
