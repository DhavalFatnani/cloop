"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useLabels } from "@/hooks/use-labels";
import { useProjects } from "@/hooks/use-projects";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { useWorkspaces } from "@/hooks/use-workspaces";
import {
  buildNameLabels,
  ENERGY_FILTER_LABELS,
  FILTER_LABEL_LABELS,
  FILTER_PROJECT_LABELS,
  PRIORITY_FILTER_LABELS,
  SORT_BY_LABELS,
} from "@/lib/ui/select-labels";
import type { SavedFilterQuery } from "@/lib/validations/task-filter";

export function SavedFilterDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { activeWorkspaceId } = useWorkspaces();
  const { projects } = useProjects();
  const { labels } = useLabels(activeWorkspaceId);
  const { createFilter } = useSavedFilters(activeWorkspaceId);

  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState<string>("any");
  const [labelId, setLabelId] = useState<string>("any");
  const [priority, setPriority] = useState<string>("any");
  const [energy, setEnergy] = useState<string>("any");
  const [sortBy, setSortBy] = useState<SavedFilterQuery["sortBy"]>("dueDate");
  const [isSaving, setIsSaving] = useState(false);

  const projectLabels = useMemo(
    () => buildNameLabels(projects, { allValue: "any", allLabel: "Any project" }),
    [projects],
  );
  const labelLabels = useMemo(
    () => buildNameLabels(labels, { allValue: "any", allLabel: "Any label" }),
    [labels],
  );

  async function handleCreate() {
    if (!activeWorkspaceId || !name.trim()) return;

    const query: SavedFilterQuery = {
      sortBy,
      sortOrder: "asc",
    };

    if (projectId !== "any") {
      query.projectIds = [projectId];
    }
    if (labelId !== "any") {
      query.labelIds = [labelId];
    }
    if (priority !== "any") {
      query.priorities = [Number.parseInt(priority, 10)];
    }
    if (energy !== "any") {
      query.energy = energy as SavedFilterQuery["energy"];
    }

    setIsSaving(true);
    try {
      await createFilter({
        workspaceId: activeWorkspaceId,
        name: name.trim(),
        query,
      });
      toast.success(`Created smart view "${name.trim()}"`);
      onOpenChange(false);
      setName("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create view");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">New smart view</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="filter-name">Name</Label>
            <Input
              id="filter-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="High priority this week"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Project</Label>
              <Select value={projectId} onValueChange={(v) => v && setProjectId(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue>
                    <SelectValueLabel
                      value={projectId}
                      labels={{ ...FILTER_PROJECT_LABELS, ...projectLabels }}
                    />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any project</SelectItem>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Label</Label>
              <Select value={labelId} onValueChange={(v) => v && setLabelId(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue>
                    <SelectValueLabel
                      value={labelId}
                      labels={{ ...FILTER_LABEL_LABELS, ...labelLabels }}
                    />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any label</SelectItem>
                  {labels.map((label) => (
                    <SelectItem key={label.id} value={label.id}>
                      {label.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(v) => v && setPriority(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue>
                    <SelectValueLabel
                      value={priority}
                      labels={PRIORITY_FILTER_LABELS}
                    />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  {[1, 2, 3, 4].map((value) => (
                    <SelectItem key={value} value={String(value)}>
                      P{value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Energy</Label>
              <Select value={energy} onValueChange={(v) => v && setEnergy(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue>
                    <SelectValueLabel
                      value={energy}
                      labels={ENERGY_FILTER_LABELS}
                    />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Sort by</Label>
            <Select
              value={sortBy}
              onValueChange={(value) => {
                if (value) {
                  setSortBy(value as SavedFilterQuery["sortBy"]);
                }
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  <SelectValueLabel value={sortBy} labels={SORT_BY_LABELS} />
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dueDate">Due date</SelectItem>
                <SelectItem value="priority">Priority</SelectItem>
                <SelectItem value="createdAt">Created</SelectItem>
                <SelectItem value="position">Manual</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!name.trim() || isSaving} onClick={() => void handleCreate()}>
            Create view
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
