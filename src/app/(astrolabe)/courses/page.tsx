"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import CourseCard from "@/components/CourseInfoCard";
import { CourseDetailsDrawer } from "@/components/CourseDetailsDrawer";
import { mapPrismaCourseToDrawer } from "@/lib/course-adapter";
import type { CourseWithDetails } from "@/actions/courses";
import {
  type ExamMilestone,
  SAMPLE_PRISMA_COURSE,
} from "@/lib/course-types";
import {
  PlusCircle,
  ChevronDown,
  ChevronUp,
  BookMarked,
  Calendar,
  MapPin,
  Trash2,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Loader2,
} from "lucide-react";

interface StudyPlanEntry extends ExamMilestone {
  courseId: string;
  courseTitle: string;
  addedAt?: string;
}

const inputCls =
  "p-2.5 border border-input bg-background rounded-lg text-foreground placeholder:text-muted-foreground text-xs outline-none focus:border-ring";

const emptySubscribe = () => () => {};

function readStoredCourses(): CourseWithDetails[] {
  if (typeof window === "undefined") return [SAMPLE_PRISMA_COURSE];
  try {
    const saved = localStorage.getItem("my-courses-prisma");
    const parsed = saved ? JSON.parse(saved) : null;
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [SAMPLE_PRISMA_COURSE];
  } catch {
    return [SAMPLE_PRISMA_COURSE];
  }
}

function readStoredStudyPlan(): StudyPlanEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem("astrolabe-study-plan");
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function CoursesPage() {
  const [coursesList, setCoursesList] =
    useState<CourseWithDetails[]>(readStoredCourses);
  const [selectedCourse, setSelectedCourse] = useState<CourseWithDetails | null>(
    () => readStoredCourses()[0] ?? SAMPLE_PRISMA_COURSE
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [studyPlan, setStudyPlan] =
    useState<StudyPlanEntry[]>(readStoredStudyPlan);
  const hasHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [showAll, setShowAll] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [addMode, setAddMode] = useState<"syllabus" | "manual">("syllabus");

  const [syllabusFile, setSyllabusFile] = useState<File | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractStep, setExtractStep] = useState("");
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractedCourse, setExtractedCourse] =
    useState<CourseWithDetails | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    credits: "4",
    prof: "",
    email: "",
  });

  useEffect(() => {
    if (hasHydrated && coursesList.length > 0) {
      localStorage.setItem("my-courses-prisma", JSON.stringify(coursesList));
    }
  }, [coursesList, hasHydrated]);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<{
        courseId: string;
        courseTitle: string;
        exam: ExamMilestone;
      }>;
      if (!custom.detail?.exam) return;
      const { courseId, courseTitle, exam } = custom.detail;
      setStudyPlan((prev) => {
        const next = [
          ...prev.filter((item) => item.id !== exam.id),
          { ...exam, courseId, courseTitle, addedAt: new Date().toISOString() },
        ];
        localStorage.setItem("astrolabe-study-plan", JSON.stringify(next));
        return next;
      });
    };
    window.addEventListener("astrolabe:add-to-study-plan", handler);
    return () =>
      window.removeEventListener("astrolabe:add-to-study-plan", handler);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setExtractError("Please upload a PDF syllabus document (.pdf).");
      return;
    }
    setSyllabusFile(file);
    setExtractError(null);
    setExtractedCourse(null);
  };

  const handleExtractSyllabus = async () => {
    if (!syllabusFile) return;
    setIsExtracting(true);
    setExtractError(null);
    setExtractStep("Uploading syllabus PDF...");

    const timers = [
      setTimeout(
        () => setExtractStep("Gemini parsing syllabus structure..."),
        1200
      ),
      setTimeout(
        () =>
          setExtractStep("Extracting grade categories & weight percentages..."),
        2600
      ),
      setTimeout(
        () =>
          setExtractStep(
            "Detecting exam milestones, projects & due dates..."
          ),
        4200
      ),
    ];

    try {
      const bodyData = new FormData();
      bodyData.append("file", syllabusFile);
      const res = await fetch("/api/syllabus/upload", {
        method: "POST",
        body: bodyData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(
          data.error || "Failed to extract syllabus. Check parser service."
        );
      }
      setExtractStep("Extraction complete!");
      setExtractedCourse(data.course);
    } catch (err) {
      setExtractError(
        err instanceof Error
          ? err.message
          : "Extraction failed. Please verify the syllabus extractor service is running."
      );
    } finally {
      timers.forEach(clearTimeout);
      setIsExtracting(false);
    }
  };

  const handleConfirmExtractedCourse = () => {
    if (!extractedCourse) return;
    setCoursesList((prev) => [extractedCourse, ...prev]);
    setSelectedCourse(extractedCourse);
    setIsDrawerOpen(true);
    setShowAddForm(false);
    setSyllabusFile(null);
    setExtractedCourse(null);
    setExtractStep("");
  };

  const addCourseManual = () => {
    if (!formData.name) return;
    const newId = `course-${Date.now()}`;
    const now = new Date();
    const newCourse: CourseWithDetails = {
      id: newId,
      name: formData.name,
      code: formData.code || "CS 1000",
      term: "Fall 2026",
      instructor: formData.prof || null,
      instructorEmail: formData.email || null,
      officeHours: null,
      syllabusUrl: null,
      rawExtractedJson: null,
      userId: "user-default",
      createdAt: now,
      updatedAt: now,
      gradeCategories: [
        {
          id: `cat-${Date.now()}-1`,
          courseId: newId,
          name: "Exams",
          weight: 50,
          dropLowest: 0,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: `cat-${Date.now()}-2`,
          courseId: newId,
          name: "Assignments",
          weight: 50,
          dropLowest: 0,
          createdAt: now,
          updatedAt: now,
        },
      ],
      deliverables: [],
    };
    setCoursesList((prev) => [newCourse, ...prev]);
    setSelectedCourse(newCourse);
    setFormData({ name: "", code: "", credits: "4", prof: "", email: "" });
    setShowAddForm(false);
  };

  const deleteCourse = (id: string) => {
    const remaining = coursesList.filter((c) => c.id !== id);
    setCoursesList(remaining);
    if (selectedCourse?.id === id) {
      setSelectedCourse(remaining[0] ?? null);
    }
  };

  const removeStudyPlanItem = (examId: string) => {
    setStudyPlan((prev) => {
      const next = prev.filter((item) => item.id !== examId);
      localStorage.setItem("astrolabe-study-plan", JSON.stringify(next));
      return next;
    });
  };

  if (!hasHydrated) {
    return <div className="max-w-4xl mx-auto p-6 opacity-0">Loading...</div>;
  }

  const visibleCourses = showAll ? coursesList : coursesList.slice(0, 1);

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-8 border-b border-border pb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Academics
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Manage your courses, syllabus grading weights, and exam schedules
          </p>
        </div>

        <button
          onClick={() => {
            setShowAddForm(!showAddForm);
            setExtractedCourse(null);
            setExtractError(null);
          }}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg font-semibold hover:bg-primary/90 text-xs shadow-xs cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          {showAddForm ? "Cancel" : "Add Course"}
        </button>
      </div>

      {/* Add Course Form */}
      {showAddForm && (
        <div className="mb-8 rounded-xl border border-border bg-card text-card-foreground p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAddMode("syllabus")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  addMode === "syllabus"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Auto-Extract from Syllabus (PDF)
              </button>
              <button
                type="button"
                onClick={() => setAddMode("manual")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  addMode === "manual"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                Manual Entry
              </button>
            </div>

            <span className="text-[11px] text-muted-foreground hidden sm:inline">
              {addMode === "syllabus"
                ? "Auto-generates weights, deliverables & exams"
                : "Enter course details manually"}
            </span>
          </div>

          {addMode === "syllabus" && (
            <div className="space-y-4">
              {!extractedCourse ? (
                <>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center cursor-pointer ${
                      syllabusFile
                        ? "border-primary bg-muted/40"
                        : "border-border hover:border-foreground/40 hover:bg-muted/30"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground mb-2.5">
                      {isExtracting ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <FileText className="h-5 w-5" />
                      )}
                    </div>

                    {syllabusFile ? (
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                          {syllabusFile.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {(syllabusFile.size / 1024).toFixed(1)} KB · Ready to
                          extract
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                          Drag and drop course syllabus PDF here, or browse
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Supports course syllabi in PDF format (.pdf)
                        </p>
                      </div>
                    )}
                  </div>

                  {extractError && (
                    <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{extractError}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      {isExtracting && (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span className="font-medium text-foreground">
                            {extractStep}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!syllabusFile || isExtracting}
                      onClick={handleExtractSyllabus}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-40 cursor-pointer"
                    >
                      {isExtracting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      {isExtracting
                        ? "Extracting Course Details..."
                        : "Auto-Extract Course Data"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded border border-border bg-card px-2 py-0.5 text-[11px] font-bold uppercase text-foreground">
                          {extractedCourse.code}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-[10px] font-semibold text-foreground">
                          <CheckCircle2 className="h-3 w-3" /> Parsed
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-foreground">
                        {extractedCourse.name}
                      </h3>
                      {extractedCourse.instructor && (
                        <p className="text-xs text-muted-foreground">
                          Instructor:{" "}
                          <strong className="text-foreground">
                            {extractedCourse.instructor}
                          </strong>
                          {extractedCourse.officeHours &&
                            ` · ${extractedCourse.officeHours}`}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setExtractedCourse(null);
                        setSyllabusFile(null);
                      }}
                      className="text-xs font-medium text-muted-foreground hover:text-foreground underline underline-offset-2 cursor-pointer"
                    >
                      Upload Different File
                    </button>
                  </div>

                  <div className="rounded-lg border border-border bg-card p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                      <span>
                        Grade Distribution ({extractedCourse.gradeCategories.length}{" "}
                        Categories)
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        Total:{" "}
                        {extractedCourse.gradeCategories.reduce(
                          (s, c) => s + c.weight,
                          0
                        )}
                        %
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {extractedCourse.gradeCategories.map((cat) => (
                        <div
                          key={cat.id}
                          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2 py-1 text-xs text-foreground"
                        >
                          <span>{cat.name}</span>
                          <span className="rounded bg-primary text-primary-foreground px-1.5 text-[10px] font-bold">
                            {cat.weight}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border border-border bg-card p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                      <span>
                        Deliverables &amp; Exams (
                        {extractedCourse.deliverables.length} Items)
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        Chronological
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                      {extractedCourse.deliverables.map((del) => {
                        const dateStr = del.dueDate
                          ? new Date(del.dueDate).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "TBD";
                        return (
                          <div
                            key={del.id}
                            className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/40 p-2 text-xs text-foreground"
                          >
                            <span
                              className="truncate max-w-[170px]"
                              title={del.title}
                            >
                              {del.title}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-muted-foreground">
                              <span>{dateStr}</span>
                              {del.pointsPossible !== null && (
                                <span className="rounded bg-muted px-1 text-[10px] font-bold text-foreground">
                                  {del.pointsPossible}%
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setExtractedCourse(null)}
                      className="rounded-lg border border-border px-3.5 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                    >
                      Re-Extract
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmExtractedCourse}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 cursor-pointer"
                    >
                      Add Course &amp; Open Schedule
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {addMode === "manual" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                placeholder="Course Name (e.g. Operating Systems)"
                className={inputCls}
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
              <input
                placeholder="Course Code (e.g. CS 4410)"
                className={inputCls}
                value={formData.code}
                onChange={(e) =>
                  setFormData({ ...formData, code: e.target.value })
                }
              />
              <input
                placeholder="Credits"
                type="number"
                className={inputCls}
                value={formData.credits}
                onChange={(e) =>
                  setFormData({ ...formData, credits: e.target.value })
                }
              />
              <input
                placeholder="Professor Name"
                className={inputCls}
                value={formData.prof}
                onChange={(e) =>
                  setFormData({ ...formData, prof: e.target.value })
                }
              />
              <input
                placeholder="Professor Email"
                className={`${inputCls} col-span-full`}
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
              />
              <button
                type="button"
                onClick={addCourseManual}
                className="bg-primary text-primary-foreground font-semibold py-2.5 rounded-lg hover:bg-primary/90 col-span-full text-xs cursor-pointer"
              >
                Save Course Manually
              </button>
            </div>
          )}
        </div>
      )}

      {/* Courses Section */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Your Courses ({coursesList.length})
          </h2>
          <span className="text-xs text-muted-foreground">
            Click any course card to open Schedule &amp; Deliverables Drawer
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {visibleCourses.length > 0 ? (
            visibleCourses.map((course) => {
              const mapped = mapPrismaCourseToDrawer(course);
              return (
                <div
                  key={course.id}
                  onClick={() => {
                    setSelectedCourse(course);
                    setIsDrawerOpen(true);
                  }}
                  className="cursor-pointer"
                >
                  <CourseCard
                    {...mapped}
                    currentGrade={mapped.currentGrade ?? 94}
                    onDeleteCourse={() => deleteCourse(course.id)}
                  />
                </div>
              );
            })
          ) : (
            <p className="text-muted-foreground italic text-sm">
              No courses added yet. Upload a syllabus above to get started!
            </p>
          )}
        </div>

        {coursesList.length > 1 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="w-full mt-3 py-2.5 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-muted border border-dashed border-border rounded-lg cursor-pointer"
          >
            {showAll ? (
              <>
                <ChevronUp className="w-4 h-4" /> Show Less
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" /> View {coursesList.length - 1}{" "}
                other courses
              </>
            )}
          </button>
        )}
      </div>

      <CourseDetailsDrawer
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        course={mapPrismaCourseToDrawer(selectedCourse)}
      />

      {/* Study Plan Section */}
      <div id="study-tools" className="pt-8 border-t border-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Active Study Plan
          </h2>
          <span className="text-xs text-muted-foreground">
            {studyPlan.length} milestone{studyPlan.length === 1 ? "" : "s"}{" "}
            queued
          </span>
        </div>

        {studyPlan.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {studyPlan.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <BookMarked className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {item.courseTitle}
                    </span>
                  </div>
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.name}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {item.date}
                    </span>
                    {item.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {item.location}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.weightPercent !== undefined && (
                    <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-bold text-foreground">
                      {item.weightPercent}%
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeStudyPlanItem(item.id)}
                    aria-label={`Remove ${item.name} from study plan`}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            Open a course drawer and click &ldquo;Add to Study Plan&rdquo; on any
            exam milestone to queue it here.
          </div>
        )}
      </div>
    </div>
  );
}
