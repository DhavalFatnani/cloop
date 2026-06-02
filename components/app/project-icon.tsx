import { createElement } from "react";
import { getProjectIconClass, getProjectIcon } from "@/lib/project-ui";
import { cn } from "@/lib/utils";

type ProjectIconProps = {
  icon?: string | null;
  color?: string | null;
  className?: string;
};

export function ProjectIcon({ icon, color, className }: ProjectIconProps) {
  return (
    <span
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-md",
        getProjectIconClass(color),
        className,
      )}
    >
      {createElement(getProjectIcon(icon), {
        className: "size-3",
        strokeWidth: 1.5,
      })}
    </span>
  );
}
