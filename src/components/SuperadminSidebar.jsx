import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ChangePasswordModal from './modals/ChangePasswordModal';

function SIcon({ name, size = 18 }) {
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
    case 'schools':
      return (
        <svg {...props}>
          <path d="M3 21h18" />
          <path d="M5 21V7l7-4 7 4v14" />
          <path d="M9 9h1M14 9h1M9 13h1M14 13h1" />
        </svg>
      );
    case 'plusSquare':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case 'folder':
      return (
        <svg {...props}>
          <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
      );
    case 'users':
      return (
        <svg {...props}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'briefcase':
      return (
        <svg {...props}>
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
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
    case 'exit':
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...props}>
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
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
    default:
      return null;
  }
}

const SUPERADMIN_MENU = [
  { key: 'saDashboard', icon: 'dashboard', label: 'Dashboard' },
  { key: 'superadmin', icon: 'schools', label: 'Registered Schools' },
  { key: 'saOnboardSchool', icon: 'plusSquare', label: 'Onboard School' },
  { key: 'catalog', icon: 'folder', label: 'Master Library' },
  {
    id: 'saDirectory',
    icon: 'users',
    label: 'Directory',
    children: [
      { key: 'saTeachers', icon: 'briefcase', label: 'All Teachers' },
      { key: 'saStudents', icon: 'list', label: 'All Students' },
      { key: 'saExitedTeachers', icon: 'exit', label: 'Exited Teachers' },
      { key: 'saTcStudents', icon: 'exit', label: 'Exited / TC Students' },
    ],
  },
];

export function SuperadminSidebar() {
  const { role, activeSchool, user, activeView, setActiveView, openSuperadminMasterCatalog, logout } = useAuth();
  const [pinned, setPinned] = useState(false);
  const [openGroups, setOpenGroups] = useState(() => ({ saDirectory: true }));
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

  useEffect(() => {
    SUPERADMIN_MENU.forEach((item) => {
      if (item.children && item.children.some((c) => c.key === activeView)) {
        setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
      }
    });
  }, [activeView]);

  if (role !== 'Superadmin' || activeSchool) return null;

  function handleNav(key) {
    if (key === 'catalog') {
      openSuperadminMasterCatalog();
    } else {
      setActiveView(key);
    }
  }

  const displayName = user?.name || 'Superadmin';
  const avatarLetter = (displayName || 'S')[0].toUpperCase();

  return (
    <aside className={`one-sidebar ${pinned ? 'pinned' : ''}`} aria-label="Superadmin Navigation">
      <div className="one-sb-header">
        <div className="one-sb-brand">
          <div className="one-sb-logo">
            <SIcon name="shield" size={20} />
          </div>
          <span className="one-sb-brand-text">Superadmin</span>
        </div>
        <button
          type="button"
          className="one-sb-pin-btn"
          onClick={() => setPinned((p) => !p)}
          title={pinned ? 'Collapse sidebar (hover to expand)' : 'Keep sidebar expanded'}
        >
          <SIcon name={pinned ? 'chevronLeft' : 'chevronRight'} size={15} />
        </button>
      </div>

      <div className="one-sb-scroll">
        {SUPERADMIN_MENU.map((item) => {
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
                      <SIcon name={item.icon} />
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
                    <SIcon name="chevronDown" size={16} />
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
                        <SIcon name={child.icon} size={16} />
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
                    <SIcon name={item.icon} />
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
              <SIcon name="lock" size={16} />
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
              <SIcon name="exit" size={16} />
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
            <div className="one-sb-footer-role">Platform Owner</div>
          </div>
        </button>
      </div>
      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />
    </aside>
  );
}

export default function SuperadminSubnav() {
  const { role, activeSchool, activeView, setActiveView, openSuperadminMasterCatalog } = useAuth();
  if (role !== 'Superadmin' || activeSchool) return null;

  const flatItems = SUPERADMIN_MENU.flatMap((item) => (item.children ? item.children : [item]));

  function handleNav(key) {
    if (key === 'catalog') {
      openSuperadminMasterCatalog();
    } else {
      setActiveView(key);
    }
  }

  return (
    <nav className="admin-mobile-nav" aria-label="Superadmin Mobile Navigation">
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
