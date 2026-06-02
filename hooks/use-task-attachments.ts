"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { TaskAttachment } from "@/lib/db";
import {
  addUrlAttachmentRequest,
  deleteTaskAttachmentRequest,
  fetchLinkPreviewRequest,
  fetchTaskAttachments,
  taskAttachmentsQueryKey,
  uploadTaskAttachmentRequest,
} from "@/lib/tasks/api-client";
import { taskQueryKey } from "@/hooks/use-tasks";

export function useTaskAttachments(taskId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: taskAttachmentsQueryKey(taskId),
    queryFn: () => fetchTaskAttachments(taskId!),
    enabled: !!taskId,
  });

  const invalidateTask = () => {
    if (!taskId) return;
    void queryClient.invalidateQueries({ queryKey: taskQueryKey(taskId) });
    void queryClient.invalidateQueries({ queryKey: ["tasks"] });
  };

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadTaskAttachmentRequest(taskId!, file),
    onSuccess: (attachment) => {
      queryClient.setQueryData<TaskAttachment[]>(
        taskAttachmentsQueryKey(taskId),
        (current) => (current ? [...current, attachment] : [attachment]),
      );
      invalidateTask();
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const addUrlMutation = useMutation({
    mutationFn: (url: string) => addUrlAttachmentRequest(taskId!, url),
    onSuccess: (attachment) => {
      queryClient.setQueryData<TaskAttachment[]>(
        taskAttachmentsQueryKey(taskId),
        (current) => (current ? [...current, attachment] : [attachment]),
      );
      invalidateTask();
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (attachmentId: string) =>
      deleteTaskAttachmentRequest(taskId!, attachmentId),
    onMutate: async (attachmentId) => {
      await queryClient.cancelQueries({
        queryKey: taskAttachmentsQueryKey(taskId),
      });
      const previous = queryClient.getQueryData<TaskAttachment[]>(
        taskAttachmentsQueryKey(taskId),
      );
      queryClient.setQueryData<TaskAttachment[]>(
        taskAttachmentsQueryKey(taskId),
        (current) => current?.filter((item) => item.id !== attachmentId) ?? [],
      );
      return { previous };
    },
    onError: (_error, _attachmentId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          taskAttachmentsQueryKey(taskId),
          context.previous,
        );
      }
      toast.error("Failed to remove attachment");
    },
    onSuccess: () => {
      invalidateTask();
    },
  });

  const previewMutation = useMutation({
    mutationFn: fetchLinkPreviewRequest,
  });

  return {
    attachments: query.data ?? [],
    isLoading: query.isLoading,
    uploadFile: uploadMutation.mutateAsync,
    isUploading: uploadMutation.isPending,
    addUrl: addUrlMutation.mutateAsync,
    isAddingUrl: addUrlMutation.isPending,
    removeAttachment: deleteMutation.mutateAsync,
    isRemoving: deleteMutation.isPending,
    fetchPreview: previewMutation.mutateAsync,
    isFetchingPreview: previewMutation.isPending,
  };
}
