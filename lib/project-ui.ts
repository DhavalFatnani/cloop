import type { LucideIcon } from "lucide-react";
import {
  BookIcon,
  BriefcaseIcon,
  CodeIcon,
  FolderIcon,
  HeartIcon,
  HomeIcon,
  RocketIcon,
  StarIcon,
  TargetIcon,
  ZapIcon,
} from "lucide-react";
import type { ProjectColor, ProjectIcon } from "@/lib/validations/project";

export const PROJECT_ICON_MAP: Record<ProjectIcon, LucideIcon> = {
  folder: FolderIcon,
  briefcase: BriefcaseIcon,
  home: HomeIcon,
  star: StarIcon,
  heart: HeartIcon,
  book: BookIcon,
  code: CodeIcon,
  rocket: RocketIcon,
  target: TargetIcon,
  zap: ZapIcon,
};

export const PROJECT_ICON_CLASS: Record<ProjectColor, string> = {
  teal: "bg-accent-subtle text-accent",
  blue: "bg-info-soft text-info",
  amber: "bg-warning-soft text-warning",
  rose: "bg-danger-soft text-danger",
  violet: "bg-priority-3/12 text-priority-3",
  slate: "bg-muted text-priority-4",
  orange: "bg-priority-2/12 text-priority-2",
  lime: "bg-energy-high/12 text-energy-high",
};

/** Solid swatches for the color picker in project forms. */
export const PROJECT_SWATCH_CLASS: Record<ProjectColor, string> = {
  teal: "bg-accent",
  blue: "bg-info",
  amber: "bg-warning",
  rose: "bg-danger",
  violet: "bg-priority-3",
  slate: "bg-priority-4",
  orange: "bg-priority-2",
  lime: "bg-energy-high",
};

/** @deprecated Use getProjectIconClass */
export const PROJECT_COLOR_CLASS = PROJECT_SWATCH_CLASS;

export function getProjectIcon(name?: string | null): LucideIcon {
  if (name && name in PROJECT_ICON_MAP) {
    return PROJECT_ICON_MAP[name as ProjectIcon];
  }
  return FolderIcon;
}

export function getProjectIconClass(color?: string | null): string {
  if (color && color in PROJECT_ICON_CLASS) {
    return PROJECT_ICON_CLASS[color as ProjectColor];
  }
  return PROJECT_ICON_CLASS.teal;
}

export function getProjectSwatchClass(color?: string | null): string {
  if (color && color in PROJECT_SWATCH_CLASS) {
    return PROJECT_SWATCH_CLASS[color as ProjectColor];
  }
  return PROJECT_SWATCH_CLASS.teal;
}

/** @deprecated Use getProjectIconClass or getProjectSwatchClass */
export function getProjectColorClass(color?: string | null): string {
  return getProjectSwatchClass(color);
}
