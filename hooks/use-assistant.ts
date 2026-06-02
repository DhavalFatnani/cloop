"use client";

import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AssistantMessage, AssistantStreamEvent } from "@/lib/validations/assistant";

export function useAssistantChat(workspaceId: string | null) {
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [streamingText, setStreamingText] = useState("");
  const [activeTools, setActiveTools] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!workspaceId || !content.trim() || isLoading) return;

      const userMessage: AssistantMessage = {
        role: "user",
        content: content.trim(),
      };
      const nextMessages = [...messages, userMessage];
      setMessages(nextMessages);
      setStreamingText("");
      setActiveTools([]);
      setError(null);
      setIsLoading(true);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const tzOffset = new Date().getTimezoneOffset();
        const asOf = new Date().toISOString().slice(0, 10);

        const response = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspaceId,
            messages: nextMessages,
            tzOffset,
            asOf,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const data = (await response.json()) as { error?: string };
          throw new Error(data.error ?? "Assistant request failed");
        }

        if (!response.body) {
          throw new Error("No response stream");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let assistantText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const event = JSON.parse(line.slice(6)) as AssistantStreamEvent;

            if (event.type === "text") {
              assistantText += event.delta;
              setStreamingText(assistantText);
            } else if (event.type === "tool") {
              if (event.status === "running") {
                setActiveTools((current) =>
                  current.includes(event.name)
                    ? current
                    : [...current, event.name],
                );
              } else {
                setActiveTools((current) =>
                  current.filter((name) => name !== event.name),
                );
              }
            } else if (event.type === "error") {
              setError(event.message);
            }
          }
        }

        if (assistantText.trim()) {
          setMessages((current) => [
            ...current,
            { role: "assistant", content: assistantText.trim() },
          ]);
        }
        setStreamingText("");
        void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Assistant failed");
      } finally {
        setIsLoading(false);
        setActiveTools([]);
      }
    },
    [workspaceId, messages, isLoading, queryClient],
  );

  const clearChat = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setStreamingText("");
    setActiveTools([]);
    setError(null);
    setIsLoading(false);
  }, []);

  return {
    messages,
    streamingText,
    activeTools,
    isLoading,
    error,
    sendMessage,
    clearChat,
  };
}
