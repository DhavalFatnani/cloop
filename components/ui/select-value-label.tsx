"use client";

import type { ReactNode } from "react";
import { resolveSelectLabel } from "@/lib/ui/select-labels";

type SelectValueLabelProps = {
  value: string | null | undefined;
  labels: Record<string, ReactNode>;
  placeholder?: string;
  className?: string;
};

/** Renders a human-readable select label; never exposes UUIDs or unknown raw values. */
export function SelectValueLabel({
  value,
  labels,
  placeholder = "Select…",
  className,
}: SelectValueLabelProps) {
  const label = resolveSelectLabel(value, labels, placeholder);

  if (typeof label === "string") {
    return (
      <span className={className ?? (value ? undefined : "text-muted-foreground")}>
        {label}
      </span>
    );
  }

  return <>{label}</>;
}
