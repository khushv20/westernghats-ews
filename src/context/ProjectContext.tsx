import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Project } from "@/types";
import { westernGhatsProjects } from "@/data/westernGhatsProjects";

interface ProjectContextValue {
  projects: Project[];
  addProjects: (incoming: Project[]) => void;
  updateProject: (id: string, patch: Partial<Project>) => void;
  removeProject: (id: string) => void;
  getTotalProjects: () => number;
  getProjectsByStatus: (status: string) => Project[];
}

const ProjectContext = createContext<ProjectContextValue | undefined>(undefined);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>(westernGhatsProjects);

  const value = useMemo<ProjectContextValue>(
    () => ({
      projects,
      addProjects: (incoming) =>
        setProjects((prev) => {
          const ids = new Set(prev.map((p) => p.id));
          return [...prev, ...incoming.filter((p) => !ids.has(p.id))];
        }),
      updateProject: (id, patch) => setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p))),
      removeProject: (id) => setProjects((prev) => prev.filter((p) => p.id !== id)),
      getTotalProjects: () => projects.length,
      getProjectsByStatus: (status) => projects.filter((p) => p.status === status),
    }),
    [projects],
  );

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProjects() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProjects must be used within a ProjectProvider");
  return ctx;
}
