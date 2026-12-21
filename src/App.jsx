import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import SuperadminBanner from './components/SuperadminBanner';
import AdminSubnav, { AdminSidebar } from './components/AdminSubnav';
import TeacherSubnav, { TeacherSidebar } from './components/TeacherSidebar';
import SuperadminSubnav, { SuperadminSidebar } from './components/SuperadminSidebar';
import ClerkSubnav, { ClerkSidebar } from './components/ClerkSidebar';
import LoginPage from './views/LoginPage';
import SuperadminView from './views/SuperadminView';
import SuperadminDashboardView from './views/SuperadminDashboardView';
import ParentView from './views/ParentView';
import AdminHubView from './views/AdminHubView';
import TeacherDashboardView from './views/TeacherDashboardView';
import TeacherLeaveView from './views/TeacherLeaveView';
import LeaveManagementView from './views/LeaveManagementView';
import EnrollView from './views/EnrollView';
import OnboardStudentView from './views/OnboardStudentView';
import OnboardTeacherView from './views/OnboardTeacherView';
import PromoteReassignView from './views/PromoteReassignView';
import OnboardClassView from './views/OnboardClassView';
import SectionsView from './views/SectionsView';
import TimetableBuilderView from './views/TimetableBuilderView';
import ShowTimetableView from './views/ShowTimetableView';
import ApprovalsView from './views/ApprovalsView';
import CircularsView from './views/CircularsView';
import ClerksView from './views/ClerksView';
import TeacherAttendanceView from './views/TeacherAttendanceView';
import CatalogView from './views/CatalogView';
import PeopleDirectory from './components/PeopleDirectory';
import MenuGroupView from './views/MenuGroupView';

function PortalRouter() {
  const { isAuthenticated, verifyingSession, role, activeSchool, activeView, getActiveSchoolId, allSchools } = useAuth();

  if (verifyingSession) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="loader" />
          <div style={{ marginTop: 12, color: '#64748b', fontWeight: 600 }}>Verifying session...</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const isTeacher = String(role || '').toLowerCase() === 'teacher';
  const isClerk = String(role || '').toLowerCase() === 'clerk';
  const hasSidebar = role === 'admin' || role === 'Superadmin' || isTeacher || isClerk;
  const roleClass =
    role === 'Superadmin'
      ? 'role-admin role-superadmin'
      : role === 'admin'
        ? 'role-admin'
        : role === 'teacher'
          ? 'role-teacher'
          : role === 'parent'
            ? 'role-parent'
            : '';

  function renderActiveView() {
    if (String(activeView || '').startsWith('group:')) {
      return <MenuGroupView groupKey={String(activeView).slice(6)} />;
    }
    switch (activeView) {
      case 'saDashboard':
        return <SuperadminDashboardView />;
      case 'superadmin':
        return <SuperadminView section="schools" />;
      case 'saOnboardSchool':
        return <SuperadminView section="onboard" />;
      case 'saTeachers':
        return (
          <div className="view-panel">
            <div className="page-header" style={{ marginBottom: 8 }}>
              <div>
                <h1 className="page-title">👨‍🏫 All Teachers</h1>
                <p className="page-subtitle">Manage faculty across all schools — edit, reset password, approve resignation, or offboard.</p>
              </div>
            </div>
            <PeopleDirectory isSuperadmin={true} schools={allSchools} initialTab="teachers" />
          </div>
        );
      case 'saStudents':
        return (
          <div className="view-panel">
            <div className="page-header" style={{ marginBottom: 8 }}>
              <div>
                <h1 className="page-title">🎓 All Students</h1>
                <p className="page-subtitle">View active students across all schools and offboard / issue a TC.</p>
              </div>
            </div>
            <PeopleDirectory isSuperadmin={true} schools={allSchools} initialTab="students" />
          </div>
        );
      case 'saExitedTeachers':
        return (
          <div className="view-panel">
            <div className="page-header" style={{ marginBottom: 8 }}>
              <div>
                <h1 className="page-title">🚪 Exited Teachers</h1>
                <p className="page-subtitle">Resigned and offboarded teachers across all schools with exit dates.</p>
              </div>
            </div>
            <PeopleDirectory isSuperadmin={true} schools={allSchools} initialTab="exited" />
          </div>
        );
      case 'saTcStudents':
        return (
          <div className="view-panel">
            <div className="page-header" style={{ marginBottom: 8 }}>
              <div>
                <h1 className="page-title">🗂️ Exited / TC Students</h1>
                <p className="page-subtitle">Students who left across all schools, with join date, classes studied, TC date, and reason.</p>
              </div>
            </div>
            <PeopleDirectory isSuperadmin={true} schools={allSchools} initialTab="tc" />
          </div>
        );
      case 'parent':
        return <ParentView />;
      case 'teacherDashboard':
        return <TeacherDashboardView mode="dashboard" />;
      case 'teacherAssignments':
        return <TeacherDashboardView mode="assignments" />;
      case 'teacherMarks':
        return <TeacherDashboardView mode="marks" />;
      case 'teacherLeave':
        return <TeacherLeaveView />;
      case 'leaveManagement':
        return <LeaveManagementView />;
      case 'hub':
        return <AdminHubView />;
      case 'enroll':
        return <EnrollView />;
      case 'student':
        return <OnboardStudentView />;
      case 'teacher':
        return <OnboardTeacherView />;
      case 'teacherList':
        return (
          <div className="view-panel">
            <div className="page-header" style={{ marginBottom: 8 }}>
              <div>
                <h1 className="page-title">👨‍🏫 Teacher List</h1>
                <p className="page-subtitle">Edit teacher details, reset passwords, approve resignations, or offboard faculty.</p>
              </div>
            </div>
            <PeopleDirectory schoolId={getActiveSchoolId()} isSuperadmin={false} initialTab="teachers" />
          </div>
        );
      case 'exitedTeachers':
        return (
          <div className="view-panel">
            <div className="page-header" style={{ marginBottom: 8 }}>
              <div>
                <h1 className="page-title">🚪 Exited / Offboarded Teachers</h1>
                <p className="page-subtitle">View resigned and offboarded faculty members with their exit dates.</p>
              </div>
            </div>
            <PeopleDirectory schoolId={getActiveSchoolId()} isSuperadmin={false} initialTab="exited" />
          </div>
        );
      case 'studentList':
        return (
          <div className="view-panel">
            <div className="page-header" style={{ marginBottom: 8 }}>
              <div>
                <h1 className="page-title">🎓 Student List</h1>
                <p className="page-subtitle">View active students in this school or offboard / issue a TC.</p>
              </div>
            </div>
            <PeopleDirectory schoolId={getActiveSchoolId()} isSuperadmin={false} initialTab="students" />
          </div>
        );
      case 'tcStudents':
        return (
          <div className="view-panel">
            <div className="page-header" style={{ marginBottom: 8 }}>
              <div>
                <h1 className="page-title">🗂️ Exited / TC Students</h1>
                <p className="page-subtitle">Students who left the school, including class joined, studied till, TC date, and leaving reason.</p>
              </div>
            </div>
            <PeopleDirectory schoolId={getActiveSchoolId()} isSuperadmin={false} initialTab="tc" />
          </div>
        );
      case 'promote':
        return String(role || '').toLowerCase() === 'admin' ? <PromoteReassignView /> : <AdminHubView />;
      case 'class':
        return <OnboardClassView />;
      case 'sections':
        return <SectionsView />;
      case 'timetable':
        return <TimetableBuilderView />;
      case 'showTimetable':
        return <ShowTimetableView />;
      case 'circulars':
        return <CircularsView />;
      case 'clerks':
        return <ClerksView />;
      case 'teacherAttendance':
        return <TeacherAttendanceView />;
      case 'approvals':
        return <ApprovalsView />;
      case 'catalog':
      default:
        return <CatalogView />;
    }
  }

  return (
    <div className={`portal-shell ${roleClass}`}>
      <Navbar />
      <SuperadminBanner />
      <AdminSubnav />
      <SuperadminSubnav />
      <TeacherSubnav />
      <ClerkSubnav />
      <div className={`portal-body-layout ${hasSidebar ? '' : 'no-sidebar'}`}>
        <AdminSidebar />
        <SuperadminSidebar />
        <TeacherSidebar />
        <ClerkSidebar />
        <main className="portal-main">{renderActiveView()}</main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PortalRouter />
    </AuthProvider>
  );
}
