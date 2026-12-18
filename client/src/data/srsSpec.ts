export interface HardConstraintSpec {
  id: string;
  name: string;
  category: 'Clash' | 'Workload' | 'Capacity' | 'Curriculum' | 'Schedule';
  rule: string;
}

export interface SoftConstraintSpec {
  id: string;
  rule: string;
  defaultWeight: number;
}

export interface ConflictCatalogItem {
  code: string;
  detector: string;
  severity: 'HARD' | 'SOFT';
  suggestion: string;
}

export const HARD_CONSTRAINTS: HardConstraintSpec[] = [
  { id: 'HC-01', name: 'Faculty Clash', category: 'Clash', rule: 'A faculty member has at most one entry per day and slot.' },
  { id: 'HC-02', name: 'Classroom Clash', category: 'Clash', rule: 'A classroom hosts at most one lecture per day and slot.' },
  { id: 'HC-03', name: 'Laboratory Clash', category: 'Clash', rule: 'A laboratory hosts at most one batch per day and slot.' },
  { id: 'HC-04', name: 'Division Clash', category: 'Clash', rule: 'A division has one theory entry per slot; a batch has no theory and practical overlap.' },
  { id: 'HC-05', name: 'Faculty Availability', category: 'Schedule', rule: 'No entry is placed in a slot the faculty marked UNAVAILABLE.' },
  { id: 'HC-06', name: 'Faculty Daily Workload', category: 'Workload', rule: 'Daily teaching hours per faculty are at most max_daily_hours.' },
  { id: 'HC-07', name: 'Faculty Weekly Workload', category: 'Workload', rule: 'Weekly teaching hours per faculty are at most max_weekly_hours.' },
  { id: 'HC-08', name: 'Student Daily Load', category: 'Workload', rule: 'Academic hours per division per day are at most 5 (target 4–5 hours).' },
  { id: 'HC-09', name: 'Lecture Count', category: 'Curriculum', rule: 'Lectures per week per subject and division match configured lectures_per_week.' },
  { id: 'HC-10', name: 'Practical Count', category: 'Curriculum', rule: 'Practical blocks per week per subject and batch match configured practicals_per_week.' },
  { id: 'HC-11', name: 'Classroom Capacity', category: 'Capacity', rule: 'Classroom capacity must be at least division student strength (60).' },
  { id: 'HC-12', name: 'Laboratory Capacity', category: 'Capacity', rule: 'Laboratory capacity must be at least batch strength (20).' },
  { id: 'HC-13', name: 'Room Type', category: 'Capacity', rule: 'Lectures are placed only in classrooms; practicals only in laboratories.' },
  { id: 'HC-14', name: 'Break Slots', category: 'Schedule', rule: 'No teaching entry is ever placed in LUNCH or RECESS slots.' },
  { id: 'HC-15', name: 'Practical Block', category: 'Schedule', rule: 'A practical occupies 2 consecutive slots and never spans across LUNCH or RECESS.' },
  { id: 'HC-16', name: 'Batch Parallelism', category: 'Schedule', rule: 'E1, E2, E3 of one division run practicals in the same block, in different labs, with different faculty.' },
  { id: 'HC-17', name: 'Assignment Match', category: 'Curriculum', rule: 'Faculty on every entry matches the teaching assignment for that subject, division, and batch.' },
];

export const SOFT_CONSTRAINTS: SoftConstraintSpec[] = [
  { id: 'SC-01', rule: 'Place entries in faculty PREFERRED slots and avoid AVOID slots.', defaultWeight: 5 },
  { id: 'SC-02', rule: 'Spread a subject’s lectures across different days (avoid two lectures of one subject per day).', defaultWeight: 4 },
  { id: 'SC-03', rule: 'Minimise idle gaps in a division’s daily schedule.', defaultWeight: 4 },
  { id: 'SC-04', rule: 'Minimise idle gaps in a faculty member’s daily schedule.', defaultWeight: 3 },
  { id: 'SC-05', rule: 'Balance faculty daily load across working days (avoid one heavy day).', defaultWeight: 3 },
  { id: 'SC-06', rule: 'Schedule practical blocks in afternoon slots when feasible.', defaultWeight: 2 },
  { id: 'SC-07', rule: 'Prefer keeping the same classroom for a division across the day.', defaultWeight: 2 },
  { id: 'SC-08', rule: 'Avoid more than 3 consecutive teaching hours for a faculty member.', defaultWeight: 2 },
  { id: 'SC-09', rule: 'Keep the first and last slot of the day light.', defaultWeight: 1 },
];

export const GENERATION_STAGES = [
  { step: 1, title: 'Configure Scope', detail: 'Select department (CSE), term (2026-27 ODD), semesters, divisions (A–G), and solver weights.' },
  { step: 2, title: 'Collect Availability', detail: 'Check submitted faculty availability; missing submissions default to fully available unless overridden.' },
  { step: 3, title: 'Pre-Flight Checks', detail: 'Verify supply ≥ demand, faculty max weekly hours, room/lab capacities, and break slots.' },
  { step: 4, title: 'Build CSP Model', detail: 'Create LectureUnit and PracticalRound variables with unary-pruned domains.' },
  { step: 5, title: 'Solve in Worker Thread', detail: 'Place practical blocks first (MRV + degree), then lectures with forward checking and min-conflicts repair.' },
  { step: 6, title: 'Validate & Score', detail: 'Re-run HC-01..HC-17 checks, compute 0–100 soft score (SC-01..SC-09), and save DRAFT version.' },
  { step: 7, title: 'Review & Adjust', detail: 'Inspect division, faculty, room, and lab grids; apply drag-and-drop adjustments with live validation.' },
  { step: 8, title: 'Publish & Export', detail: 'Publish only with 0 hard conflicts, lock cross-dept resource bookings, notify faculty, and export PDF/Excel.' },
];

export const CONFLICT_CATALOG: ConflictCatalogItem[] = [
  { code: 'FACULTY_CLASH', detector: 'Same faculty assigned to two entries on the same day and slot', severity: 'HARD', suggestion: 'Move one entry to a free slot for that faculty' },
  { code: 'CLASSROOM_CLASH', detector: 'Same classroom double-booked in one slot', severity: 'HARD', suggestion: 'Assign another free classroom with sufficient capacity' },
  { code: 'LAB_CLASH', detector: 'Same laboratory double-booked for two batches', severity: 'HARD', suggestion: 'Move batch to a free lab or shift the practical block' },
  { code: 'DIVISION_CLASH', detector: 'Two theory entries for one division in the same slot', severity: 'HARD', suggestion: 'Swap one lecture with an open slot' },
  { code: 'AVAILABILITY_VIOLATION', detector: 'Entry placed in a slot marked UNAVAILABLE by faculty', severity: 'HARD', suggestion: 'Relocate to an AVAILABLE slot' },
  { code: 'FACULTY_DAILY_OVERLOAD', detector: 'Faculty daily teaching hours exceed max_daily_hours', severity: 'HARD', suggestion: 'Move an entry to a lighter weekday' },
  { code: 'FACULTY_WEEKLY_OVERLOAD', detector: 'Faculty weekly hours exceed max_weekly_hours', severity: 'HARD', suggestion: 'Reassign a subject or batch to another faculty member' },
  { code: 'STUDENT_DAILY_OVERLOAD', detector: 'Division exceeds configured 5 academic hours in a day', severity: 'HARD', suggestion: 'Shift one lecture to another working day' },
  { code: 'CAPACITY_EXCEEDED', detector: 'Room or lab capacity smaller than division or batch strength', severity: 'HARD', suggestion: 'Select a larger classroom or laboratory' },
  { code: 'COUNT_MISMATCH', detector: 'Weekly lecture or practical count differs from syllabus', severity: 'HARD', suggestion: 'Add missing periods or remove duplicates' },
  { code: 'BREAK_VIOLATION', detector: 'Academic entry placed inside LUNCH or RECESS slot', severity: 'HARD', suggestion: 'Move entry to a valid LECTURE slot' },
  { code: 'PRACTICAL_SPLIT', detector: 'Practical block non-consecutive or crosses a break', severity: 'HARD', suggestion: 'Re-place as an unbroken 2-slot block' },
  { code: 'PREFERENCE_IGNORED', detector: 'Entry scheduled in a faculty AVOID slot', severity: 'SOFT', suggestion: 'Swap with a NEUTRAL or PREFERRED slot' },
  { code: 'GAP_IN_DAY', detector: 'Idle gap between classes in a division or faculty day', severity: 'SOFT', suggestion: 'Compact adjacent periods' },
  { code: 'SAME_SUBJECT_TWICE', detector: 'Two theory lectures of the same subject scheduled on one day', severity: 'SOFT', suggestion: 'Spread lectures across separate days' },
];

export const ROLE_PERMISSIONS = [
  { capability: 'Manage departments & academic terms', admin: true, coordinator: false, faculty: false },
  { capability: 'Manage faculty, subjects, rooms, labs, slots & assignments', admin: true, coordinator: true, faculty: false },
  { capability: 'View/edit any faculty availability', admin: true, coordinator: true, faculty: false },
  { capability: 'Generate, adjust, validate & publish timetables', admin: true, coordinator: true, faculty: false },
  { capability: 'View audit logs & export department packs', admin: true, coordinator: true, faculty: false },
  { capability: 'Submit own availability & slot preferences', admin: false, coordinator: false, faculty: true },
  { capability: 'View published timetable & own workload', admin: true, coordinator: true, faculty: true },
];

export const SYSTEM_NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'Academic Term 2026-27 (ODD) Active',
    body: 'Department of Computer Engineering (CSE) — S.Y.B.Tech Semester-I Divisions A–G configured.',
    time: 'Current Term',
    badge: 'Active',
  },
  {
    id: 'n2',
    title: 'Master Data Baseline Loaded',
    body: '20 faculty members, 10 subjects, 127 teaching assignments, 48 time slots, 5 rooms, and 5 labs ready.',
    time: 'Seeded',
    badge: 'Ready',
  },
  {
    id: 'n3',
    title: 'Timetable Generation Pending',
    body: 'CSP scheduling engine is scheduled for the next build phase. Review readiness checklist on Dashboard.',
    time: 'Next Phase',
    badge: 'Info',
  },
];
