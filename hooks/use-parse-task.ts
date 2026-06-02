"use client";

import { useMutation } from "@tanstack/react-query";
import type { ParsedTaskPreview } from "@/lib/validations/parse-task";

async function parseTaskRequest(input: {
  workspaceId: string;
  input: string;
}): Promise<ParsedTaskPreview> {
  const response = await fetch("/api/ai/parse-task", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to parse task");
  }

  const data = (await response.json()) as { parsed: ParsedTaskPreview };
  return data.parsed;
}

export function useParseTask() {
  const mutation = useMutation({
    mutationFn: parseTaskRequest,
  });

  return {
    parseTask: mutation.mutateAsync,
    isParsing: mutation.isPending,
    parseError: mutation.error,
  };
}
