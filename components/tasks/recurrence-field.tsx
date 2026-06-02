"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SelectValueLabel } from "@/components/ui/select-value-label";
import {
  RECURRENCE_PRESETS,
  isValidRecurrenceRule,
  presetForRule,
} from "@/lib/scheduling/recurrence";
import { buildSelectLabels } from "@/lib/ui/select-labels";
import { useMemo } from "react";

export function RecurrenceField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (recurrenceRule: string | null) => void;
}) {
  const preset = presetForRule(value);
  const showCustom = preset === "custom";

  const presetLabels = useMemo(
    () =>
      buildSelectLabels([
        ...RECURRENCE_PRESETS.map((item) => ({
          value: item.id,
          label: item.label,
        })),
        { value: "custom", label: "Custom rule" },
      ]),
    [],
  );

  return (
    <div className="space-y-2">
      <Select
        value={preset}
        onValueChange={(next) => {
          if (!next || next === "none") {
            onChange(null);
            return;
          }
          if (next === "custom") {
            onChange(value ?? "FREQ=WEEKLY");
            return;
          }
          const match = RECURRENCE_PRESETS.find((item) => item.id === next);
          onChange(match?.rrule ?? null);
        }}
      >
        <SelectTrigger className="w-full bg-surface">
          <SelectValue placeholder="Does not repeat">
            <SelectValueLabel
              value={preset}
              labels={presetLabels}
              placeholder="Does not repeat"
            />
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {RECURRENCE_PRESETS.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.label}
            </SelectItem>
          ))}
          {(showCustom || preset === "custom") && (
            <SelectItem value="custom">Custom rule</SelectItem>
          )}
        </SelectContent>
      </Select>
      {(showCustom || (value && preset === "custom")) && (
        <>
          <Input
            value={value ?? ""}
            onChange={(event) => {
              const next = event.target.value.trim();
              onChange(next || null);
            }}
            placeholder="e.g. FREQ=WEEKLY;BYDAY=TU…"
            className="bg-surface font-mono text-caption"
            aria-invalid={value ? !isValidRecurrenceRule(value) : undefined}
            aria-describedby={
              value && !isValidRecurrenceRule(value)
                ? "recurrence-error"
                : undefined
            }
          />
          {value && !isValidRecurrenceRule(value) ? (
            <p id="recurrence-error" className="text-caption text-danger">
              Not a valid recurrence rule. Use an RRULE like{" "}
              <span className="font-mono">FREQ=WEEKLY;BYDAY=MO,WE</span>.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
