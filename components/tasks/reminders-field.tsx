"use client";

import { BellIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SelectValueLabel } from "@/components/ui/select-value-label";
import { useReminders } from "@/hooks/use-reminders";
import {
  buildSelectLabels,
  REMINDER_MODE_LABELS,
} from "@/lib/ui/select-labels";
import { useMemo, useState } from "react";

const RELATIVE_OPTIONS = [
  { label: "At due time", minutes: 0 },
  { label: "5 minutes before", minutes: 5 },
  { label: "15 minutes before", minutes: 15 },
  { label: "1 hour before", minutes: 60 },
  { label: "1 day before", minutes: 60 * 24 },
] as const;

function formatReminder(reminder: {
  remindAt: Date | string | null;
  relativeOffsetMinutes: number | null;
}) {
  if (reminder.relativeOffsetMinutes != null) {
    const match = RELATIVE_OPTIONS.find(
      (option) => option.minutes === reminder.relativeOffsetMinutes,
    );
    return match?.label ?? `${reminder.relativeOffsetMinutes}m before due`;
  }
  if (reminder.remindAt) {
    return new Date(reminder.remindAt).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return "Reminder";
}

export function RemindersField({ taskId }: { taskId: string }) {
  const { reminders, createReminder, deleteReminder } = useReminders(taskId);
  const [mode, setMode] = useState<"relative" | "absolute">("relative");
  const [relativeMinutes, setRelativeMinutes] = useState("15");
  const [absoluteValue, setAbsoluteValue] = useState("");

  const relativeLabels = useMemo(
    () =>
      buildSelectLabels(
        RELATIVE_OPTIONS.map((option) => ({
          value: String(option.minutes),
          label: option.label,
        })),
      ),
    [],
  );

  async function handleAdd() {
    try {
      if (mode === "relative") {
        await createReminder({
          taskId,
          relativeOffsetMinutes: Number.parseInt(relativeMinutes, 10),
        });
      } else if (absoluteValue) {
        await createReminder({
          taskId,
          remindAt: new Date(absoluteValue).toISOString(),
        });
        setAbsoluteValue("");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add reminder");
    }
  }

  return (
    <div className="space-y-3">
      {reminders.length > 0 && (
        <ul className="space-y-2">
          {reminders.map((reminder) => (
            <li
              key={reminder.id}
              className="flex items-center justify-between rounded-lg border border-border bg-paper px-3 py-2"
            >
              <span className="flex items-center gap-2 text-small text-ink">
                <BellIcon className="size-3.5 text-ink-muted" strokeWidth={1.5} />
                {formatReminder(reminder)}
              </span>
              <IconButton
                aria-label="Delete reminder"
                variant="ghost"
                size="icon-xs"
                onClick={() => void deleteReminder(reminder.id)}
              >
                <Trash2Icon className="size-3.5" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <Select
          value={mode}
          onValueChange={(value) =>
            setMode(value as "relative" | "absolute")
          }
        >
          <SelectTrigger className="h-8 w-[9rem] bg-surface">
            <SelectValue>
              <SelectValueLabel value={mode} labels={REMINDER_MODE_LABELS} />
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="relative">Before due</SelectItem>
            <SelectItem value="absolute">Specific time</SelectItem>
          </SelectContent>
        </Select>

        {mode === "relative" ? (
          <Select
            value={relativeMinutes}
            onValueChange={(value) => {
              if (value) setRelativeMinutes(value);
            }}
          >
            <SelectTrigger className="h-8 min-w-[10rem] flex-1 bg-surface">
              <SelectValue>
                <SelectValueLabel
                  value={relativeMinutes}
                  labels={relativeLabels}
                />
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {RELATIVE_OPTIONS.map((option) => (
                <SelectItem key={option.minutes} value={String(option.minutes)}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Input
            type="datetime-local"
            value={absoluteValue}
            onChange={(event) => setAbsoluteValue(event.target.value)}
            className="h-8 min-w-[12rem] flex-1 bg-surface tabular-nums"
          />
        )}

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void handleAdd()}
          disabled={mode === "absolute" && !absoluteValue}
        >
          <PlusIcon className="size-4" strokeWidth={1.5} />
          Add
        </Button>
      </div>
    </div>
  );
}
