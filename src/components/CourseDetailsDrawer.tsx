"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Dialog as SheetPrimitive } from "radix-ui";
import {
  X,
  Check,
  AlertTriangle,
  Plus,
  Trash2,
  MapPin,
  Mail,
  User,
  BookOpen,
  SlidersHorizontal,
  Calendar,
  BookMarked,
  Save,
  Loader2,
  FolderKanban,
  GraduationCap,
} from "lucide-react";
import {
  type GradeCategory,
  type GradeScaleCutoff,
  type ExamMilestone,
  type CourseDetailPayload,
  type CourseMetadataExtras,
  type FullCourseData,
  STANDARD_10_POINT_SCALE,
  CUSTOM_COURSE_CURVE_SCALE,
  DEFAULT_CATEGORIES,
  DEFAULT_EXAM_MILESTONES,
  computeLetterGrade,
  inferMilestoneKind,
  formatDateBadge,
} from "@/lib/course-types";
import { useCoursePersistence } from "@/hooks/use-course-persistence";

export type {
  GradeCategory,
  GradeScaleCutoff,
  ExamMilestone,
  CourseDetailPayload,
  CourseMetadataExtras,
};
export {
  STANDARD_10_POINT_SCALE,
  CUSTOM_COURSE_CURVE_SCALE,
  DEFAULT_CATEGORIES,
  DEFAULT_EXAM_MILESTONES,
};

export interface CourseDetailsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course: FullCourseData;
  onSave?: (updated: FullCourseData) => void;
  onAddToStudyPlan?: (exam: ExamMilestone, course: CourseDetailPayload) => void;
  onOpenMetadata?: () => void;
  studyViewRoute?: string;
  autoSave?: boolean;
}

const inputCls =
  "rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-ring";

export function CourseDetailsDrawer({
  open,
  onOpenChange,
  course,
  onSave,
  onAddToStudyPlan,
  onOpenMetadata,
  studyViewRoute = "/courses?view=studying#study-tools",
  autoSave = true,
}: CourseDetailsDrawerProps) {
  const router = useRouter();
  const initialExams = course.exams?.length
    ? course.exams
    : DEFAULT_EXAM_MILESTONES;

  const [prevCourseId, setPrevCourseId] = useState(course.courseId);
  const [exams, setExams] = useState<ExamMilestone[]>(initialExams);
  const [filterTab, setFilterTab] = useState<"all" | "Exam" | "Project">("all");
  const [showAddExam, setShowAddExam] = useState(false);
  const [newExam, setNewExam] = useState({
    name: "",
    date: "",
    location: "",
    kind: "Exam" as "Exam" | "Project",
  });
  const [addedStudyExamId, setAddedStudyExamId] = useState<string | null>(null);

  const currentGrade = course.currentGrade ?? 94;
  const gradeScale = course.gradeScale?.length
    ? course.gradeScale
    : STANDARD_10_POINT_SCALE;

  const buildPayload = useCallback(
    (): FullCourseData => ({
      courseId: String(course.courseId || "course-101"),
      title: course.title || "Computer Architecture",
      categories: course.categories?.length
        ? course.categories
        : DEFAULT_CATEGORIES,
      gradeScale,
      exams,
      professor: course.professor || "Dr. Elena Vance",
      professorEmail: course.professorEmail || "evance@university.edu",
      credits: course.credits ?? 4,
      currentGrade,
    }),
    [course, gradeScale, exams, currentGrade]
  );

  const {
    isDirty,
    setIsDirty,
    saveStatus,
    saveError,
    persist,
    resetPersistence,
  } = useCoursePersistence({ buildPayload, onSave, autoSave });

  if (course.courseId !== prevCourseId) {
    setPrevCourseId(course.courseId);
    setExams(initialExams);
    resetPersistence();
  }

  const currentLetterGrade = useMemo(
    () => computeLetterGrade(gradeScale, currentGrade),
    [gradeScale, currentGrade]
  );

  const updateExam = (
    id: string,
    field: keyof ExamMilestone,
    value: string | number | undefined
  ) => {
    setExams((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, [field]: value } : ex))
    );
    setIsDirty(true);
  };

  const handleCreateExam = () => {
    if (!newExam.name.trim() || !newExam.date) return;
    setExams((prev) => [
      ...prev,
      {
        id: `exam-${Date.now()}`,
        name: newExam.name.trim(),
        date: newExam.date,
        location: newExam.location.trim() || "TBA",
        kind: newExam.kind,
      },
    ]);
    setNewExam({ name: "", date: "", location: "", kind: "Exam" });
    setShowAddExam(false);
    setIsDirty(true);
  };

  const removeExam = (id: string) => {
    setExams((prev) => prev.filter((ex) => ex.id !== id));
    setIsDirty(true);
  };

  const handleAddToStudyPlan = (exam: ExamMilestone) => {
    const payload = buildPayload();
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("astrolabe:add-to-study-plan", {
          detail: {
            courseId: payload.courseId,
            courseTitle: payload.title,
            exam,
          },
        })
      );
      try {
        const raw = localStorage.getItem("astrolabe-study-plan");
        const existing = raw ? JSON.parse(raw) : [];
        const filtered = Array.isArray(existing)
          ? existing.filter((item: { id?: string }) => item.id !== exam.id)
          : [];
        localStorage.setItem(
          "astrolabe-study-plan",
          JSON.stringify([
            ...filtered,
            {
              ...exam,
              courseId: payload.courseId,
              courseTitle: payload.title,
              addedAt: new Date().toISOString(),
            },
          ])
        );
      } catch {
        // Ignore storage quota errors
      }
    }

    setAddedStudyExamId(exam.id);
    onAddToStudyPlan?.(exam, payload);

    const base = studyViewRoute.split("#")[0];
    const sep = studyViewRoute.includes("?") ? "&" : "?";
    router.push(
      `${base}${sep}examId=${encodeURIComponent(exam.id)}&examName=${encodeURIComponent(exam.name)}#study-tools`,
      { scroll: false }
    );
  };

  const sortedExams = useMemo(
    () => [...exams].sort((a, b) => a.date.localeCompare(b.date)),
    [exams]
  );
  const examCount = useMemo(
    () => sortedExams.filter((i) => inferMilestoneKind(i) === "Exam").length,
    [sortedExams]
  );
  const projectCount = useMemo(
    () => sortedExams.filter((i) => inferMilestoneKind(i) === "Project").length,
    [sortedExams]
  );
  const filteredExams = useMemo(
    () =>
      filterTab === "all"
        ? sortedExams
        : sortedExams.filter((i) => inferMilestoneKind(i) === filterTab),
    [sortedExams, filterTab]
  );

  return (
    <SheetPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <SheetPrimitive.Portal>
        <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40" />

        <SheetPrimitive.Content
          aria-label={`${course.title} Upcoming Exams and Projects Drawer`}
          onEscapeKeyDown={() => onOpenChange(false)}
          onPointerDownOutside={() => onOpenChange(false)}
          className="fixed z-50 flex flex-col bg-card text-card-foreground shadow-xl outline-none inset-x-0 bottom-0 h-[92vh] w-full rounded-t-2xl border-t border-border md:top-0 md:right-0 md:bottom-0 md:left-auto md:h-screen md:w-[540px] md:max-w-[600px] md:rounded-none md:border-t-0 md:border-l"
        >
          {/* Header */}
          <div className="relative shrink-0 border-b border-border px-6 py-5">
            <SheetPrimitive.Close
              aria-label="Close drawer"
              className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </SheetPrimitive.Close>

            <div className="mb-2 flex flex-wrap items-center gap-2 pr-10">
              <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Exams &amp; Projects Schedule
              </span>
              <span className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
                {currentGrade}% · {currentLetterGrade}
              </span>
              {saveStatus === "saved" && !isDirty && (
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Check className="h-3 w-3" />
                  Synced
                </span>
              )}
            </div>

            <div className="pr-8">
              <SheetPrimitive.Title className="text-2xl font-bold tracking-tight text-foreground">
                {course.title || "Computer Architecture"}
              </SheetPrimitive.Title>

              <SheetPrimitive.Description asChild>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" />
                    {course.professor || "Dr. Elena Vance"}
                  </span>
                  <span>•</span>
                  <a
                    href={`mailto:${course.professorEmail || ""}`}
                    className="inline-flex items-center gap-1.5 hover:text-foreground hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {course.professorEmail || "evance@university.edu"}
                  </a>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                    {course.credits ?? 4} Credits
                  </span>
                </div>
              </SheetPrimitive.Description>
            </div>

            {onOpenMetadata && (
              <div className="mt-3.5 pt-3 border-t border-border flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">
                  Need to adjust syllabus weights or grade cutoffs?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onOpenMetadata();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  Course Metadata &amp; Weights
                </button>
              </div>
            )}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border bg-muted/40 p-3 flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-foreground">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-base font-bold tabular-nums leading-none">
                    {examCount}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Upcoming Exams
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-muted/40 p-3 flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-foreground">
                  <FolderKanban className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-base font-bold tabular-nums leading-none">
                    {projectCount}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Course Projects
                  </p>
                </div>
              </div>
            </div>

            {/* Filter & Add */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Filter schedule items"
                className="inline-flex rounded-lg border border-border bg-muted/40 p-1"
              >
                {(
                  [
                    ["all", `All (${sortedExams.length})`],
                    ["Exam", `Exams (${examCount})`],
                    ["Project", `Projects (${projectCount})`],
                  ] as const
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilterTab(tab)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                      filterTab === tab
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowAddExam(!showAddExam)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
              >
                <Plus className="h-3.5 w-3.5" />
                {showAddExam ? "Cancel" : "Add Exam / Project"}
              </button>
            </div>

            {showAddExam && (
              <div className="space-y-2.5 rounded-lg border border-border bg-muted/30 p-3.5">
                <div className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder="Exam or Project Title"
                    value={newExam.name}
                    onChange={(e) =>
                      setNewExam({ ...newExam, name: e.target.value })
                    }
                    className={`col-span-8 ${inputCls}`}
                  />
                  <select
                    value={newExam.kind}
                    onChange={(e) =>
                      setNewExam({
                        ...newExam,
                        kind: e.target.value as "Exam" | "Project",
                      })
                    }
                    className={`col-span-4 ${inputCls}`}
                  >
                    <option value="Exam">Exam</option>
                    <option value="Project">Project</option>
                  </select>
                </div>

                <div className="grid grid-cols-12 gap-2">
                  <input
                    type="date"
                    value={newExam.date}
                    onChange={(e) =>
                      setNewExam({ ...newExam, date: e.target.value })
                    }
                    className={`col-span-6 ${inputCls}`}
                  />
                  <input
                    type="text"
                    placeholder="Location / Room (e.g. Gates 104)"
                    value={newExam.location}
                    onChange={(e) =>
                      setNewExam({ ...newExam, location: e.target.value })
                    }
                    className={`col-span-6 ${inputCls}`}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleCreateExam}
                  className="w-full rounded-md bg-primary py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Save to Course Schedule
                </button>
              </div>
            )}

            {/* Schedule List */}
            <div className="space-y-2.5">
              {filteredExams.length > 0 ? (
                filteredExams.map((exam) => {
                  const badge = formatDateBadge(exam.date);
                  const kind = inferMilestoneKind(exam);
                  const isAdded = addedStudyExamId === exam.id;

                  return (
                    <div
                      key={exam.id}
                      className="rounded-lg border border-border bg-background p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-md border border-border bg-muted text-center">
                            <span className="text-[9px] font-bold uppercase text-muted-foreground">
                              {badge.month}
                            </span>
                            <span className="text-sm font-bold leading-tight tabular-nums text-foreground">
                              {badge.day}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="rounded border border-border bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-foreground">
                                {kind}
                              </span>
                              <input
                                type="text"
                                value={exam.name}
                                onChange={(e) =>
                                  updateExam(exam.id, "name", e.target.value)
                                }
                                aria-label="Exam or project title"
                                className="w-full truncate rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs font-semibold text-foreground hover:border-border focus:border-ring focus:bg-card outline-none"
                              />
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <label className="inline-flex items-center gap-1 rounded border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground focus-within:border-ring">
                                <Calendar className="h-3 w-3" />
                                <input
                                  type="date"
                                  value={exam.date}
                                  onChange={(e) =>
                                    updateExam(exam.id, "date", e.target.value)
                                  }
                                  aria-label={`${exam.name} date`}
                                  className="bg-transparent text-[11px] text-foreground outline-none"
                                />
                              </label>

                              <label className="inline-flex items-center gap-1 rounded border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground focus-within:border-ring">
                                <MapPin className="h-3 w-3 shrink-0" />
                                <input
                                  type="text"
                                  value={exam.location ?? ""}
                                  placeholder="Room / Location"
                                  onChange={(e) =>
                                    updateExam(
                                      exam.id,
                                      "location",
                                      e.target.value
                                    )
                                  }
                                  aria-label={`${exam.name} location`}
                                  className="w-28 bg-transparent text-[11px] text-foreground outline-none"
                                />
                              </label>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeExam(exam.id)}
                          aria-label={`Remove ${exam.name}`}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between border-t border-border pt-2">
                        <span className="text-[10px] text-muted-foreground">
                          {exam.weightPercent !== undefined
                            ? `Syllabus Weight: ${exam.weightPercent}%`
                            : "Scheduled Milestone"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddToStudyPlan(exam)}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                            isAdded
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-foreground hover:bg-muted"
                          }`}
                        >
                          <BookMarked className="h-3 w-3" />
                          {isAdded ? "Added to Study Plan" : "Add to Study Plan"}
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-lg border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
                  No upcoming items in this view.
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="shrink-0 border-t border-border bg-muted/30 px-6 py-3.5">
            {saveError && (
              <p className="mb-2 text-xs text-destructive flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {saveError}
              </p>
            )}

            <div className="flex items-center justify-between gap-3">
              <div className="text-[11px] text-muted-foreground">
                {saveStatus === "saving" ? (
                  <span className="inline-flex items-center gap-1.5 text-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </span>
                ) : isDirty ? (
                  <span>Unsaved schedule changes · Auto-saving</span>
                ) : saveStatus === "saved" ? (
                  <span>
                    Schedule saved to /api/courses/{course.courseId || "101"}
                  </span>
                ) : (
                  <span>Press Esc or click outside to close</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <SheetPrimitive.Close asChild>
                  <button
                    type="button"
                    className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    Close
                  </button>
                </SheetPrimitive.Close>

                <button
                  type="button"
                  disabled={saveStatus === "saving"}
                  onClick={() => void persist()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {saveStatus === "saving" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </SheetPrimitive.Content>
      </SheetPrimitive.Portal>
    </SheetPrimitive.Root>
  );
}

export default CourseDetailsDrawer;
