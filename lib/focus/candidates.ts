import type { Section } from "@/lib/db";
import type { TaskWithLabels } from "@/lib/task-types";
import type { ProjectTreeNode } from "@/lib/project-tree";
import type { ScheduledTaskGroup } from "@/lib/validations/scheduling";

export type FocusWorkspaceLayout = {
  inbox: TaskWithLabels[];
  overdue: TaskWithLabels[];
  today: TaskWithLabels[];
  upcoming: ScheduledTaskGroup[];
  byProjectId: Map<string, TaskWithLabels[]>;
};

export type FocusSectionGroup = {
  sectionId: string | null;
  name: string | null;
  tasks: TaskWithLabels[];
};

export function buildProjectTaskMap(
  tasks: TaskWithLabels[],
): Map<string, TaskWithLabels[]> {
  const byProjectId = new Map<string, TaskWithLabels[]>();

  for (const task of tasks) {
    if (task.isCompleted || !task.projectId) continue;
    const list = byProjectId.get(task.projectId) ?? [];
    list.push(task);
    byProjectId.set(task.projectId, list);
  }

  for (const [projectId, projectTasks] of byProjectId) {
    byProjectId.set(
      projectId,
      [...projectTasks].sort((a, b) => a.position - b.position),
    );
  }

  return byProjectId;
}

export function groupTasksBySection(
  tasks: TaskWithLabels[],
  sections: Section[],
): FocusSectionGroup[] {
  if (tasks.length === 0) return [];

  const bySection = new Map<string | null, TaskWithLabels[]>();
  for (const task of tasks) {
    const key = task.sectionId ?? null;
    const list = bySection.get(key) ?? [];
    list.push(task);
    bySection.set(key, list);
  }

  const sortedSections = [...sections].sort((a, b) => a.position - b.position);
  const groups: FocusSectionGroup[] = [];

  for (const section of sortedSections) {
    const sectionTasks = bySection.get(section.id);
    if (!sectionTasks?.length) continue;
    groups.push({
      sectionId: section.id,
      name: section.name,
      tasks: sectionTasks,
    });
  }

  const unsectioned = bySection.get(null);
  if (unsectioned?.length) {
    groups.push({
      sectionId: null,
      name: sortedSections.length > 0 ? "Unsectioned" : null,
      tasks: unsectioned,
    });
  }

  return groups;
}

export function flattenFocusLayout(
  layout: FocusWorkspaceLayout,
): TaskWithLabels[] {
  const seen = new Set<string>();
  const result: TaskWithLabels[] = [];

  const add = (task: TaskWithLabels) => {
    if (seen.has(task.id)) return;
    seen.add(task.id);
    result.push(task);
  };

  for (const task of layout.inbox) add(task);
  for (const task of layout.overdue) add(task);
  for (const task of layout.today) add(task);
  for (const day of layout.upcoming) {
    for (const task of day.tasks) add(task);
  }
  for (const tasks of layout.byProjectId.values()) {
    for (const task of tasks) add(task);
  }

  return result;
}

export function filterTasksBySearch(
  tasks: TaskWithLabels[],
  search: string,
): TaskWithLabels[] {
  const term = search.trim().toLowerCase();
  if (!term) return tasks;
  return tasks.filter((task) => task.title.toLowerCase().includes(term));
}

export function filterFocusLayout(
  layout: FocusWorkspaceLayout,
  search: string,
): FocusWorkspaceLayout {
  const term = search.trim().toLowerCase();
  if (!term) return layout;

  return {
    inbox: filterTasksBySearch(layout.inbox, search),
    overdue: filterTasksBySearch(layout.overdue, search),
    today: filterTasksBySearch(layout.today, search),
    upcoming: layout.upcoming
      .map((day) => ({
        ...day,
        tasks: filterTasksBySearch(day.tasks, search),
      }))
      .filter((day) => day.tasks.length > 0),
    byProjectId: filterProjectMap(layout.byProjectId, search),
  };
}

function filterProjectMap(
  map: Map<string, TaskWithLabels[]>,
  search: string,
): Map<string, TaskWithLabels[]> {
  const next = new Map<string, TaskWithLabels[]>();
  for (const [projectId, tasks] of map) {
    const filtered = filterTasksBySearch(tasks, search);
    if (filtered.length > 0) next.set(projectId, filtered);
  }
  return next;
}

export function projectNodeHasTasks(
  node: ProjectTreeNode,
  byProjectId: Map<string, TaskWithLabels[]>,
): boolean {
  if ((byProjectId.get(node.id)?.length ?? 0) > 0) return true;
  return node.children.some((child) => projectNodeHasTasks(child, byProjectId));
}

export function countProjectNodeTasks(
  node: ProjectTreeNode,
  byProjectId: Map<string, TaskWithLabels[]>,
): number {
  const direct = byProjectId.get(node.id)?.length ?? 0;
  const nested = node.children.reduce(
    (sum, child) => sum + countProjectNodeTasks(child, byProjectId),
    0,
  );
  return direct + nested;
}

/** @deprecated Use FocusWorkspaceLayout */
export type FocusTaskBuckets = {
  todayOverdue: TaskWithLabels[];
  inbox: TaskWithLabels[];
  byProjectId: Map<string, TaskWithLabels[]>;
};

/** @deprecated Use buildProjectTaskMap + scheduled APIs */
export function bucketFocusTasks(): FocusTaskBuckets {
  return { todayOverdue: [], inbox: [], byProjectId: new Map() };
}

/** @deprecated Use flattenFocusLayout */
export function flattenFocusBuckets(buckets: FocusTaskBuckets): TaskWithLabels[] {
  return flattenFocusLayout({
    inbox: buckets.inbox,
    overdue: buckets.todayOverdue,
    today: [],
    upcoming: [],
    byProjectId: buckets.byProjectId,
  });
}

/** @deprecated Use filterFocusLayout */
export function filterBucketsBySearch(
  buckets: FocusTaskBuckets,
  search: string,
): FocusTaskBuckets {
  const filtered = filterFocusLayout(
    {
      inbox: buckets.inbox,
      overdue: buckets.todayOverdue,
      today: [],
      upcoming: [],
      byProjectId: buckets.byProjectId,
    },
    search,
  );
  return {
    inbox: filtered.inbox,
    todayOverdue: [...filtered.overdue, ...filtered.today],
    byProjectId: filtered.byProjectId,
  };
}

export function collectOrphanProjectTasks(
  byProjectId: Map<string, TaskWithLabels[]>,
  knownProjectIds: Set<string>,
): TaskWithLabels[] {
  const orphans: TaskWithLabels[] = [];
  for (const [projectId, tasks] of byProjectId) {
    if (!knownProjectIds.has(projectId)) {
      orphans.push(...tasks);
    }
  }
  return orphans;
}
