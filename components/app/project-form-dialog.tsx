"use client";

import { useState } from "react";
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
import { ProjectIcon } from "@/components/app/project-icon";
import { getProjectSwatchClass } from "@/lib/project-ui";
import {
  PROJECT_COLORS,
  PROJECT_ICONS,
  type ProjectColor,
  type ProjectIcon as ProjectIconName,
} from "@/lib/validations/project";
import { cn } from "@/lib/utils";

type ProjectFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  submitLabel: string;
  initialName?: string;
  initialIcon?: string | null;
  initialColor?: string | null;
  onSubmit: (values: {
    name: string;
    icon: ProjectIconName;
    color: ProjectColor;
  }) => Promise<void>;
};

export function ProjectFormDialog({
  open,
  onOpenChange,
  title,
  submitLabel,
  initialName = "",
  initialIcon = "folder",
  initialColor = "teal",
  onSubmit,
}: ProjectFormDialogProps) {
  const [name, setName] = useState(initialName);
  const [icon, setIcon] = useState<ProjectIconName>(
    (initialIcon as ProjectIconName) ?? "folder",
  );
  const [color, setColor] = useState<ProjectColor>(
    (initialColor as ProjectColor) ?? "teal",
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function resetFromProps() {
    setName(initialName);
    setIcon((initialIcon as ProjectIconName) ?? "folder");
    setColor((initialColor as ProjectColor) ?? "teal");
    setError(null);
  }

  async function handleSubmit() {
    if (!name.trim()) return;
    try {
      setIsSubmitting(true);
      setError(null);
      await onSubmit({ name: name.trim(), icon, color });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) resetFromProps();
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display">{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="project-name">Name</Label>
            <Input
              id="project-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Project name"
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label>Icon</Label>
            <div className="flex flex-wrap gap-2">
              {PROJECT_ICONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-label={item}
                  onClick={() => setIcon(item)}
                  className={cn(
                    "rounded-lg border p-1.5 transition-colors",
                    icon === item
                      ? "border-accent bg-accent-subtle"
                      : "border-border hover:bg-muted",
                  )}
                >
                  <ProjectIcon icon={item} color={color} />
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {PROJECT_COLORS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-label={item}
                  onClick={() => setColor(item)}
                  className={cn(
                    "size-7 rounded-full border-2 transition-transform",
                    item === color
                      ? "scale-110 border-ink"
                      : "border-transparent",
                  )}
                >
                  <span
                    className={cn(
                      "block size-full rounded-full",
                      getProjectSwatchClass(item),
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
          {error && <p className="text-destructive text-small">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!name.trim() || isSubmitting} onClick={handleSubmit}>
            {submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
