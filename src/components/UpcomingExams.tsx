"use client";

import { useEffect, useState } from "react";
import type { CourseWithDetails } from "@/actions/courses";
import { mapPrismaCourseToDrawer } from "@/lib/course-adapter";
import { SAMPLE_PRISMA_COURSE } from "@/lib/sample-course";
import ExamCard from "@/components/ExamCard";

export default function UpcomingExams() {
  const [exams, setExams] = useState<{ id: string; subject: string; date: string; name: string }[] | null>(null);

  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      let courses: CourseWithDetails[] = [SAMPLE_PRISMA_COURSE];
      try {
        const saved = localStorage.getItem("my-courses-prisma");
        const parsed: unknown = saved === null ? null : JSON.parse(saved);
        if (Array.isArray(parsed)) courses = parsed;
      } catch {
        // Match the courses page fallback when browser storage is unavailable.
      }
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      setExams(courses.flatMap((course) => {
        const mapped = mapPrismaCourseToDrawer(course);
        return mapped.exams.filter((exam) => {
          if (exam.kind === "Project" || exam.kind === "Deliverable") return false;
          if (!exam.kind && /project|lab|deliverable|simulator|core/i.test(exam.name)) return false;
          const date = new Date(`${exam.date}T00:00:00`);
          return !Number.isNaN(date.getTime()) && date >= today;
        }).map((exam) => ({
          id: `${course.id}:${exam.id}`,
          subject: mapped.title,
          date: exam.date,
          name: exam.name,
        }));
      }).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)).slice(0, 3));
      clearTimeout(midnightTimer);
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      midnightTimer = setTimeout(refresh, midnight.getTime() - now.getTime() + 50);
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("astrolabe:courses-updated", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(midnightTimer);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("astrolabe:courses-updated", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  if (exams === null) return <p className="text-muted-foreground">Loading upcoming exams...</p>;
  if (exams.length === 0) return <p className="text-muted-foreground">No upcoming exams scheduled.</p>;
  return exams.map((exam) => (
    <ExamCard key={exam.id} subject={exam.subject} testType={exam.name}
      date={new Date(`${exam.date}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} />
  ));
}
