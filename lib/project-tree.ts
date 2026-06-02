import type { Project } from "@/lib/db";

export type ProjectTreeNode = Project & { children: ProjectTreeNode[] };

export function buildProjectTree(flatProjects: Project[]): ProjectTreeNode[] {
  const byParent = new Map<string | null, Project[]>();

  for (const project of flatProjects) {
    const key = project.parentProjectId ?? null;
    const group = byParent.get(key) ?? [];
    group.push(project);
    byParent.set(key, group);
  }

  function build(parentId: string | null): ProjectTreeNode[] {
    const nodes = byParent.get(parentId) ?? [];
    return nodes
      .sort((a, b) => a.position - b.position)
      .map((project) => ({
        ...project,
        children: build(project.id),
      }));
  }

  return build(null);
}
