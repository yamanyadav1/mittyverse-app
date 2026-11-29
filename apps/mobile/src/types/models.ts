/** Shapes returned by the Mittyverse API (apps/api). */
export type Role = 'STUDENT' | 'MENTOR' | 'ADMIN' | 'PARENT';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
export type Visibility = 'PUBLIC' | 'MENTORS' | 'PRIVATE';
export type FeeStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'WAIVED';

export interface Batch {
  id: string;
  name: string;
  /** Present on the batches list. */
  _count?: { students: number };
}

export interface UserSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
  headline: string | null;
  role: Role;
}

export interface User extends UserSummary {
  email: string;
  coverUrl: string | null;
  bio: string | null;
  location: string | null;
  skills: string[];
  linkedinUrl: string | null;
  githubUrl: string | null;
  websiteUrl: string | null;
  batch: Batch | null;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  coverUrl: string | null;
  repoUrl: string | null;
  demoUrl: string | null;
  visibility: Visibility;
  userId: string;
  createdAt: string;
  updatedAt?: string;
  /** Extra photos (profile endpoint only). */
  images?: { url: string }[];
}

export interface GalleryItem {
  id: string;
  url: string;
  mediaType: 'IMAGE' | 'VIDEO';
  caption: string | null;
  userId: string;
  user?: UserSummary;
  createdAt: string;
}

export interface RecentClass {
  id: string;
  date: string;
  title: string;
  summary: string;
  mentor: UserSummary;
}

export interface Experience {
  id: string;
  title: string;
  company: string;
  employmentType: string | null;
  location: string | null;
  workMode: string | null;
  startDate: string;
  /** Null while current. */
  endDate: string | null;
  description: string | null;
}

export interface Education {
  id: string;
  school: string;
  degree: string | null;
  field: string | null;
  startYear: number | null;
  endYear: number | null;
  activities: string | null;
}

export interface Achievement {
  id: string;
  title: string;
  issuer: string | null;
  date: string | null;
  url: string | null;
}

export interface Profile extends User {
  experiences: Experience[];
  educations: Education[];
  achievements: Achievement[];
  projects: Project[];
  gallery: GalleryItem[];
  _count: { projects: number; gallery: number };
  stats: { memberSince: string; classesAttended: number };
  recentClasses: RecentClass[];
  mentors: UserSummary[];
}

export interface AttendanceRecord {
  id: string;
  date: string;
  status: AttendanceStatus;
  note: string | null;
}

export interface AttendanceReport {
  summary: {
    total: number;
    present: number;
    late: number;
    absent: number;
    excused: number;
    percentage: number;
  };
  records: AttendanceRecord[];
}

export interface DailyAttendanceRow {
  id: string;
  name: string;
  avatarUrl: string | null;
  status: AttendanceStatus | null;
  note: string | null;
}

export interface Fee {
  id: string;
  title: string;
  amount: number;
  currency: string;
  dueDate: string;
  status: FeeStatus;
  paidAt: string | null;
  reference?: string | null;
  /** The period this fee pays for (YYYY-MM-DD dates). */
  periodStart?: string | null;
  periodEnd?: string | null;
}

/** Mentors' fees overview: one row per student. */
export interface StudentFeeStatus {
  id: string;
  name: string;
  avatarUrl: string | null;
  batch: { id: string; name: string } | null;
  /** In paise. */
  due: number;
  overdue: boolean;
  /** End of the latest paid period. */
  paidUntil: string | null;
  lastPaidAt: string | null;
  feeCount: number;
}

export interface FeesReport {
  summary: { total: number; paid: number; due: number; currency: string };
  items: Fee[];
}

export interface Video {
  id: string;
  title: string;
  description: string | null;
  url: string;
  thumbnailUrl: string | null;
  /** The lesson topic this video belongs to. */
  topic?: string | null;
  mentor?: UserSummary;
  createdAt: string;
}

export interface StudentListItem {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  batch: Batch | null;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export type SubmissionStatus = 'SUBMITTED' | 'REVIEWED';

export interface LessonTask {
  id: string;
  title: string;
  /** Homework instructions. */
  details?: string | null;
  /** Last day to hand it in. */
  dueDate?: string | null;
  /** Handed in by the signed-in student. */
  done: boolean;
  doneCount: number;
  /** The signed-in student's proof, if handed in. */
  mySubmission?: { id: string; status: SubmissionStatus } | null;
  /** How many students handed it in (mentors). */
  submissionCount?: number;
}

export interface SubmissionFile {
  id: string;
  url: string;
  mediaType: 'IMAGE' | 'VIDEO';
  createdAt: string;
}

export interface TaskSubmission {
  id: string;
  taskId: string;
  studentId: string;
  note: string | null;
  status: SubmissionStatus;
  feedback: string | null;
  reviewedAt: string | null;
  files: SubmissionFile[];
  createdAt: string;
  updatedAt: string;
  /** Mentor view only. */
  student?: UserSummary;
}

export interface TaskLesson {
  id: string;
  title: string;
  date: string;
  batch: { id: string; name: string } | null;
}

/** A task in the Tasks list. */
export interface TaskItem {
  id: string;
  title: string;
  details: string | null;
  dueDate: string | null;
  createdAt: string;
  lesson: TaskLesson;
  mySubmission: { id: string; status: SubmissionStatus } | null;
  /** Mentors: handed in, and still to check. */
  submitted?: number;
  toReview?: number;
}

export interface TaskDetail extends Omit<TaskItem, 'mySubmission' | 'submitted' | 'toReview'> {
  /** Students (and parents viewing a child). */
  mySubmission?: TaskSubmission | null;
  /** Mentors. */
  submissions?: TaskSubmission[];
  pending?: { id: string; name: string; avatarUrl: string | null }[];
}

export interface Lesson {
  id: string;
  date: string;
  title: string;
  summary: string;
  content: string | null;
  topics: string[];
  /** Class type: a catalogue id (features/lessons/subjects.ts) or the mentor's own words. */
  subject?: string | null;
  /** Every class type picked (newer lessons). */
  subjects?: string[];
  mentor: UserSummary;
  batch: Batch | null;
  _count: { videos: number };
  tasks: LessonTask[];
  /** Class timing (ISO), when the mentor set it. */
  startsAt?: string | null;
  endsAt?: string | null;
  /** First video, used as the class cover image. */
  videos?: Pick<Video, 'id' | 'title' | 'url' | 'thumbnailUrl'>[];
  /** Only for students: their attendance on the lesson day. */
  myAttendance: AttendanceStatus | null;
  createdAt: string;
}

/** Attendance on the session's day for its class. */
export interface SessionAttendance {
  total: number;
  marked: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  /** Mentors only: every student of the class and their status (null = not marked). */
  students?: {
    id: string;
    name: string;
    avatarUrl: string | null;
    status: AttendanceStatus | null;
  }[];
}

export interface LessonDetail extends Lesson {
  videos: Video[];
  /** Missing on older API versions. */
  attendance?: SessionAttendance;
}

export interface Holiday {
  id: string;
  date: string;
  name: string;
}
