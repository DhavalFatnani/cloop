"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Reminder } from "@/lib/db";
import type { CreateReminderInput } from "@/lib/validations/reminder";

export function remindersQueryKey(taskId: string | null) {
  return ["reminders", taskId] as const;
}

async function fetchReminders(taskId: string): Promise<Reminder[]> {
  const response = await fetch(
    `/api/reminders?taskId=${encodeURIComponent(taskId)}`,
  );
  if (!response.ok) throw new Error("Failed to load reminders");
  const data = (await response.json()) as { reminders: Reminder[] };
  return data.reminders;
}

async function createReminderRequest(
  input: CreateReminderInput,
): Promise<Reminder> {
  const response = await fetch("/api/reminders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to create reminder");
  }
  const data = (await response.json()) as { reminder: Reminder };
  return data.reminder;
}

async function deleteReminderRequest(reminderId: string): Promise<void> {
  const response = await fetch(`/api/reminders/${reminderId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to delete reminder");
  }
}

export function useReminders(taskId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: remindersQueryKey(taskId),
    queryFn: () => fetchReminders(taskId!),
    enabled: !!taskId,
  });

  const createMutation = useMutation({
    mutationFn: createReminderRequest,
    onSuccess: (reminder) => {
      queryClient.setQueryData<Reminder[]>(
        remindersQueryKey(taskId),
        (current) => (current ? [...current, reminder] : [reminder]),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteReminderRequest,
    onSuccess: (_data, reminderId) => {
      queryClient.setQueryData<Reminder[]>(
        remindersQueryKey(taskId),
        (current) => current?.filter((item) => item.id !== reminderId) ?? [],
      );
    },
  });

  return {
    reminders: query.data ?? [],
    isLoading: query.isLoading,
    createReminder: createMutation.mutateAsync,
    deleteReminder: deleteMutation.mutateAsync,
  };
}
