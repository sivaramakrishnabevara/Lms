const STORAGE_KEY = 'lms_demo_leaves_v1';

const DEFAULT_LEAVES = [
  {
    id: 1001,
    teacher_id: 1,
    teacher_name: 'Ravi Kumar',
    subject_name: 'Mathematics',
    leave_type: 'Casual Leave',
    from_date: '2026-12-24',
    to_date: '2026-12-24',
    days: 1,
    reason: 'Family function out of town',
    status: 'Approved',
    auto_approved: false,
    applied_on: '2026-12-18',
    admin_notified: true,
    clerk_notified: true,
    substitute_teacher_id: null,
    substitute_teacher_name: 'Anitha Reddy (Maths)',
    substitute_slot: 'Class 6 - Sec A · Period 2',
    substitute_notified: true,
  },
  {
    id: 1002,
    teacher_id: 2,
    teacher_name: 'Lakshmi Devi',
    subject_name: 'Science',
    leave_type: 'Sick Leave',
    from_date: '2026-12-22',
    to_date: '2026-12-23',
    days: 2,
    reason: 'Viral fever — medical rest advised',
    status: 'Auto-Approved',
    auto_approved: true,
    applied_on: '2026-12-21',
    admin_notified: true,
    clerk_notified: true,
    substitute_teacher_id: null,
    substitute_teacher_name: '',
    substitute_slot: 'Class 7 - Sec A · Period 3',
    substitute_notified: false,
  },
  {
    id: 1003,
    teacher_id: 3,
    teacher_name: 'Suresh Babu',
    subject_name: 'English',
    leave_type: 'Casual Leave',
    from_date: '2026-12-27',
    to_date: '2026-12-27',
    days: 1,
    reason: 'Personal bank work',
    status: 'Pending',
    auto_approved: false,
    applied_on: '2026-12-21',
    admin_notified: true,
    clerk_notified: true,
    substitute_teacher_id: null,
    substitute_teacher_name: '',
    substitute_slot: 'Class 8 - Sec B · Period 4',
    substitute_notified: false,
  },
];

export function isAutoApprovedLeaveType(leaveType) {
  return leaveType === 'Sick Leave' || leaveType === 'Emergency';
}

export function loadDemoLeaves() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore parse failure
  }
  saveDemoLeaves(DEFAULT_LEAVES);
  return DEFAULT_LEAVES;
}

export function saveDemoLeaves(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore quota error
  }
}

export function addDemoLeaveRequest(entry) {
  const list = loadDemoLeaves();
  const auto = isAutoApprovedLeaveType(entry.leave_type);
  const newItem = {
    id: Date.now(),
    teacher_id: entry.teacher_id || 0,
    teacher_name: entry.teacher_name || 'Faculty',
    subject_name: entry.subject_name || 'General',
    leave_type: entry.leave_type,
    half_day_session: entry.leave_type === 'Half Day' ? (entry.half_day_session || 'morning') : null,
    from_date: entry.from_date,
    to_date: entry.to_date,
    days: entry.days,
    reason: entry.reason,
    status: auto ? 'Auto-Approved' : 'Pending',
    auto_approved: auto,
    applied_on: new Date().toISOString().slice(0, 10),
    admin_notified: true,
    clerk_notified: true,
    substitute_teacher_id: null,
    substitute_teacher_name: '',
    substitute_slot:
      entry.substitute_slot ||
      (entry.leave_type === 'Half Day'
        ? entry.half_day_session === 'evening'
          ? 'Evening Half (Periods 4–6)'
          : 'Morning Half (Periods 1–3)'
        : 'All scheduled timetable periods'),
    substitute_notified: false,
    advance_notified: false,
    reminder_5min_scheduled: false,
  };
  const next = [newItem, ...list];
  saveDemoLeaves(next);
  return { item: newItem, list: next };
}
