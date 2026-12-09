import type { CourseWithDetails } from "@/actions/courses";

export interface GradeCategory {
  id: string;
  name: string;
  weight: number;
  dropLowest?: number;
}

export interface GradeScaleCutoff {
  letter: string;
  minScore: number;
}

export interface ExamMilestone {
  id: string;
  name: string;
  date: string;
  location?: string;
  weightPercent?: number;
  kind?: "Exam" | "Project" | "Deliverable";
}

export interface CourseDetailPayload {
  courseId: string;
  title: string;
  categories: GradeCategory[];
  gradeScale: GradeScaleCutoff[];
  exams: ExamMilestone[];
}

export interface CourseMetadataExtras {
  professor?: string;
  professorEmail?: string;
  credits?: number;
  currentGrade?: number;
}

export type FullCourseData = CourseDetailPayload & CourseMetadataExtras;

export const STANDARD_10_POINT_SCALE: GradeScaleCutoff[] = [
  { letter: "A", minScore: 93 },
  { letter: "A-", minScore: 90 },
  { letter: "B+", minScore: 87 },
  { letter: "B", minScore: 83 },
  { letter: "B-", minScore: 80 },
  { letter: "C+", minScore: 77 },
  { letter: "C", minScore: 73 },
  { letter: "C-", minScore: 70 },
  { letter: "D", minScore: 60 },
];

export const CUSTOM_COURSE_CURVE_SCALE: GradeScaleCutoff[] = [
  { letter: "A", minScore: 90 },
  { letter: "A-", minScore: 86 },
  { letter: "B+", minScore: 82 },
  { letter: "B", minScore: 78 },
  { letter: "B-", minScore: 74 },
  { letter: "C+", minScore: 70 },
  { letter: "C", minScore: 66 },
  { letter: "C-", minScore: 62 },
  { letter: "D", minScore: 55 },
];

export const DEFAULT_CATEGORIES: GradeCategory[] = [
  { id: "cat-exams", name: "Exams", weight: 45, dropLowest: 0 },
  { id: "cat-hw", name: "Homework", weight: 25, dropLowest: 1 },
  { id: "cat-proj", name: "Final Project", weight: 20, dropLowest: 0 },
  { id: "cat-part", name: "Participation", weight: 10, dropLowest: 0 },
];

export const DEFAULT_EXAM_MILESTONES: ExamMilestone[] = [
  {
    id: "exam-1",
    name: "Midterm Exam I: Pipelining & ISA",
    date: "2026-10-24",
    location: "Gates Hall 104",
    weightPercent: 20,
    kind: "Exam",
  },
  {
    id: "exam-2",
    name: "Cache Simulator Architecture Project",
    date: "2026-11-08",
    location: "Canvas / GitHub",
    weightPercent: 10,
    kind: "Project",
  },
  {
    id: "exam-3",
    name: "Midterm Exam II: Memory Hierarchy",
    date: "2026-11-19",
    location: "Gates Hall 104",
    weightPercent: 25,
    kind: "Exam",
  },
  {
    id: "exam-4",
    name: "Final Out-of-Order Processor Core Project",
    date: "2026-12-11",
    location: "Systems Lab 302",
    weightPercent: 20,
    kind: "Project",
  },
];

export function computeLetterGrade(
  gradeScale: GradeScaleCutoff[],
  score: number
): string {
  const sorted = [...gradeScale].sort((a, b) => b.minScore - a.minScore);
  for (const cutoff of sorted) {
    if (score >= cutoff.minScore) return cutoff.letter;
  }
  return "F";
}

export function inferMilestoneKind(item: ExamMilestone): "Exam" | "Project" {
  if (item.kind === "Project" || item.kind === "Deliverable") return "Project";
  if (item.kind === "Exam") return "Exam";
  return /project|lab|deliverable|simulator|core/i.test(item.name)
    ? "Project"
    : "Exam";
}

export function formatDateBadge(dateStr: string): { month: string; day: string } {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return { month: "TBD", day: "--" };
  return {
    month: parsed.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: String(parsed.getDate()).padStart(2, "0"),
  };
}

export const SAMPLE_PRISMA_COURSE: CourseWithDetails = {
  id: "cs-3410",
  name: "Computer Architecture",
  code: "CS 3410",
  term: "Fall 2026",
  instructor: "Dr. Elena Vance",
  instructorEmail: "evance@university.edu",
  officeHours: "MW 2:00 PM - 4:00 PM",
  syllabusUrl: null,
  rawExtractedJson: null,
  userId: "user-default",
  createdAt: new Date(),
  updatedAt: new Date(),
  gradeCategories: [
    { id: "cat-exams", courseId: "cs-3410", name: "Exams", weight: 45, dropLowest: 0, createdAt: new Date(), updatedAt: new Date() },
    { id: "cat-hw", courseId: "cs-3410", name: "Homework", weight: 25, dropLowest: 1, createdAt: new Date(), updatedAt: new Date() },
    { id: "cat-proj", courseId: "cs-3410", name: "Final Project", weight: 20, dropLowest: 0, createdAt: new Date(), updatedAt: new Date() },
    { id: "cat-part", courseId: "cs-3410", name: "Participation", weight: 10, dropLowest: 0, createdAt: new Date(), updatedAt: new Date() },
  ],
  deliverables: [
    { id: "del-1", courseId: "cs-3410", categoryId: "cat-exams", title: "Midterm Exam I: Pipelining & ISA", description: null, dueDate: new Date("2026-10-24T00:00:00.000Z"), pointsPossible: 20, pointsEarned: null, isCompleted: false, createdAt: new Date(), updatedAt: new Date(), category: null },
    { id: "del-2", courseId: "cs-3410", categoryId: "cat-proj", title: "Cache Simulator Architecture Project", description: null, dueDate: new Date("2026-11-08T00:00:00.000Z"), pointsPossible: 10, pointsEarned: null, isCompleted: false, createdAt: new Date(), updatedAt: new Date(), category: null },
    { id: "del-3", courseId: "cs-3410", categoryId: "cat-exams", title: "Midterm Exam II: Memory Hierarchy", description: null, dueDate: new Date("2026-11-19T00:00:00.000Z"), pointsPossible: 25, pointsEarned: null, isCompleted: false, createdAt: new Date(), updatedAt: new Date(), category: null },
    { id: "del-4", courseId: "cs-3410", categoryId: "cat-exams", title: "Final Exam: Out-of-Order Execution", description: null, dueDate: new Date("2026-12-11T00:00:00.000Z"), pointsPossible: 20, pointsEarned: null, isCompleted: false, createdAt: new Date(), updatedAt: new Date(), category: null },
  ],
};
