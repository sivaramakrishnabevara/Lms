<<<<<<< HEAD
# LMS v3 — React Frontend

A **React + Vite** single-page application for the multi-school **LMS v3 Learning Management & Timetable System**, backed by the JWT-protected PHP API under `/lms_v3`.

---

## Features

- **Unified Multi-Role Authentication**: Sign in via Admission ID or Mobile Number (`api/auth/login.php`) with support for multi-role account selection, persistent `localStorage` JWT sessions (`lms_auth`), startup token verification (`api/auth/verify_token.php`), and automatic logout on `401 Unauthorized`.
- **Superadmin Control Center**: Onboard schools, reset School Admin passwords, toggle Superadmin curriculum visibility per school, inspect the global Master Content Library, and impersonate any school's Admin dashboard via the top Superadmin switcher banner.
- **School Admin Portal**: Categorized sidebar (with responsive mobile navigation) covering:
  - **Admin Hub**: School overview and shared Superadmin content toggle.
  - **Course Catalog**: Hierarchical folder/video browser, search, folder/video CRUD, move modal, YouTube/Vimeo/HTML5 video playback, and MCQ management.
  - **Onboard Class & Sections**: Create classes with auto-generated sections and manage section strength/deletion.
  - **Timetable Builder & Show Timetable**: Configure timetable slots, assign conflict-free teachers by subject/slot, and view/print weekly schedules.
  - **Enroll & Onboard People**: Grant explicit folder access to students, onboard students/parents, and onboard teachers.
  - **Approvals**: Review, approve, or reject teacher folder-deletion requests with live pending badge counts.
- **Teacher Workspace**: Browse assigned class folders and subjects, create folders and videos (Draft until MCQs exist), author MCQs, request folder deletion, and view personal timetables.
- **Parent Portal**: School-isolated child switcher by registered mobile number with read-only access to each child's class lectures, quizzes, and school timetable.
- **Student Portal**: Access implicitly assigned class folders and explicitly enrolled courses, watch embedded lectures (with YouTube/Vimeo thumbnail & timestamp resolution), take graded MCQ quizzes, and view class timetables.

---

## Tech Stack

- **React** `^19.1.0` & **React DOM** `^19.1.0`
- **Vite** `^6.2.6` (`@vitejs/plugin-react`)
- **Styling**: Plain CSS (`src/styles/login.css`, `src/styles/portal.css`) + `Plus Jakarta Sans`

---

## Prerequisites

- **Node.js** `18+` and `npm`
- **Local PHP Backend** serving `/lms_v3` on `http://localhost` (e.g., XAMPP Apache)

---

## Getting Started

```powershell
cd d:\react\lms

# 1. Install dependencies
npm install

# 2. Start the Vite dev server (http://localhost:5173)
npm run dev

# 3. Build for production (outputs to dist/)
npm run build

# 4. Preview the production build locally
npm run preview
```

### API Proxy & Environment Configuration

In development, `vite.config.js` runs on port `5173` and proxies `/lms_v3` requests to `http://localhost`:

```text
React App (http://localhost:5173) ──► /lms_v3/* ──► http://localhost/lms_v3/*
```

If deploying the static `dist/` bundle to a different host or base path, configure `VITE_API_BASE` before building (defaults to `/lms_v3`):

```env
VITE_API_BASE=http://localhost/lms_v3
```

---

## Project Structure

```text
d:\react\lms\
├── index.html                        # Entry HTML & Plus Jakarta Sans font
├── package.json                      # Project metadata, scripts & dependencies
├── vite.config.js                    # Dev server & /lms_v3 proxy configuration
├── README.md                         # Project documentation
└── src/
    ├── main.jsx                      # React root mount
    ├── App.jsx                       # Auth gate, role shell & view router
    ├── context/
    │   └── AuthContext.jsx           # Session state, JWT verification & school/role context
    ├── utils/
    │   ├── api.js                    # Fetch wrapper with Bearer JWT & 401 handling
    │   ├── folders.js                # Hierarchical folder list loader
    │   └── video.js                  # YouTube/Vimeo thumbnail & timestamp embed helpers
    ├── styles/
    │   ├── login.css                 # Login page & role chooser styles
    │   └── portal.css                # Dashboard, sidebar, tables, modals & print styles
    ├── components/
    │   ├── Navbar.jsx                # Top navigation bar, Show Timetable button & logout
    │   ├── SuperadminBanner.jsx      # School impersonation switcher & Master Library trigger
    │   ├── AdminSubnav.jsx           # Desktop admin sidebar & mobile horizontal nav
    │   ├── StatusAlert.jsx           # Reusable status/error alert banner
    │   └── modals/
    │       ├── VideoWatchModal.jsx   # Embedded YouTube/HTML5 video player & MCQ launcher
    │       ├── FolderFormModal.jsx   # Create/rename folders with class & teacher options
    │       ├── VideoFormModal.jsx    # Add video or edit video title
    │       ├── McqModal.jsx          # MCQ authoring (Admin/Teacher) & quiz mode (Student)
    │       └── MoveModal.jsx         # Move folder or video to another destination
    └── views/
        ├── LoginPage.jsx             # Admission ID / Mobile login & multi-role chooser
        ├── SuperadminView.jsx        # Multi-school onboarding, password reset & content toggle
        ├── ParentView.jsx            # School-scoped parent & child class browser
        ├── AdminHubView.jsx          # School admin hub & shared Superadmin content toggle
        ├── CatalogView.jsx           # Folder/video catalog, search, CRUD & playback
        ├── OnboardClassView.jsx      # Create classes & auto-generate sections
        ├── SectionsView.jsx          # Create/delete class sections & view student counts
        ├── TimetableBuilderView.jsx  # Slot configuration & teacher weekly matrix builder
        ├── ShowTimetableView.jsx     # Read-only timetable viewer with print support
        ├── EnrollView.jsx            # Student directory & explicit folder enrollment
        ├── OnboardStudentView.jsx    # Student + parent onboarding
        ├── OnboardTeacherView.jsx    # Faculty onboarding & subject specialization
        └── ApprovalsView.jsx         # Approve/reject teacher folder deletion requests
```

---

## Backend Endpoints Consumed

All endpoints except `api/auth/login.php` receive `Authorization: Bearer <token>` via `src/utils/api.js`.

| Endpoint | Purpose |
| :--- | :--- |
| `api/auth/login.php` | Multi-role authentication & JWT issuance |
| `api/auth/verify_token.php` | Startup JWT session validation |
| `index.php` | Content groups, folder tree, student view, folder/video CRUD, enrollments, delete approvals |
| `mcqs.php` | List, create, delete, and grade topic MCQs |
| `timetable.php` | Timetable configuration, teacher slot availability, and schedule matrix CRUD |
| `school_onboard.php` | List/create/update schools, shared content preference, and admin password reset |
| `onboard_class.php` | List and create classes with sections |
| `sections.php` | List, create, and delete class sections |
| `onboard_student.php` | List and onboard students with parent details |
| `onboard_teacher.php` | List and onboard teachers |
| `parent_api.php` | Parent linked schools and school-scoped children lookup |

---

## Troubleshooting

- **API requests fail in development**: Ensure your local PHP server is running on `http://localhost` and serving `/lms_v3`.
- **Redirected back to Sign In on reload**: The stored JWT in `localStorage.lms_auth` failed `api/auth/verify_token.php` or returned `401`. Sign in again to obtain a fresh token.
=======
# Lms
>>>>>>> cc364e3f81d6fb91fb463bb4fc5d6a6ad37541e8
