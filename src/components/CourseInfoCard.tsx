"use client";

import React, { useState } from "react";
import {
  Trash2,
  Mail,
  User,
  BookOpen,
  SlidersHorizontal,
  Calendar,
  MapPin,
} from "lucide-react";
import CourseDetailsDrawer from "./CourseDetailsDrawer";
import CourseMetadata from "./CourseMetadata";
import {
  type CourseDetailPayload,
  type CourseMetadataExtras,
  type ExamMilestone,
  type FullCourseData,
  DEFAULT_CATEGORIES,
  DEFAULT_EXAM_MILESTONES,
  STANDARD_10_POINT_SCALE,
  computeLetterGrade,
} from "@/lib/course-types";

export interface CourseInfoCardProps
  extends Partial<CourseDetailPayload>,
    CourseMetadataExtras {
  id?: number | string;
  courseName?: string;
  courseGrade?: number;
  courseCredits?: number;
  courseProfessor?: string;
  courseProfessorEmail?: string;
  onDeleteCourse?: () => void;
  onUpdateCourse?: (updated: FullCourseData) => void;
  onAddToStudyPlan?: (exam: ExamMilestone, course: CourseDetailPayload) => void;
  defaultDrawerOpen?: boolean;
}

export default function CourseInfoCard({
  id,
  courseId,
  title,
  courseName,
  currentGrade,
  courseGrade,
  credits,
  courseCredits,
  professor,
  courseProfessor,
  professorEmail,
  courseProfessorEmail,
  categories,
  gradeScale,
  exams,
  onDeleteCourse,
  onUpdateCourse,
  onAddToStudyPlan,
  defaultDrawerOpen = false,
}: CourseInfoCardProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(defaultDrawerOpen);
  const [isMetadataOpen, setIsMetadataOpen] = useState(false);

  const initialCourse: FullCourseData = {
    courseId: String(courseId ?? id ?? "course-101"),
    title: title || courseName || "Computer Architecture",
    currentGrade: currentGrade ?? courseGrade ?? 94,
    credits: credits ?? courseCredits ?? 4,
    professor: professor || courseProfessor || "Dr. Elena Vance",
    professorEmail:
      professorEmail || courseProfessorEmail || "evance@university.edu",
    categories: categories?.length ? categories : DEFAULT_CATEGORIES,
    gradeScale: gradeScale?.length ? gradeScale : STANDARD_10_POINT_SCALE,
    exams: exams?.length ? exams : DEFAULT_EXAM_MILESTONES,
  };

  const [edits, setEdits] = useState<FullCourseData | null>(null);
  const localCourse = edits ?? initialCourse;

  const handleSave = (updated: FullCourseData) => {
    setEdits(updated);
    onUpdateCourse?.(updated);
  };

  const standing = localCourse.currentGrade ?? 94;
  const letterGrade = computeLetterGrade(localCourse.gradeScale, standing);
  const upcomingExams = [...localCourse.exams]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 2);

  return (
    <>
      <div
        onClick={() => setIsDrawerOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsDrawerOpen(true);
          }
        }}
        className="group mx-auto mb-4 w-full cursor-pointer rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs hover:border-foreground/30 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2 pr-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                {localCourse.credits ?? 4} Credits
              </span>
              <span className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground">
                ID: {localCourse.courseId}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {localCourse.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                {localCourse.professor || "TBA"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {localCourse.professorEmail || "No email"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" />
                {localCourse.categories.length} Weighted Categories
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4">
            <div className="text-left sm:text-right">
              <div className="flex items-baseline gap-2 sm:justify-end">
                <span className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
                  {standing}%
                </span>
                <span className="rounded-md border border-border bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                  {letterGrade}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Current Standing
              </p>
            </div>

            {onDeleteCourse && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteCourse();
                }}
                aria-label={`Delete ${localCourse.title}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:text-destructive hover:border-destructive/40"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {upcomingExams.length > 0 ? (
              upcomingExams.map((exam) => (
                <div
                  key={exam.id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground"
                >
                  <Calendar className="h-3 w-3 shrink-0" />
                  <span className="font-medium text-foreground truncate max-w-[160px]">
                    {exam.name}
                  </span>
                  {exam.location && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-[11px]">
                        <MapPin className="h-3 w-3" />
                        {exam.location}
                      </span>
                    </>
                  )}
                </div>
              ))
            ) : (
              <span className="text-xs text-muted-foreground">
                No upcoming exams or projects scheduled
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMetadataOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Metadata &amp; Weights
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsDrawerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Calendar className="h-3.5 w-3.5" />
              Exams &amp; Projects
            </button>
          </div>
        </div>
      </div>

      <CourseMetadata
        open={isMetadataOpen}
        onOpenChange={setIsMetadataOpen}
        course={localCourse}
        onSave={handleSave}
      />

      <CourseDetailsDrawer
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        course={localCourse}
        onSave={handleSave}
        onAddToStudyPlan={onAddToStudyPlan}
        onOpenMetadata={() => setIsMetadataOpen(true)}
      />
    </>
  );
}
