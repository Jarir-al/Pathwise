import React from "react";
import ExamCard from "@/components/ExamCard";

export default function WelcomeDashboard() {
  return (
    <div className="min-h-screen p-6 max-w-6xl mx-auto">
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-3xl text-foreground">
          Astrolabe{" "}
          <span className="text-muted-foreground text-lg block sm:inline sm:ml-2">
            A Path To The Stars
          </span>
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Welcome back. Your current galaxy in a nutshell.
        </p>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Active Projects */}
        <div className="md:col-span-2 bg-card text-card-foreground p-6 border border-border rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg">Active Projects</h3>
            <button className="text-xs text-foreground hover:underline cursor-pointer">
              + Add New
            </button>
          </div>

          <div className="space-y-3">
            <div className="p-4 bg-muted/50 border border-border rounded-md flex justify-between items-center">
              <div>
                <h4>Startupr</h4>
                <p className="text-xs text-muted-foreground">
                  Building a CRM tailored for Coffee Shops
                </p>
              </div>
              <span className="text-xs bg-background text-foreground border border-border px-2 py-1 rounded">
                Resume Ready
              </span>
            </div>

            <div className="p-4 bg-muted/50 border border-border rounded-md flex justify-between items-center">
              <div>
                <h4>Creative Film</h4>
                <p className="text-xs text-muted-foreground">
                  Short Film about Depression
                </p>
              </div>
              <span className="text-xs bg-background text-foreground border border-border px-2 py-1 rounded">
                Leadership Ready
              </span>
            </div>
          </div>
        </div>

        {/* GPA Tracker */}
        <div className="bg-card text-card-foreground border border-border rounded-lg p-6">
          <h3 className="text-muted-foreground uppercase text-xs">
            Current Semester GPA
          </h3>
          <p className="text-5xl mt-3">3.85</p>
          <div className="mt-6 bg-muted/50 border border-border p-3 rounded-md">
            <p className="text-xs text-muted-foreground">
              Let&apos;s go up! up! up!
            </p>
          </div>
        </div>

        {/* Upcoming Exams */}
        <div className="flex flex-wrap md:flex-nowrap gap-4 w-full items-start md:col-span-3">
          <ExamCard subject="Organic Chemistry" date="April 15" testType="Midterm" />
          <ExamCard subject="Differential Calculus" date="April 19" testType="Midterm" />
          <ExamCard subject="Physics Mechanics" date="April 23" testType="Final" />
        </div>

        {/* Networking Score */}
        <div className="md:col-span-3 bg-card text-card-foreground p-6 border border-border rounded-lg">
          <h3 className="text-lg mb-3">LinkedIn Approachability</h3>
          <div className="w-full bg-muted h-3 rounded-full overflow-hidden">
            <div className="bg-foreground h-full w-[65%]" />
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            AI Suggestion: &quot;Your headline is missing key engineering keywords.&quot;
          </p>
        </div>
      </div>
    </div>
  );
}
