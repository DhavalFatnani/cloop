import type { Project, Section } from "@/lib/db";
import type { TaskWithLabels } from "@/lib/task-types";

export function getTaskLocationLabel(
  task: TaskWithLabels,
  projectMap: Map<string, Project>,
  sectionsByProjectId: Map<string, Section[]>,
): string {
  if (!task.projectId) return "Inbox";

  const project = projectMap.get(task.projectId);
  if (!project) return "Project";

  if (!task.sectionId) return project.name;

  const section = sectionsByProjectId
    .get(task.projectId)
    ?.find((item) => item.id === task.sectionId);

  return section ? `${project.name} · ${section.name}` : project.name;
}

export function getTaskProject(
  task: TaskWithLabels,
  projectMap: Map<string, Project>,
): Pick<Project, "name" | "icon" | "color"> | null {
  if (!task.projectId) return null;
  const project = projectMap.get(task.projectId);
  if (!project) return null;
  return { name: project.name, icon: project.icon, color: project.color };
}
