"use client";

import React, { useState, useMemo, useRef, useCallback } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  X,
  Check,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  FileText,
  Mail,
  User,
  BookOpen,
  RefreshCw,
  SlidersHorizontal,
  Save,
  Loader2,
} from "lucide-react";
import {
  type GradeCategory,
  type GradeScaleCutoff,
  type FullCourseData,
  STANDARD_10_POINT_SCALE,
  CUSTOM_COURSE_CURVE_SCALE,
  DEFAULT_CATEGORIES,
  computeLetterGrade,
} from "@/lib/course-types";
import { useCoursePersistence } from "@/hooks/use-course-persistence";

export interface CourseMetadataProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  mode?: "modal" | "inline";
  course: FullCourseData;
  onSave?: (updated: FullCourseData) => void;
  autoSave?: boolean;
}

const SEGMENT_SHADES = [
  "bg-foreground",
  "bg-foreground/75",
  "bg-foreground/55",
  "bg-foreground/35",
  "bg-foreground/20",
  "bg-muted-foreground",
];

const fieldCls =
  "w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-ring";

export function CourseMetadata({
  open = false,
  onOpenChange,
  mode = "modal",
  course,
  onSave,
  autoSave = true,
}: CourseMetadataProps) {
  const [prevCourseId, setPrevCourseId] = useState(course.courseId);
  const [title, setTitle] = useState(course.title || "Computer Architecture");
  const [professor, setProfessor] = useState(
    course.professor || "Dr. Elena Vance"
  );
  const [professorEmail, setProfessorEmail] = useState(
    course.professorEmail || "evance@university.edu"
  );
  const [credits, setCredits] = useState<number>(course.credits ?? 4);
  const [currentGrade, setCurrentGrade] = useState<number>(
    course.currentGrade ?? 94
  );
  const [categories, setCategories] = useState<GradeCategory[]>(
    course.categories?.length ? course.categories : DEFAULT_CATEGORIES
  );
  const [gradeScale, setGradeScale] = useState<GradeScaleCutoff[]>(
    course.gradeScale?.length
      ? course.gradeScale
      : STANDARD_10_POINT_SCALE.map((c) => ({ ...c }))
  );
  const [scalePreset, setScalePreset] = useState<"standard" | "curve">(
    "standard"
  );

  const [isSyncingPdf, setIsSyncingPdf] = useState(false);
  const [pdfSyncMessage, setPdfSyncMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalWeight = useMemo(() => {
    const raw = categories.reduce(
      (sum, cat) => sum + (Number.isFinite(cat.weight) ? cat.weight : 0),
      0
    );
    return Math.round(raw * 10) / 10;
  }, [categories]);

  const isWeightValid = totalWeight === 100;

  const scaleConflictIndex = useMemo(() => {
    for (let i = 0; i < gradeScale.length - 1; i++) {
      if (gradeScale[i].minScore <= gradeScale[i + 1].minScore) return i;
    }
    return -1;
  }, [gradeScale]);

  const isScaleSorted = scaleConflictIndex === -1;

  const buildPayload = useCallback(
    (): FullCourseData => ({
      courseId: String(course.courseId || "course-101"),
      title,
      categories,
      gradeScale,
      exams: course.exams ?? [],
      professor,
      professorEmail,
      credits,
      currentGrade,
    }),
    [
      course.courseId,
      course.exams,
      title,
      categories,
      gradeScale,
      professor,
      professorEmail,
      credits,
      currentGrade,
    ]
  );

  const validateBeforeSave = useCallback(
    () =>
      isScaleSorted
        ? null
        : "Fix grade cutoff order before saving (each cutoff must be strictly greater than the next).",
    [isScaleSorted]
  );

  const {
    isDirty,
    setIsDirty,
    saveStatus,
    saveError,
    persist,
    resetPersistence,
  } = useCoursePersistence({
    buildPayload,
    onSave,
    autoSave,
    canAutoSave: isScaleSorted,
    validateBeforeSave,
  });

  if (course.courseId !== prevCourseId) {
    setPrevCourseId(course.courseId);
    setTitle(course.title || "Computer Architecture");
    setProfessor(course.professor || "Dr. Elena Vance");
    setProfessorEmail(course.professorEmail || "evance@university.edu");
    setCredits(course.credits ?? 4);
    setCurrentGrade(course.currentGrade ?? 94);
    setCategories(
      course.categories?.length ? course.categories : DEFAULT_CATEGORIES
    );
    setGradeScale(
      course.gradeScale?.length
        ? course.gradeScale
        : STANDARD_10_POINT_SCALE.map((c) => ({ ...c }))
    );
    resetPersistence();
  }

  const currentLetterGrade = useMemo(
    () => computeLetterGrade(gradeScale, currentGrade),
    [gradeScale, currentGrade]
  );

  const handleAutoNormalizeWeights = () => {
    if (categories.length === 0) return;
    if (totalWeight <= 0) {
      const equal = Math.floor(100 / categories.length);
      setCategories(
        categories.map((c, idx) => ({
          ...c,
          weight: idx === 0 ? 100 - equal * (categories.length - 1) : equal,
        }))
      );
      setIsDirty(true);
      return;
    }
    let running = 0;
    setCategories(
      categories.map((c, idx) => {
        if (idx === categories.length - 1) {
          return { ...c, weight: Math.max(0, 100 - running) };
        }
        const normalized = Math.round((c.weight / totalWeight) * 100);
        running += normalized;
        return { ...c, weight: normalized };
      })
    );
    setIsDirty(true);
  };

  const enforceSortedScale = () => {
    const next = gradeScale.map((item) => ({ ...item }));
    for (let i = 1; i < next.length; i++) {
      if (next[i].minScore >= next[i - 1].minScore) {
        next[i].minScore = Math.max(0, next[i - 1].minScore - 1);
      }
    }
    setGradeScale(next);
    setIsDirty(true);
  };

  const updateCutoffScore = (index: number, rawValue: number) => {
    const clamped = Math.max(0, Math.min(100, rawValue));
    setGradeScale((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, minScore: clamped } : item
      )
    );
    setScalePreset("curve");
    setIsDirty(true);
  };

  const handleCutoffBlur = (index: number) => {
    const upper = index > 0 ? gradeScale[index - 1].minScore - 1 : 100;
    const lower =
      index < gradeScale.length - 1 ? gradeScale[index + 1].minScore + 1 : 0;
    const cur = gradeScale[index].minScore;
    if (cur > upper || cur < lower) {
      const safe = Math.max(lower, Math.min(upper, cur));
      setGradeScale((prev) =>
        prev.map((item, idx) =>
          idx === index ? { ...item, minScore: safe } : item
        )
      );
    }
  };

  const applyScalePreset = (preset: "standard" | "curve") => {
    setScalePreset(preset);
    const src =
      preset === "standard"
        ? STANDARD_10_POINT_SCALE
        : CUSTOM_COURSE_CURVE_SCALE;
    setGradeScale(src.map((c) => ({ ...c })));
    setIsDirty(true);
  };

  const updateCategory = (
    id: string,
    field: keyof GradeCategory,
    value: string | number | undefined
  ) => {
    setCategories((prev) =>
      prev.map((cat) => (cat.id === id ? { ...cat, [field]: value } : cat))
    );
    setIsDirty(true);
  };

  const handleSyllabusSync = async (file: File) => {
    setIsSyncingPdf(true);
    setPdfSyncMessage("Extracting syllabus...");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/syllabus/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to extract syllabus.");
      }

      if (data.course) {
        if (data.course.name) setTitle(data.course.name);
        if (data.course.instructor) setProfessor(data.course.instructor);
        if (data.course.instructorEmail) {
          setProfessorEmail(data.course.instructorEmail);
        }
        if (
          Array.isArray(data.course.gradeCategories) &&
          data.course.gradeCategories.length > 0
        ) {
          setCategories(
            data.course.gradeCategories.map((c: GradeCategory) => ({
              id: c.id,
              name: c.name,
              weight: c.weight,
              dropLowest: c.dropLowest ?? 0,
            }))
          );
        }
        if (
          Array.isArray(data.letterGradeScale) &&
          data.letterGradeScale.length > 0
        ) {
          setGradeScale(data.letterGradeScale);
        }
      }
      setPdfSyncMessage(
        `Extracted weights & grading policy from ${file.name}`
      );
      setIsDirty(true);
    } catch (err) {
      setPdfSyncMessage(
        err instanceof Error ? err.message : "Failed to extract syllabus."
      );
    } finally {
      setIsSyncingPdf(false);
    }
  };

  const metadataBody = (
    <div className="flex flex-col bg-card text-card-foreground">
      {/* Header */}
      <div className="relative border-b border-border px-6 py-5">
        {mode === "modal" && (
          <DialogPrimitive.Close
            aria-label="Close metadata settings"
            className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        )}

        <div className="mb-3 flex flex-wrap items-center gap-2 pr-10">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <SlidersHorizontal className="h-3 w-3" />
            Course Metadata &amp; Grading Policy
          </span>
          <span className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
            {currentGrade}% · {currentLetterGrade}
          </span>
          {saveStatus === "saving" && (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              Saving...
            </span>
          )}
          {saveStatus === "saved" && !isDirty && (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Check className="h-3 w-3" />
              Saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-6">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Course Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setIsDirty(true);
              }}
              className={`${fieldCls} font-semibold`}
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Credits
            </label>
            <div className="flex items-center gap-1.5 rounded-md border border-input bg-background px-2.5 py-1.5">
              <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <input
                type="number"
                min={0}
                max={12}
                value={credits}
                onChange={(e) => {
                  setCredits(Number(e.target.value) || 0);
                  setIsDirty(true);
                }}
                className="w-full bg-transparent text-xs font-semibold text-foreground outline-none"
              />
            </div>
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Current Standing (%)
            </label>
            <input
              type="number"
              min={0}
              max={110}
              value={currentGrade}
              onChange={(e) => {
                setCurrentGrade(Number(e.target.value) || 0);
                setIsDirty(true);
              }}
              className={`${fieldCls} font-semibold`}
            />
          </div>

          <div className="sm:col-span-6">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Instructor Name
            </label>
            <div className="flex items-center gap-2 rounded-md border border-input bg-background px-2.5 py-1.5">
              <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <input
                type="text"
                value={professor}
                onChange={(e) => {
                  setProfessor(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Professor Name"
                className="w-full bg-transparent text-xs text-foreground outline-none"
              />
            </div>
          </div>
          <div className="sm:col-span-6">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Instructor Email
            </label>
            <div className="flex items-center gap-2 rounded-md border border-input bg-background px-2.5 py-1.5">
              <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <input
                type="email"
                value={professorEmail}
                onChange={(e) => {
                  setProfessorEmail(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Professor Email"
                className="w-full bg-transparent text-xs text-foreground outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="max-h-[65vh] overflow-y-auto px-6 py-5 space-y-6">
        {/* 1. Grade Distribution */}
        <section aria-labelledby="meta-weights-heading" className="space-y-3">
          <div>
            <h3
              id="meta-weights-heading"
              className="text-xs font-semibold uppercase tracking-wider text-foreground"
            >
              Grade Distribution &amp; Deliverable Weights
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Configure syllabus category weights and drop-lowest rules
            </p>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                {isWeightValid ? (
                  <CheckCircle2 className="h-4 w-4 text-foreground" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-foreground" />
                )}
                <span className="text-xs font-medium text-foreground">
                  Total Weight Balance
                </span>
              </div>

              <div className="flex items-center gap-2">
                {!isWeightValid && (
                  <button
                    type="button"
                    onClick={handleAutoNormalizeWeights}
                    className="rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted"
                  >
                    Auto-normalize weights
                  </button>
                )}
                <span className="rounded-md bg-primary px-2 py-0.5 text-xs font-bold tabular-nums text-primary-foreground">
                  {totalWeight}% / 100%
                </span>
              </div>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted flex gap-0.5 p-0.5">
              {categories.map((cat, idx) => {
                const pct = Math.max(
                  0,
                  Math.min(100, (cat.weight / Math.max(100, totalWeight)) * 100)
                );
                if (pct <= 0) return null;
                return (
                  <div
                    key={cat.id}
                    style={{ width: `${pct}%` }}
                    title={`${cat.name}: ${cat.weight}%`}
                    className={`h-full first:rounded-l-full last:rounded-r-full ${
                      SEGMENT_SHADES[idx % SEGMENT_SHADES.length]
                    }`}
                  />
                );
              })}
            </div>

            {!isWeightValid ? (
              <p
                role="status"
                aria-live="polite"
                className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Total weights equal {totalWeight}%. Must equal 100%.
              </p>
            ) : (
              <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1">
                {categories.map((cat, idx) => (
                  <span
                    key={cat.id}
                    className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        SEGMENT_SHADES[idx % SEGMENT_SHADES.length]
                      }`}
                    />
                    <span className="text-foreground">{cat.name}</span>
                    <span className="tabular-nums">{cat.weight}%</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-border overflow-hidden">
            <div className="grid grid-cols-12 gap-2 border-b border-border bg-muted/50 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <div className="col-span-5">Category Name</div>
              <div className="col-span-3 text-right">Weight (%)</div>
              <div className="col-span-3 text-center">Drop Lowest</div>
              <div className="col-span-1" />
            </div>

            <div className="divide-y divide-border">
              {categories.map((cat, idx) => {
                const dropCount = cat.dropLowest ?? 0;
                return (
                  <div
                    key={cat.id}
                    className="grid grid-cols-12 items-center gap-2 px-3 py-2"
                  >
                    <div className="col-span-5 flex items-center gap-2">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          SEGMENT_SHADES[idx % SEGMENT_SHADES.length]
                        }`}
                      />
                      <input
                        type="text"
                        value={cat.name}
                        onChange={(e) =>
                          updateCategory(cat.id, "name", e.target.value)
                        }
                        aria-label="Category name"
                        className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs font-medium text-foreground hover:border-border focus:border-ring focus:bg-background outline-none"
                      />
                    </div>

                    <div className="col-span-3 flex items-center justify-end">
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={cat.weight}
                          onChange={(e) =>
                            updateCategory(
                              cat.id,
                              "weight",
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          aria-label={`${cat.name} weight percentage`}
                          className="w-16 rounded-md border border-input bg-background pr-5 pl-2 py-1 text-right text-xs font-semibold tabular-nums text-foreground outline-none focus:border-ring"
                        />
                        <span className="pointer-events-none absolute right-2 text-[11px] text-muted-foreground">
                          %
                        </span>
                      </div>
                    </div>

                    <div className="col-span-3 flex items-center justify-center">
                      {dropCount > 0 ? (
                        <div className="inline-flex items-center rounded-md border border-border bg-muted/50 p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateCategory(
                                cat.id,
                                "dropLowest",
                                Math.max(0, dropCount - 1)
                              )
                            }
                            aria-label="Decrease drop lowest"
                            className="h-5 w-5 rounded text-xs text-muted-foreground hover:bg-background hover:text-foreground"
                          >
                            -
                          </button>
                          <span className="px-1.5 text-[11px] font-semibold tabular-nums text-foreground">
                            {dropCount}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCategory(
                                cat.id,
                                "dropLowest",
                                Math.min(5, dropCount + 1)
                              )
                            }
                            aria-label="Increase drop lowest"
                            className="h-5 w-5 rounded text-xs text-muted-foreground hover:bg-background hover:text-foreground"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            updateCategory(cat.id, "dropLowest", 1)
                          }
                          className="rounded-md border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                        >
                          None
                        </button>
                      )}
                    </div>

                    <div className="col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setCategories((prev) =>
                            prev.filter((c) => c.id !== cat.id)
                          );
                          setIsDirty(true);
                        }}
                        aria-label={`Remove ${cat.name}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCategories((prev) => [
                ...prev,
                {
                  id: `cat-${Date.now()}`,
                  name: "New Category",
                  weight: 0,
                  dropLowest: 0,
                },
              ]);
              setIsDirty(true);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Category
          </button>
        </section>

        <div className="border-t border-border" />

        {/* 2. Letter Grade Cutoffs */}
        <section aria-labelledby="meta-scale-heading" className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3
                id="meta-scale-heading"
                className="text-xs font-semibold uppercase tracking-wider text-foreground"
              >
                Letter Grade Thresholds &amp; Cutoffs
              </h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Strictly descending score cutoffs (A &gt; A- &gt; B+)
              </p>
            </div>

            <div
              role="group"
              aria-label="Grading scale presets"
              className="inline-flex rounded-lg border border-border bg-muted/40 p-1"
            >
              <button
                type="button"
                onClick={() => applyScalePreset("standard")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                  scalePreset === "standard"
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Standard 10-Point Scale
              </button>
              <button
                type="button"
                onClick={() => applyScalePreset("curve")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium ${
                  scalePreset === "curve"
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <SlidersHorizontal className="h-3 w-3" />
                Custom Course Curve
              </button>
            </div>
          </div>

          {!isScaleSorted && scaleConflictIndex >= 0 && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  <strong>{gradeScale[scaleConflictIndex].letter}</strong> (
                  {gradeScale[scaleConflictIndex].minScore}%) must be strictly
                  greater than{" "}
                  <strong>{gradeScale[scaleConflictIndex + 1].letter}</strong> (
                  {gradeScale[scaleConflictIndex + 1].minScore}%).
                </span>
              </div>
              <button
                type="button"
                onClick={enforceSortedScale}
                className="shrink-0 rounded border border-destructive/40 px-2 py-0.5 text-[11px] font-semibold hover:bg-destructive/20"
              >
                Fix Order
              </button>
            </div>
          )}

          <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-3">
            <div className="flex h-6 w-full overflow-hidden rounded-md border border-border bg-background">
              {gradeScale.map((t, i) => {
                const upper = i === 0 ? 100 : gradeScale[i - 1].minScore;
                const span = Math.max(2, ((upper - t.minScore) / 45) * 100);
                const isCurrentBand =
                  currentGrade >= t.minScore &&
                  (i === 0 || currentGrade < upper);
                return (
                  <div
                    key={t.letter}
                    style={{ width: `${span}%` }}
                    className={`flex items-center justify-center border-r border-border text-[10px] font-bold last:border-r-0 ${
                      isCurrentBand
                        ? "bg-primary text-primary-foreground"
                        : i % 2 === 0
                        ? "bg-muted text-foreground"
                        : "bg-background text-muted-foreground"
                    }`}
                    title={`${t.letter}: ≥ ${t.minScore}%`}
                  >
                    {t.letter}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {gradeScale.map((cutoff, idx) => {
                const isCurrent = cutoff.letter === currentLetterGrade;
                const hasConflict =
                  idx === scaleConflictIndex || idx === scaleConflictIndex + 1;
                const maxAllowed =
                  idx > 0 ? gradeScale[idx - 1].minScore - 1 : 100;
                const minAllowed =
                  idx < gradeScale.length - 1
                    ? gradeScale[idx + 1].minScore + 1
                    : 0;

                return (
                  <div
                    key={cutoff.letter}
                    className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 ${
                      hasConflict
                        ? "border-destructive/60 bg-destructive/10"
                        : isCurrent
                        ? "border-primary bg-muted/60"
                        : "border-border bg-background"
                    }`}
                  >
                    <span className="text-xs font-bold text-foreground">
                      {cutoff.letter}
                    </span>

                    <div className="flex items-center gap-0.5">
                      <span className="text-[10px] text-muted-foreground">
                        ≥
                      </span>
                      <input
                        type="number"
                        min={minAllowed}
                        max={maxAllowed}
                        value={cutoff.minScore}
                        onChange={(e) =>
                          updateCutoffScore(idx, Number(e.target.value) || 0)
                        }
                        onBlur={() => handleCutoffBlur(idx)}
                        aria-label={`${cutoff.letter} minimum score cutoff`}
                        className="w-11 rounded border border-input bg-card px-1 py-0.5 text-right text-xs font-semibold tabular-nums text-foreground outline-none focus:border-ring"
                      />
                      <span className="text-[10px] text-muted-foreground">
                        %
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Syllabus Re-extract */}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleSyllabusSync(file);
            }}
          />
          <button
            type="button"
            disabled={isSyncingPdf}
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-60"
          >
            {isSyncingPdf ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5" />
            )}
            <span>
              {isSyncingPdf
                ? "Re-extracting syllabus weights & cutoffs..."
                : "Sync / Re-extract Weights from Syllabus (PDF)"}
            </span>
          </button>
          {pdfSyncMessage && (
            <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
              {pdfSyncMessage}
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-border bg-muted/30 px-6 py-3.5">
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
                Saving metadata...
              </span>
            ) : isDirty ? (
              <span>Unsaved metadata changes</span>
            ) : saveStatus === "saved" ? (
              <span>
                Metadata synced to /api/courses/{course.courseId || "101"}
              </span>
            ) : (
              <span>Course grading weights &amp; scale configuration</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {mode === "modal" && (
              <DialogPrimitive.Close asChild>
                <button
                  type="button"
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  Done
                </button>
              </DialogPrimitive.Close>
            )}

            <button
              type="button"
              disabled={saveStatus === "saving" || !isScaleSorted}
              onClick={() => void persist()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {saveStatus === "saving" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save Metadata
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (mode === "inline") {
    return (
      <div className="overflow-hidden rounded-xl border border-border shadow-sm">
        {metadataBody}
      </div>
    );
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <DialogPrimitive.Content
          aria-label={`${title} Course Metadata and Grading Settings`}
          className="fixed left-1/2 top-1/2 z-50 w-[95vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-border bg-card shadow-xl outline-none"
        >
          <DialogPrimitive.Title className="sr-only">
            {title} Metadata &amp; Grading Policy
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Configure course instructor details, syllabus grade distributions,
            and letter grade cutoffs.
          </DialogPrimitive.Description>
          {metadataBody}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export default CourseMetadata;
