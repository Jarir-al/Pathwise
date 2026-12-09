"use client";

import { useState, useEffect, useCallback } from "react";
import type { CourseDetailPayload, FullCourseData } from "@/lib/course-types";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface UseCoursePersistenceOptions {
  buildPayload: () => FullCourseData;
  onSave?: (updated: FullCourseData) => void;
  autoSave?: boolean;
  canAutoSave?: boolean;
  validateBeforeSave?: () => string | null;
}

export function useCoursePersistence({
  buildPayload,
  onSave,
  autoSave = true,
  canAutoSave = true,
  validateBeforeSave,
}: UseCoursePersistenceOptions) {
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const resetPersistence = useCallback(() => {
    setIsDirty(false);
    setSaveStatus("idle");
    setSaveError(null);
  }, []);

  const persist = useCallback(async () => {
    const validationError = validateBeforeSave?.();
    if (validationError) {
      setSaveStatus("error");
      setSaveError(validationError);
      return false;
    }

    const payload = buildPayload();
    setSaveStatus("saving");
    setSaveError(null);

    try {
      const res = await fetch(
        `/api/courses/${encodeURIComponent(payload.courseId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseId: payload.courseId,
            title: payload.title,
            categories: payload.categories,
            gradeScale: payload.gradeScale,
            exams: payload.exams,
          } satisfies CourseDetailPayload),
        }
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Failed with status ${res.status}`);
      }

      onSave?.(payload);
      setIsDirty(false);
      setSaveStatus("saved");
      return true;
    } catch (err) {
      onSave?.(payload);
      setSaveStatus("error");
      setSaveError(
        err instanceof Error ? err.message : "Failed to save changes"
      );
      return false;
    }
  }, [buildPayload, onSave, validateBeforeSave]);

  useEffect(() => {
    if (!autoSave || !isDirty || !canAutoSave) return;
    const timer = setTimeout(() => {
      void persist();
    }, 850);
    return () => clearTimeout(timer);
  }, [autoSave, isDirty, canAutoSave, persist]);

  return {
    isDirty,
    setIsDirty,
    saveStatus,
    saveError,
    persist,
    resetPersistence,
  };
}
