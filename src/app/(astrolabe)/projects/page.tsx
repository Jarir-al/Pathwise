"use client";
import React, { useState, useEffect, useSyncExternalStore } from "react";
import {
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Send,
  X,
  BarChart2,
  Activity,
  Lightbulb,
} from "lucide-react";

interface Sticky {
  id: number;
  text: string;
  color: string;
}
interface Action {
  id: number;
  date: string;
  text: string;
}
interface Metric {
  id: number;
  label: string;
  value: string;
}

interface Project {
  id: number;
  title: string;
  isOpen: boolean;
  stickies: Sticky[];
  actions: Action[];
  metrics: Metric[];
}

const emptySubscribe = () => () => {};

function readStoredProjects(): Project[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem("my-projects-v3");
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ProjectManager() {
  const [projects, setProjects] = useState<Project[]>(readStoredProjects);
  const hasHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [newAction, setNewAction] = useState<{ [key: number]: string }>({});

  useEffect(() => {
    if (hasHydrated) {
      localStorage.setItem("my-projects-v3", JSON.stringify(projects));
    }
  }, [projects, hasHydrated]);

  const addProject = () => {
    const newProj: Project = {
      id: Date.now(),
      title: "NAME YOUR PROJECT",
      isOpen: true,
      stickies: [],
      actions: [],
      metrics: [],
    };
    setProjects([newProj, ...projects]);
  };

  const addAction = (projectId: number) => {
    const text = newAction[projectId];
    if (!text) return;
    const date = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    setProjects(
      projects.map((p) =>
        p.id === projectId
          ? { ...p, actions: [{ id: Date.now(), date, text }, ...p.actions] }
          : p
      )
    );
    setNewAction({ ...newAction, [projectId]: "" });
  };

  const addMetric = (projectId: number) => {
    setProjects(
      projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              metrics: [
                ...p.metrics,
                { id: Date.now(), label: "Metric", value: "0" },
              ],
            }
          : p
      )
    );
  };

  if (!hasHydrated) return null;

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl uppercase text-foreground">
          Project Launchpad
        </h1>
        <button
          onClick={addProject}
          className="bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-lg text-xs flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      <div className="space-y-4">
        {projects.map((project) => (
          <div
            key={project.id}
            className="bg-card text-card-foreground rounded-lg border border-border overflow-hidden"
          >
            {/* Project Bar */}
            <div
              className={`flex items-center p-2 ${
                project.isOpen ? "bg-muted/50" : "bg-card"
              }`}
            >
              <input
                value={project.title}
                onChange={(e) =>
                  setProjects(
                    projects.map((p) =>
                      p.id === project.id
                        ? { ...p, title: e.target.value.toUpperCase() }
                        : p
                    )
                  )
                }
                className="flex-1 p-2.5 bg-transparent uppercase text-base outline-none text-foreground"
              />
              <div className="flex items-center gap-1 pr-2">
                <button
                  onClick={() =>
                    setProjects(projects.filter((p) => p.id !== project.id))
                  }
                  className="p-2 text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Delete Project"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    setProjects(
                      projects.map((p) =>
                        p.id === project.id ? { ...p, isOpen: !p.isOpen } : p
                      )
                    )
                  }
                  className="p-2 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  title={project.isOpen ? "Collapse Project" : "Expand Project"}
                >
                  {project.isOpen ? <ChevronUp /> : <ChevronDown />}
                </button>
              </div>
            </div>

            {project.isOpen && (
              <div className="p-6 space-y-8 border-t border-border">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Idea Bank */}
                  <section>
                    <div className="flex justify-between items-center mb-4 border-b border-border pb-2">
                      <h3 className="flex items-center gap-2 text-xs uppercase text-muted-foreground">
                        <Lightbulb className="w-3.5 h-3.5" /> Idea Bank
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {project.stickies.map((s) => (
                        <div
                          key={s.id}
                          className="bg-muted/50 p-3 aspect-square rounded-md border border-border relative group"
                        >
                          <button
                            onClick={() =>
                              setProjects(
                                projects.map((p) =>
                                  p.id === project.id
                                    ? {
                                        ...p,
                                        stickies: p.stickies.filter(
                                          (st) => st.id !== s.id
                                        ),
                                      }
                                    : p
                                )
                              )
                            }
                            className="absolute top-1 right-1 p-1 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground cursor-pointer"
                            title="Remove Note"
                          >
                            <X className="w-3 h-3" />
                          </button>

                          <textarea
                            className="bg-transparent border-none resize-none text-xs w-full h-full outline-none text-foreground placeholder:text-muted-foreground"
                            placeholder="New idea..."
                            value={s.text}
                            onChange={(e) =>
                              setProjects(
                                projects.map((p) =>
                                  p.id === project.id
                                    ? {
                                        ...p,
                                        stickies: p.stickies.map((st) =>
                                          st.id === s.id
                                            ? { ...st, text: e.target.value }
                                            : st
                                        ),
                                      }
                                    : p
                                )
                              )
                            }
                          />
                        </div>
                      ))}

                      <button
                        onClick={() =>
                          setProjects(
                            projects.map((p) =>
                              p.id === project.id
                                ? {
                                    ...p,
                                    stickies: [
                                      ...p.stickies,
                                      { id: Date.now(), text: "", color: "" },
                                    ],
                                  }
                                : p
                            )
                          )
                        }
                        className="border border-dashed border-border aspect-square rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/40 cursor-pointer"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  </section>

                  {/* Action Log */}
                  <section>
                    <h3 className="flex items-center gap-2 text-xs uppercase text-muted-foreground mb-4 border-b border-border pb-2">
                      <Activity className="w-3.5 h-3.5" /> Action Log
                    </h3>
                    <div className="flex gap-2 mb-4">
                      <input
                        className="flex-1 bg-background border border-input text-foreground placeholder:text-muted-foreground rounded-md p-2.5 text-xs outline-none focus:border-ring"
                        placeholder="Log new action..."
                        value={newAction[project.id] || ""}
                        onChange={(e) =>
                          setNewAction({
                            ...newAction,
                            [project.id]: e.target.value,
                          })
                        }
                        onKeyDown={(e) =>
                          e.key === "Enter" && addAction(project.id)
                        }
                      />
                      <button
                        onClick={() => addAction(project.id)}
                        className="bg-primary text-primary-foreground p-2.5 rounded-md hover:bg-primary/90 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-3 max-h-[250px] overflow-y-auto pr-2">
                      {project.actions.map((action) => (
                        <div key={action.id} className="flex gap-3 items-start">
                          <span className="text-[10px] text-muted-foreground uppercase mt-0.5">
                            {action.date}
                          </span>
                          <p className="text-xs text-foreground">
                            {action.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Metrics Tracker */}
                <section className="bg-muted/50 border border-border rounded-lg p-5">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="flex items-center gap-2 text-xs uppercase text-muted-foreground">
                      <BarChart2 className="w-3.5 h-3.5" /> Metrics Tracker
                    </h3>
                    <button
                      onClick={() => addMetric(project.id)}
                      className="text-xs border border-border bg-background px-3 py-1 rounded-md hover:bg-muted cursor-pointer"
                    >
                      + Add Metric
                    </button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {project.metrics.map((metric) => (
                      <div key={metric.id} className="space-y-1">
                        <input
                          className="bg-transparent text-xs uppercase text-muted-foreground outline-none w-full border-b border-transparent focus:border-border"
                          value={metric.label}
                          onChange={(e) =>
                            setProjects(
                              projects.map((p) =>
                                p.id === project.id
                                  ? {
                                      ...p,
                                      metrics: p.metrics.map((m) =>
                                        m.id === metric.id
                                          ? { ...m, label: e.target.value }
                                          : m
                                      ),
                                    }
                                  : p
                              )
                            )
                          }
                        />
                        <input
                          className="bg-transparent text-2xl outline-none w-full text-foreground"
                          value={metric.value}
                          onChange={(e) =>
                            setProjects(
                              projects.map((p) =>
                                p.id === project.id
                                  ? {
                                      ...p,
                                      metrics: p.metrics.map((m) =>
                                        m.id === metric.id
                                          ? { ...m, value: e.target.value }
                                          : m
                                      ),
                                    }
                                  : p
                              )
                            )
                          }
                        />
                      </div>
                    ))}
                    {project.metrics.length === 0 && (
                      <p className="col-span-full text-muted-foreground text-xs text-center py-3">
                        No metrics tracked yet.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
