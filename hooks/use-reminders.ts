"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Reminder } from "@/lib/db";
import { offlineJsonMutate, throwIfNotOk } from "@/lib/api/offline-mutate";
import { isOfflineQueuedError } from "@/lib/offline/mutation-queue";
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
  const response = await offlineJsonMutate("/api/reminders", {
    method: "POST",
    body: input,
  });
  await throwIfNotOk(response, "Failed to create reminder");
  const data = (await response.json()) as { reminder: Reminder };
  return data.reminder;
}

async function deleteReminderRequest(reminderId: string): Promise<void> {
  const response = await offlineJsonMutate(`/api/reminders/${reminderId}`, {
    method: "DELETE",
  });
  await throwIfNotOk(response, "Failed to delete reminder");
}

export function useReminders(taskId: string | null) {
  const queryClient = useQueryClient();
  const listKey = remindersQueryKey(taskId);

  const query = useQuery({
    queryKey: listKey,
    queryFn: () => fetchReminders(taskId!),
    enabled: !!taskId,
  });

  const createMutation = useMutation({
    mutationFn: createReminderRequest,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Reminder[]>(listKey);
      const optimistic: Reminder = {
        id: `optimistic-${crypto.randomUUID()}`,
        taskId: input.taskId,
        remindAt: input.remindAt ? new Date(input.remindAt) : null,
        relativeOffsetMinutes: input.relativeOffsetMinutes ?? null,
        createdAt: new Date(),
      };
      queryClient.setQueryData<Reminder[]>(listKey, (current) =>
        current ? [...current, optimistic] : [optimistic],
      );
      return { previous, optimisticId: optimistic.id };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (reminder, _input, context) => {
      queryClient.setQueryData<Reminder[]>(listKey, (current) => {
        if (!current) return [reminder];
        if (context?.optimisticId) {
          return current.map((item) =>
            item.id === context.optimisticId ? reminder : item,
          );
        }
        return [...current, reminder];
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteReminderRequest,
    onMutate: async (reminderId) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Reminder[]>(listKey);
      if (previous) {
        queryClient.setQueryData(
          listKey,
          previous.filter((item) => item.id !== reminderId),
        );
      }
      return { previous };
    },
    onError: (error, _id, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
  });

  return {
    reminders: query.data ?? [],
    isLoading: query.isLoading,
    createReminder: createMutation.mutateAsync,
    deleteReminder: deleteMutation.mutateAsync,
  };
}
