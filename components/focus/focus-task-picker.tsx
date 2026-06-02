"use client";

import { useState } from "react";
import {
  CalendarDaysIcon,
  CalendarIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  InboxIcon,
} from "lucide-react";
import { ProjectIcon } from "@/components/app/project-icon";
import { FocusPickRow } from "@/components/focus/focus-pick-row";
import {
  collectOrphanProjectTasks,
  groupTasksBySection,
  projectNodeHasTasks,
} from "@/lib/focus/candidates";
import type { FocusSectionGroup, FocusWorkspaceLayout } from "@/lib/focus/candidates";
import {
  getTaskLocationLabel,
  getTaskProject,
} from "@/lib/focus/task-location";
import type { Project, Section } from "@/lib/db";
import type { ProjectTreeNode } from "@/lib/project-tree";
import type { TaskWithLabels } from "@/lib/task-types";
import type { ScheduledTaskGroup } from "@/lib/validations/scheduling";
import { cn } from "@/lib/utils";

function ViewSection({
  icon: Icon,
  title,
  subtitle,
  count,
  defaultOpen = true,
  children,
}: {
  icon: typeof InboxIcon;
  title: string;
  subtitle?: string;
  count: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="rounded-xl border border-border bg-surface">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-start gap-2 border-b border-border px-4 py-3 text-left transition-colors hover:bg-surface/80"
      >
        {open ? (
          <ChevronDownIcon className="mt-0.5 size-4 shrink-0 text-ink-muted" />
        ) : (
          <ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-ink-muted" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Icon className="size-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
            <h2 className="font-display text-h3 text-ink">{title}</h2>
            <span className="text-caption tabular-nums text-ink-muted">
              ({count})
            </span>
          </div>
          {subtitle ? (
            <p className="mt-0.5 text-caption text-ink-muted">{subtitle}</p>
          ) : null}
        </div>
      </button>
      {open ? <div className="space-y-1 px-2 py-3">{children}</div> : null}
    </section>
  );
}

function DayGroupSection({
  group,
  projectMap,
  sectionsByProjectId,
  selectedIds,
  onToggle,
}: {
  group: ScheduledTaskGroup;
  projectMap: Map<string, Project>;
  sectionsByProjectId: Map<string, Section[]>;
  selectedIds: Set<string>;
  onToggle: (task: TaskWithLabels) => void;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-border/70 bg-paper/40">
      <header className="border-b border-border/60 px-3 py-2">
        <h3 className="font-display text-small text-ink">{group.label}</h3>
        <p className="text-caption text-ink-muted">
          {group.tasks.length}{" "}
          {group.tasks.length === 1 ? "task" : "tasks"}
        </p>
      </header>
      <div className="space-y-0.5 p-1">
        {group.tasks.map((task) => (
          <FocusPickRow
            key={task.id}
            task={task}
            selected={selectedIds.has(task.id)}
            onToggle={() => onToggle(task)}
            locationLabel={getTaskLocationLabel(
              task,
              projectMap,
              sectionsByProjectId,
            )}
            project={getTaskProject(task, projectMap)}
          />
        ))}
      </div>
    </div>
  );
}

function SectionTasks({
  group,
  projectMap,
  sectionsByProjectId,
  selectedIds,
  onToggle,
  indent,
}: {
  group: FocusSectionGroup;
  projectMap: Map<string, Project>;
  sectionsByProjectId: Map<string, Section[]>;
  selectedIds: Set<string>;
  onToggle: (task: TaskWithLabels) => void;
  indent: number;
}) {
  return (
    <div style={{ paddingLeft: indent }}>
      {group.name ? (
        <h4 className="px-2 pt-2 pb-1 font-display text-small text-ink-muted">
          {group.name}
        </h4>
      ) : null}
      <div className="space-y-0.5">
        {group.tasks.map((task) => (
          <FocusPickRow
            key={task.id}
            task={task}
            selected={selectedIds.has(task.id)}
            onToggle={() => onToggle(task)}
            locationLabel={getTaskLocationLabel(
              task,
              projectMap,
              sectionsByProjectId,
            )}
            project={getTaskProject(task, projectMap)}
          />
        ))}
      </div>
    </div>
  );
}

function ProjectFocusNode({
  node,
  depth,
  byProjectId,
  sectionsByProjectId,
  projectMap,
  selectedIds,
  onToggle,
  searchActive,
}: {
  node: ProjectTreeNode;
  depth: number;
  byProjectId: Map<string, TaskWithLabels[]>;
  sectionsByProjectId: Map<string, Section[]>;
  projectMap: Map<string, Project>;
  selectedIds: Set<string>;
  onToggle: (task: TaskWithLabels) => void;
  searchActive: boolean;
}) {
  const tasks = byProjectId.get(node.id) ?? [];
  const sections = sectionsByProjectId.get(node.id) ?? [];
  const taskGroups = groupTasksBySection(tasks, sections);
  const hasChildren = node.children.length > 0;
  const hasTasks = tasks.length > 0;
  const hasVisibleChildren = node.children.some((child) =>
    searchActive ? projectNodeHasTasks(child, byProjectId) : true,
  );

  if (searchActive && !hasTasks && !hasVisibleChildren) {
    return null;
  }

  const canExpand = hasChildren || taskGroups.length > 0;
  const [open, setOpen] = useState(depth === 0 || searchActive);
  const indent = depth === 0 ? 0 : depth === 1 ? 20 : 32;

  return (
    <div>
      <button
        type="button"
        onClick={() => canExpand && setOpen((current) => !current)}
        className={cn(
          "flex w-full items-center gap-2 rounded-md py-1.5 pr-2 text-left transition-colors",
          canExpand ? "hover:bg-surface/80" : "cursor-default",
        )}
        style={{ paddingLeft: indent }}
      >
        {canExpand ? (
          open ? (
            <ChevronDownIcon className="size-3.5 shrink-0 text-ink-muted" />
          ) : (
            <ChevronRightIcon className="size-3.5 shrink-0 text-ink-muted" />
          )
        ) : (
          <span className="size-3.5 shrink-0" />
        )}
        <ProjectIcon
          icon={node.icon}
          color={node.color}
          className={depth > 0 ? "size-4" : "size-5"}
        />
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-ink",
            depth === 0 ? "text-body font-medium" : "text-small",
          )}
        >
          {node.name}
        </span>
        {hasTasks ? (
          <span className="shrink-0 text-caption tabular-nums text-ink-muted">
            {tasks.length}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="pb-1">
          {taskGroups.map((group) => (
            <SectionTasks
              key={group.sectionId ?? "unsectioned"}
              group={group}
              projectMap={projectMap}
              sectionsByProjectId={sectionsByProjectId}
              selectedIds={selectedIds}
              onToggle={onToggle}
              indent={indent + 20}
            />
          ))}

          {node.children.map((child) => (
            <ProjectFocusNode
              key={child.id}
              node={child}
              depth={depth + 1}
              byProjectId={byProjectId}
              sectionsByProjectId={sectionsByProjectId}
              projectMap={projectMap}
              selectedIds={selectedIds}
              onToggle={onToggle}
              searchActive={searchActive}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

type FocusTaskPickerProps = {
  layout: FocusWorkspaceLayout;
  projectTree: ProjectTreeNode[];
  projectMap: Map<string, Project>;
  sectionsByProjectId: Map<string, Section[]>;
  knownProjectIds: Set<string>;
  selectedIds: Set<string>;
  onToggle: (task: TaskWithLabels) => void;
  search?: string;
};

export function FocusTaskPicker({
  layout,
  projectTree,
  projectMap,
  sectionsByProjectId,
  knownProjectIds,
  selectedIds,
  onToggle,
  search = "",
}: FocusTaskPickerProps) {
  const searchActive = search.trim().length > 0;
  const { inbox, overdue, today, upcoming, byProjectId } = layout;

  const upcomingWithTasks = upcoming.filter((day) => day.tasks.length > 0);
  const upcomingCount = upcomingWithTasks.reduce(
    (sum, day) => sum + day.tasks.length,
    0,
  );
  const todayCount = overdue.length + today.length;
  const orphanTasks = collectOrphanProjectTasks(byProjectId, knownProjectIds);

  const visibleProjects = searchActive
    ? projectTree.filter((node) => projectNodeHasTasks(node, byProjectId))
    : projectTree;

  return (
    <div className="space-y-4">
      {inbox.length > 0 ? (
        <ViewSection
          icon={InboxIcon}
          title="Inbox"
          subtitle="Tasks without a project"
          count={inbox.length}
        >
          {inbox.map((task) => (
            <FocusPickRow
              key={task.id}
              task={task}
              selected={selectedIds.has(task.id)}
              onToggle={() => onToggle(task)}
              locationLabel="Inbox"
            />
          ))}
        </ViewSection>
      ) : null}

      {todayCount > 0 ? (
        <ViewSection
          icon={CalendarIcon}
          title="Today"
          subtitle="Overdue and due today"
          count={todayCount}
        >
          {overdue.length > 0 ? (
            <DayGroupSection
              group={{ dateKey: "overdue", label: "Overdue", tasks: overdue }}
              projectMap={projectMap}
              sectionsByProjectId={sectionsByProjectId}
              selectedIds={selectedIds}
              onToggle={onToggle}
            />
          ) : null}
          {today.length > 0 ? (
            <DayGroupSection
              group={{ dateKey: "today", label: "Today", tasks: today }}
              projectMap={projectMap}
              sectionsByProjectId={sectionsByProjectId}
              selectedIds={selectedIds}
              onToggle={onToggle}
            />
          ) : null}
        </ViewSection>
      ) : null}

      {upcomingCount > 0 ? (
        <ViewSection
          icon={CalendarDaysIcon}
          title="Upcoming"
          subtitle="Next seven days"
          count={upcomingCount}
          defaultOpen={false}
        >
          {upcomingWithTasks.map((day) => (
            <DayGroupSection
              key={day.dateKey}
              group={day}
              projectMap={projectMap}
              sectionsByProjectId={sectionsByProjectId}
              selectedIds={selectedIds}
              onToggle={onToggle}
            />
          ))}
        </ViewSection>
      ) : null}

      {visibleProjects.length > 0 || orphanTasks.length > 0 ? (
        <section className="rounded-xl border border-border bg-surface">
          <header className="border-b border-border px-4 py-3">
            <h2 className="font-display text-h3 text-ink">Projects</h2>
            <p className="text-caption text-ink-muted">
              Hierarchy and sections from your workspace
            </p>
          </header>
          <div className="space-y-0.5 px-2 py-3">
            {visibleProjects.map((node) => (
              <ProjectFocusNode
                key={node.id}
                node={node}
                depth={0}
                byProjectId={byProjectId}
                sectionsByProjectId={sectionsByProjectId}
                projectMap={projectMap}
                selectedIds={selectedIds}
                onToggle={onToggle}
                searchActive={searchActive}
              />
            ))}

            {orphanTasks.length > 0 ? (
              <div className="mt-2 border-t border-border/60 pt-2">
                <h3 className="px-2 pb-1 text-caption font-medium tracking-wide text-ink-muted uppercase">
                  Other
                </h3>
                {orphanTasks.map((task) => (
                  <FocusPickRow
                    key={task.id}
                    task={task}
                    selected={selectedIds.has(task.id)}
                    onToggle={() => onToggle(task)}
                    locationLabel={getTaskLocationLabel(
                      task,
                      projectMap,
                      sectionsByProjectId,
                    )}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
