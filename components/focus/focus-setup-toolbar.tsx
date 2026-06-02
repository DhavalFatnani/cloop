"use client";

import { useMemo } from "react";
import { SearchIcon, SlidersHorizontalIcon, XIcon } from "lucide-react";
import { PriorityChip } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SelectValueLabel } from "@/components/ui/select-value-label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Label as LabelType, Project } from "@/lib/db";
import type {
  FocusDueScope,
  FocusEnergy,
  FocusSortBy,
  FocusTaskFilters,
} from "@/lib/focus/task-filters";
import { FOCUS_OVERLAY_POPUP_CLASS } from "@/lib/focus/overlay-z-index";
import {
  buildNameLabels,
  FOCUS_DUE_SCOPE_LABELS,
  SORT_BY_LABELS,
  SORT_ORDER_LABELS,
} from "@/lib/ui/select-labels";
import { cn } from "@/lib/utils";

const ENERGIES: FocusEnergy[] = ["low", "medium", "high"];
const PRIORITIES = [1, 2, 3, 4] as const;

const overlaySelectContentProps = {
  positionerClassName: FOCUS_OVERLAY_POPUP_CLASS,
  className: FOCUS_OVERLAY_POPUP_CLASS,
} as const;

type FocusSetupToolbarProps = {
  filters: FocusTaskFilters;
  onFiltersChange: (patch: Partial<FocusTaskFilters>) => void;
  sortBy: FocusSortBy;
  onSortByChange: (value: FocusSortBy) => void;
  sortOrder: "asc" | "desc";
  onSortOrderChange: (value: "asc" | "desc") => void;
  viewMode: "list" | "workspace";
  onViewModeChange: (mode: "list" | "workspace") => void;
  labels: LabelType[];
  projects: Project[];
  shownCount: number;
  disabled?: boolean;
};

export function FocusSetupToolbar({
  filters,
  onFiltersChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderChange,
  viewMode,
  onViewModeChange,
  labels,
  projects,
  shownCount,
  disabled,
}: FocusSetupToolbarProps) {
  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.priorities.length > 0 ||
    filters.labelIds.length > 0 ||
    filters.energies.length > 0 ||
    filters.dueScope !== "all" ||
    filters.projectId !== null;

  function toggleLabel(labelId: string) {
    const next = filters.labelIds.includes(labelId)
      ? filters.labelIds.filter((id) => id !== labelId)
      : [...filters.labelIds, labelId];
    onFiltersChange({ labelIds: next });
  }

  function toggleEnergy(energy: FocusEnergy) {
    const next = filters.energies.includes(energy)
      ? filters.energies.filter((item) => item !== energy)
      : [...filters.energies, energy];
    onFiltersChange({ energies: next });
  }

  function togglePriority(priority: number) {
    const next = filters.priorities.includes(priority)
      ? filters.priorities.filter((item) => item !== priority)
      : [...filters.priorities, priority].sort();
    onFiltersChange({ priorities: next });
  }

  function clearFilters() {
    onFiltersChange({
      search: "",
      priorities: [],
      labelIds: [],
      energies: [],
      dueScope: "all",
      projectId: null,
    });
  }

  const projectLabels = useMemo(
    () =>
      buildNameLabels(projects, {
        allValue: "all",
        allLabel: "All projects",
      }),
    [projects],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-h2 text-ink">Plan your focus session</h1>
          <p className="text-caption text-ink-muted">
            {shownCount} {shownCount === 1 ? "task" : "tasks"} match your filters
          </p>
        </div>
        <Tabs
          value={viewMode}
          onValueChange={(value) =>
            value && onViewModeChange(value as "list" | "workspace")
          }
        >
          <TabsList className="h-9">
            <TabsTrigger value="list">List</TabsTrigger>
            <TabsTrigger value="workspace">Workspace</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
        <Input
          value={filters.search}
          onChange={(event) => onFiltersChange({ search: event.target.value })}
          placeholder="Search by title…"
          className="h-10 bg-surface/80 pl-9"
          disabled={disabled}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2">
        <div className="flex items-center gap-2">
          <Label className="text-caption text-ink-muted">Priority</Label>
          <div className="flex flex-wrap gap-1">
            {PRIORITIES.map((priority) => {
              const selected = filters.priorities.includes(priority);
              return (
                <button
                  key={priority}
                  type="button"
                  onClick={() => togglePriority(priority)}
                  className={cn(
                    "rounded-full transition-opacity",
                    !selected && "opacity-40 hover:opacity-70",
                  )}
                >
                  <PriorityChip priority={priority} size="sm" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Label className="text-caption text-ink-muted">Sort</Label>
          <Select
            value={sortBy}
            onValueChange={(value) => {
              if (value) onSortByChange(value as FocusSortBy);
            }}
          >
            <SelectTrigger className="h-8 w-[9rem] bg-paper">
              <SelectValue>
                <SelectValueLabel value={sortBy} labels={SORT_BY_LABELS} />
              </SelectValue>
            </SelectTrigger>
            <SelectContent {...overlaySelectContentProps}>
              <SelectItem value="priority">Priority</SelectItem>
              <SelectItem value="dueDate">Due date</SelectItem>
              <SelectItem value="estimatedMinutes">Duration</SelectItem>
              <SelectItem value="position">Manual</SelectItem>
              <SelectItem value="createdAt">Created</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={sortOrder}
            onValueChange={(value) => {
              if (value) onSortOrderChange(value as "asc" | "desc");
            }}
          >
            <SelectTrigger className="h-8 w-[6.5rem] bg-paper">
              <SelectValue>
                <SelectValueLabel
                  value={sortOrder}
                  labels={SORT_ORDER_LABELS}
                />
              </SelectValue>
            </SelectTrigger>
            <SelectContent {...overlaySelectContentProps}>
              <SelectItem value="asc">Ascending</SelectItem>
              <SelectItem value="desc">Descending</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontalIcon className="size-3.5 text-ink-muted" />
          <Label className="text-caption text-ink-muted">Due</Label>
          <Select
            value={filters.dueScope}
            onValueChange={(value) => {
              if (value) onFiltersChange({ dueScope: value as FocusDueScope });
            }}
          >
            <SelectTrigger className="h-8 w-[9rem] bg-paper">
              <SelectValue>
                <SelectValueLabel
                  value={filters.dueScope}
                  labels={FOCUS_DUE_SCOPE_LABELS}
                />
              </SelectValue>
            </SelectTrigger>
            <SelectContent {...overlaySelectContentProps}>
              <SelectItem value="all">Any date</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="none">No date</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Label className="text-caption text-ink-muted">Project</Label>
          <Select
            value={filters.projectId ?? "all"}
            onValueChange={(value) => {
              onFiltersChange({
                projectId: value === "all" ? null : value,
              });
            }}
          >
            <SelectTrigger className="h-8 w-[10rem] bg-paper">
              <SelectValue>
                <SelectValueLabel
                  value={filters.projectId ?? "all"}
                  labels={projectLabels}
                  placeholder="All projects"
                />
              </SelectValue>
            </SelectTrigger>
            <SelectContent {...overlaySelectContentProps}>
              <SelectItem value="all">All projects</SelectItem>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Label className="text-caption text-ink-muted">Energy</Label>
          <div className="flex gap-1">
            {ENERGIES.map((energy) => {
              const selected = filters.energies.includes(energy);
              return (
                <button
                  key={energy}
                  type="button"
                  onClick={() => toggleEnergy(energy)}
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-caption capitalize transition-colors",
                    selected
                      ? "border-accent bg-accent-subtle text-accent"
                      : "border-border text-ink-muted hover:border-border/80",
                  )}
                >
                  {energy}
                </button>
              );
            })}
          </div>
        </div>

        {hasActiveFilters ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="ml-auto text-caption"
            onClick={clearFilters}
          >
            <XIcon className="size-3.5" />
            Clear filters
          </Button>
        ) : null}
      </div>

      {labels.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Label className="text-caption text-ink-muted">Labels</Label>
          {labels.map((label) => {
            const selected = filters.labelIds.includes(label.id);
            return (
              <button
                key={label.id}
                type="button"
                onClick={() => toggleLabel(label.id)}
                className={cn(
                  "rounded-full border px-2 py-0.5 text-caption transition-colors",
                  selected
                    ? "border-accent bg-accent-subtle text-accent"
                    : "border-border text-ink-muted hover:border-border/80",
                )}
              >
                {label.name}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
