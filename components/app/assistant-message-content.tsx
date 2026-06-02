"use client";

import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/** Normalize model output so markdown parses consistently. */
export function normalizeAssistantMarkdown(content: string): string {
  return content
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const markdownComponents: Components = {
  p: ({ children }) => (
    <p className="mb-2.5 leading-relaxed last:mb-0 [&:not(:first-child)]:mt-0">
      {children}
    </p>
  ),
  h1: ({ children }) => (
    <h3 className="mb-2 font-display text-h3 font-semibold text-ink first:mt-0">
      {children}
    </h3>
  ),
  h2: ({ children }) => (
    <h4 className="mb-2 font-display text-body font-semibold text-ink first:mt-0">
      {children}
    </h4>
  ),
  h3: ({ children }) => (
    <h5 className="mb-1.5 text-small font-semibold text-ink first:mt-0">
      {children}
    </h5>
  ),
  ul: ({ children }) => (
    <ul className="mb-2.5 list-disc space-y-1 pl-5 last:mb-0 [&_ul]:mt-1 [&_ul]:mb-0">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-2.5 list-decimal space-y-1 pl-5 last:mb-0 [&_ol]:mt-1 [&_ol]:mb-0">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="leading-relaxed [&>p]:mb-1 [&>p:last-child]:mb-0">{children}</li>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-ink">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-ink-secondary">{children}</em>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-2.5 border-l-2 border-accent/40 pl-3 text-ink-secondary last:mb-0">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-3 border-border" />,
  pre: ({ children }) => (
    <pre className="mb-2.5 overflow-x-auto rounded-lg border border-border bg-paper p-3 font-mono text-caption leading-relaxed last:mb-0">
      {children}
    </pre>
  ),
  code: ({ className, children, ...props }) => {
    const isBlock = Boolean(className?.startsWith("language-"));
    if (isBlock) {
      return (
        <code className={cn("block whitespace-pre font-mono text-caption", className)} {...props}>
          {children}
        </code>
      );
    }
    return (
      <code
        className="rounded-md border border-border/60 bg-paper px-1.5 py-0.5 font-mono text-caption text-ink"
        {...props}
      >
        {children}
      </code>
    );
  },
  table: ({ children }) => (
    <div className="mb-2.5 overflow-x-auto last:mb-0">
      <table className="w-full min-w-[12rem] border-collapse text-caption">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="border-b border-border bg-surface">{children}</thead>
  ),
  tbody: ({ children }) => <tbody>{children}</tbody>,
  tr: ({ children }) => <tr className="border-b border-border/60 last:border-0">{children}</tr>,
  th: ({ children }) => (
    <th className="px-2 py-1.5 text-left font-semibold text-ink">{children}</th>
  ),
  td: ({ children }) => (
    <td className="px-2 py-1.5 align-top text-ink-secondary">{children}</td>
  ),
};

type AssistantMessageContentProps = {
  content: string;
  className?: string;
  streaming?: boolean;
};

export function AssistantMessageContent({
  content,
  className,
  streaming = false,
}: AssistantMessageContentProps) {
  const normalized = normalizeAssistantMarkdown(content);
  if (!normalized) return null;

  return (
    <div
      className={cn(
        "assistant-markdown min-w-0 break-words text-small text-ink",
        streaming && "assistant-markdown-streaming",
        className,
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {normalized}
      </ReactMarkdown>
      {streaming ? (
        <span
          aria-hidden
          className="mt-1 inline-block h-3.5 w-0.5 animate-pulse rounded-full bg-accent"
        />
      ) : null}
    </div>
  );
}
