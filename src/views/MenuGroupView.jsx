import React from 'react';
import { useAuth } from '../context/AuthContext';

const GROUP_CONFIG = {
  students: {
    title: 'Students',
    subtitle: 'Manage student admissions, directory lists, course enrollments, promotions, and TC records.',
    accent: '#4f46e5',
    bg: '#eef2ff',
    cards: [
      { key: 'student', icon: '➕', title: 'Onboard Student', desc: 'Register a new student and link/create their parent account.' },
      { key: 'studentList', icon: '🎓', title: 'Student List', desc: 'View all active students and offboard / issue a TC.' },
      { key: 'enroll', icon: '🔑', title: 'Course Enrollment', desc: 'Assign additional course folders to individual students.' },
      { key: 'promote', icon: '🎒', title: 'Promote / Reassign', desc: 'Promote students to the next class/section or fix onboarding.', schoolAdminOnly: true },
      { key: 'tcStudents', icon: '🗂️', title: 'Exited / TC Students', desc: 'View join date, classes studied, TC date, and leaving reason.' },
    ],
  },
  teachers: {
    title: 'Teachers',
    subtitle: 'Add new faculty members, manage active teacher accounts, and track exited or resigned staff.',
    accent: '#059669',
    bg: '#ecfdf5',
    cards: [
      { key: 'teacher', icon: '➕', title: 'Onboard Teacher', desc: 'Register a new teacher with subject, qualification, and staff code.' },
      { key: 'teacherList', icon: '👨‍🏫', title: 'Teacher List', desc: 'Edit details, reset passwords, approve resignations, or offboard.' },
      { key: 'teacherAttendance', icon: '🗓️', title: 'Teacher Attendance', desc: 'Daily teacher attendance register (UI preview ready).' },
      { key: 'exitedTeachers', icon: '🚪', title: 'Exited Teachers', desc: 'Review resigned and offboarded faculty with their exit dates.' },
    ],
  },
  academics: {
    title: 'Academics',
    subtitle: 'Set up classes, manage sections & student strength, and build or view weekly timetables.',
    accent: '#2563eb',
    bg: '#eff6ff',
    cards: [
      { key: 'class', icon: '📚', title: 'Manage Classes', desc: 'Create and view classes linked to your school curriculum.' },
      { key: 'sections', icon: '🏫', title: 'Class Sections', desc: 'Add or remove sections and monitor live student strength.' },
      { key: 'timetable', icon: '📅', title: 'Build Timetable', desc: 'Assign available subject teachers across periods and days.' },
      { key: 'showTimetable', icon: '📋', title: 'View Timetable', desc: 'Inspect and print the saved class, section, or teacher schedule.' },
    ],
  },
  progress: {
    title: 'Class Progress',
    subtitle: 'Monitor student MCQ completion status and review section-wise scores for the classes you teach.',
    accent: '#059669',
    bg: '#ecfdf5',
    cards: [
      { key: 'teacherAssignments', icon: '📋', title: 'Assignment Status', desc: 'Track completed vs pending topic quizzes across your sections.' },
      { key: 'teacherMarks', icon: '🏆', title: 'Student MCQ Marks', desc: 'View section-wise MCQ marks, attempts, and best scores.' },
    ],
  },
  saDirectory: {
    title: 'All Schools Directory',
    subtitle: 'Browse and manage teachers, students, exited staff, and TC records across every registered school.',
    accent: '#05b378',
    bg: '#ecfdf5',
    cards: [
      { key: 'saTeachers', icon: '👨‍🏫', title: 'All Teachers', desc: 'Edit details, reset passwords, approve resignations, or offboard faculty.' },
      { key: 'saStudents', icon: '🎓', title: 'All Students', desc: 'View active students across schools and offboard / issue a TC.' },
      { key: 'saExitedTeachers', icon: '🚪', title: 'Exited Teachers', desc: 'View resigned and offboarded teachers with exit dates.' },
      { key: 'saTcStudents', icon: '🗂️', title: 'Exited / TC Students', desc: 'Review join date, classes studied, TC date, and leaving reason.' },
    ],
  },
};

export default function MenuGroupView({ groupKey }) {
  const { role, switchAdminView, setActiveView, openShowTimetableView } = useAuth();
  const cfg = GROUP_CONFIG[groupKey];
  if (!cfg) return null;

  const isSchoolAdmin = String(role || '').toLowerCase() === 'admin';
  const isTeacher = String(role || '').toLowerCase() === 'teacher';
  const cards = cfg.cards.filter((c) => !c.schoolAdminOnly || isSchoolAdmin);

  function handleOpen(key) {
    if (key === 'showTimetable') {
      openShowTimetableView();
    } else if (isTeacher) {
      setActiveView(key);
    } else {
      switchAdminView(key);
    }
  }

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 22 }}>
        <div>
          <h1 className="page-title">{cfg.title}</h1>
          <p className="page-subtitle">{cfg.subtitle}</p>
        </div>
      </div>

      <div className="hub-grid">
        {cards.map((card) => (
          <div
            key={card.key}
            className="hub-card"
            style={{ cursor: 'pointer' }}
            onClick={() => handleOpen(card.key)}
          >
            <div className="hub-card-icon" style={{ background: cfg.bg, color: cfg.accent }}>
              {card.icon}
            </div>
            <h3>{card.title}</h3>
            <p>{card.desc}</p>
            <div className="hub-card-link" style={{ color: cfg.accent }}>
              Open {card.title} &rarr;
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
