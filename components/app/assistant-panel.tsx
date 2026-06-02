"use client";

import { useEffect, useRef, useState } from "react";
import { BotIcon, SendIcon, SparklesIcon, Trash2Icon } from "lucide-react";
import { AssistantMessageContent } from "@/components/app/assistant-message-content";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useAssistantChat } from "@/hooks/use-assistant";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { useAssistantStore } from "@/stores/assistant-store";
import { cn } from "@/lib/utils";

function formatToolName(name: string): string {
  return name.replace(/_/g, " ");
}

function ChatMessage({
  role,
  content,
  streaming = false,
}: {
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
}) {
  const isUser = role === "user";

  return (
    <div
      className={cn("flex w-full", isUser ? "justify-end" : "justify-start")}
    >
      <div
        className={cn(
          "min-w-0 max-w-[92%] rounded-xl px-3 py-2.5 sm:max-w-[88%]",
          isUser
            ? "bg-accent text-accent-foreground"
            : "border border-border bg-surface text-ink",
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap break-words text-small leading-relaxed">
            {content}
          </p>
        ) : (
          <AssistantMessageContent content={content} streaming={streaming} />
        )}
      </div>
    </div>
  );
}

function ToolActivity({ tools }: { tools: string[] }) {
  if (tools.length === 0) return null;

  return (
    <div className="flex w-full justify-start">
      <p className="rounded-lg border border-border/60 bg-surface px-3 py-2 text-caption text-ink-muted">
        {tools.map(formatToolName).join(", ")}…
      </p>
    </div>
  );
}

export function AssistantPanel() {
  const open = useAssistantStore((state) => state.open);
  const closeAssistant = useAssistantStore((state) => state.closeAssistant);
  const consumePendingPrompt = useAssistantStore(
    (state) => state.consumePendingPrompt,
  );
  const { activeWorkspace } = useWorkspaces();
  const {
    messages,
    streamingText,
    activeTools,
    isLoading,
    error,
    sendMessage,
    clearChat,
  } = useAssistantChat(activeWorkspace?.id ?? null);

  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prompt = consumePendingPrompt();
    if (prompt) void sendMessage(prompt);
  }, [open, consumePendingPrompt, sendMessage]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, streamingText, activeTools, isLoading]);

  async function handleSubmit() {
    if (!draft.trim()) return;
    const text = draft;
    setDraft("");
    await sendMessage(text);
  }

  const showStreamingBubble = Boolean(streamingText);
  const showThinking =
    isLoading && !streamingText && activeTools.length === 0;

  return (
    <Sheet open={open} onOpenChange={(next) => !next && closeAssistant()}>
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 font-display">
            <SparklesIcon className="size-5 text-accent" strokeWidth={1.5} />
            Assistant
          </SheetTitle>
          <p className="text-caption text-ink-muted">
            {activeWorkspace?.name ?? "No workspace"} · Claude Sonnet
          </p>
        </SheetHeader>

        <SheetBody className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="flex items-center justify-between">
            <p className="text-caption text-ink-muted">
              Ask to add, reschedule, or query tasks.
            </p>
            {messages.length > 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-ink-muted"
                onClick={clearChat}
              >
                <Trash2Icon className="size-3.5" />
                Clear
              </Button>
            )}
          </div>

          <div
            ref={scrollRef}
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-paper p-3"
          >
            {messages.length === 0 &&
              !showStreamingBubble &&
              !isLoading &&
              !error && (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-ink-muted">
                  <BotIcon className="size-8 opacity-50" strokeWidth={1.5} />
                  <p className="text-small leading-relaxed">
                    Try: &ldquo;What&apos;s overdue?&rdquo; or &ldquo;Move
                    today&apos;s tasks to tomorrow.&rdquo;
                  </p>
                </div>
              )}

            {messages.map((message, index) => (
              <ChatMessage
                key={`${message.role}-${index}-${message.content.slice(0, 24)}`}
                role={message.role}
                content={message.content}
              />
            ))}

            {showStreamingBubble ? (
              <ChatMessage
                role="assistant"
                content={streamingText}
                streaming
              />
            ) : null}

            <ToolActivity tools={activeTools} />

            {showThinking ? (
              <div className="flex w-full justify-start">
                <p className="rounded-lg border border-border/60 bg-surface px-3 py-2 text-caption text-ink-muted">
                  Thinking…
                </p>
              </div>
            ) : null}

            {error ? (
              <p className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-caption leading-relaxed text-danger">
                {error}
              </p>
            ) : null}
          </div>

          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit();
            }}
          >
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask about your tasks…"
              rows={2}
              className="min-h-[3.5rem] resize-none"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void handleSubmit();
                }
              }}
            />
            <Button
              type="submit"
              size="icon"
              disabled={!draft.trim() || isLoading || !activeWorkspace}
              className="shrink-0 self-end"
            >
              <SendIcon className="size-4" />
            </Button>
          </form>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
