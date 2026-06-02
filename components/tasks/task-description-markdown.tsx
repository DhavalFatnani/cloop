"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { PencilIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type TaskDescriptionMarkdownProps = {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  placeholder?: string;
  className?: string;
};

export function TaskDescriptionMarkdown({
  value,
  onChange,
  onBlur,
  placeholder = "Add notes…",
  className,
}: TaskDescriptionMarkdownProps) {
  const [editing, setEditing] = useState(false);
  const trimmed = value.trim();

  if (editing) {
    return (
      <Textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => {
          setEditing(false);
          onBlur();
        }}
        placeholder={placeholder}
        rows={6}
        autoFocus
        className={cn("min-h-[8rem] resize-none bg-surface font-mono text-small", className)}
      />
    );
  }

  return (
    <div className={cn("group/desc relative rounded-lg border border-border bg-surface", className)}>
      <div className="min-h-[6rem] px-3 py-2.5">
        {trimmed ? (
          <div className="prose-task-markdown text-small text-ink [&_a]:text-accent [&_a]:underline [&_code]:rounded [&_code]:bg-paper [&_code]:px-1 [&_li]:ml-4 [&_ol]:list-decimal [&_p+p]:mt-2 [&_ul]:list-disc">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{trimmed}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-small text-ink-muted">{placeholder}</p>
        )}
      </div>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="absolute top-1.5 right-1.5 h-7 opacity-0 group-hover/desc:opacity-100"
        onClick={() => setEditing(true)}
      >
        <PencilIcon className="size-3.5" strokeWidth={1.5} />
        Edit
      </Button>
    </div>
  );
}
