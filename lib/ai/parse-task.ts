import * as chrono from "chrono-node";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { RRule } from "rrule";
import type { Label, Project } from "@/lib/db";
import {
  aiParsedTaskSchema,
  type AiParsedTask,
  type ParsedTaskPreview,
} from "@/lib/validations/parse-task";
import { getAnthropicClient, HAIKU_MODEL } from "./client";

const SYSTEM_PROMPT = `You parse natural-language task input into structured fields for a task manager.

Rules:
- Extract a clean title without dates, times, priorities, hashtags, duration shorthands, or recurrence phrases.
- Priority: p1/priority 1/urgent → 1, p2/high → 2, p3/medium → 3, p4/low/default → 4.
- Duration: ~30m, 30min, 1h, 90 minutes → estimated_minutes.
- Energy: "low energy" → low, "deep work"/"high energy" → high, "medium energy" → medium.
- project_name: pick the #hashtag that best matches a known project name (case-insensitive). Only one project; null if none match or no hashtag.
- labels: other #hashtags not used as the project, plus explicit label mentions. Lowercase names without #.
- recurrence_rule: valid RFC 5545 RRULE string only (e.g. FREQ=WEEKLY;BYDAY=TU;INTERVAL=2 for every 2nd Tuesday). null if none.
- Use chrono hints when provided; refine with context.
- deadline vs due_date: "deadline"/"by [date]" without time often means deadline (YYYY-MM-DD). "at"/"on" with time means due_date (ISO datetime).
- Return null for fields you cannot determine confidently.`;

type ChronoHint = {
  iso: string;
  hasTime: boolean;
  text: string;
};

export type ParseTaskContext = {
  projects: Project[];
  labels: Label[];
};

function extractChronoHint(input: string, refDate = new Date()): ChronoHint | null {
  const results = chrono.parse(input, refDate, { forwardDate: true });
  if (results.length === 0) return null;

  const first = results[0];
  const start = first.start;
  const hasTime =
    start.isCertain("hour") ||
    start.isCertain("minute") ||
    start.isCertain("second");
  const date = start.date();

  return {
    iso: date.toISOString(),
    hasTime,
    text: first.text,
  };
}

function extractHashTags(input: string): string[] {
  const matches = input.match(/#([a-zA-Z0-9_-]+)/g);
  if (!matches) return [];
  return [...new Set(matches.map((tag) => tag.slice(1).toLowerCase()))];
}

function matchProjectByName(
  name: string | null | undefined,
  projects: Project[],
): Project | null {
  if (!name?.trim()) return null;
  const normalized = name.trim().toLowerCase();
  return (
    projects.find((project) => project.name.toLowerCase() === normalized) ??
    projects.find((project) =>
      project.name.toLowerCase().includes(normalized),
    ) ??
    null
  );
}

function isValidRecurrenceRule(rule: string | null | undefined): rule is string {
  if (!rule?.trim()) return false;
  try {
    RRule.fromString(rule.trim());
    return true;
  } catch {
    return false;
  }
}

function titleOnlyFallback(input: string): ParsedTaskPreview {
  const cleaned = input
    .replace(/#([a-zA-Z0-9_-]+)/g, "")
    .replace(/\bp[1-4]\b/gi, "")
    .replace(/~?\d+\s*(m|min|mins|minutes|h|hr|hrs|hours)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  return {
    title: cleaned || input.trim(),
    dueDate: null,
    dueHasTime: false,
    deadline: null,
    priority: 4,
    projectId: null,
    projectName: null,
    labelNames: [],
    recurrenceRule: null,
    estimatedMinutes: null,
    energy: null,
    usedAi: false,
    fallbackReason: "Could not parse input — saved as title only",
  };
}

function resolvePreview(
  ai: AiParsedTask,
  context: ParseTaskContext,
  chronoHint: ChronoHint | null,
  usedAi: boolean,
  fallbackReason?: string,
): ParsedTaskPreview {
  const matchedProject = matchProjectByName(ai.project_name, context.projects);

  const labelNames = [...new Set(ai.labels.map((label) => label.toLowerCase()))].filter(
    (label) =>
      !matchedProject || label !== matchedProject.name.toLowerCase(),
  );

  const dueDate = ai.due_date ?? chronoHint?.iso ?? null;
  const dueHasTime = ai.due_date
    ? ai.due_has_time
    : (chronoHint?.hasTime ?? false);

  const recurrenceRule = isValidRecurrenceRule(ai.recurrence_rule)
    ? ai.recurrence_rule.trim()
    : null;

  return {
    title: ai.title,
    dueDate,
    dueHasTime,
    deadline: ai.deadline,
    priority: ai.priority ?? 4,
    projectId: matchedProject?.id ?? null,
    projectName: matchedProject?.name ?? ai.project_name,
    labelNames,
    recurrenceRule,
    estimatedMinutes: ai.estimated_minutes,
    energy: ai.energy,
    usedAi,
    fallbackReason,
  };
}

function buildUserMessage(
  input: string,
  context: ParseTaskContext,
  chronoHint: ChronoHint | null,
): string {
  const projectNames = context.projects.map((project) => project.name);
  const labelNames = context.labels.map((label) => label.name);
  const hashTags = extractHashTags(input);

  const parts = [
    `Input: ${input}`,
    "",
    `Known projects: ${projectNames.length > 0 ? projectNames.join(", ") : "(none)"}`,
    `Known labels: ${labelNames.length > 0 ? labelNames.join(", ") : "(none)"}`,
    `Hashtags in input: ${hashTags.length > 0 ? hashTags.join(", ") : "(none)"}`,
  ];

  if (chronoHint) {
    parts.push(
      "",
      `Chrono hint: "${chronoHint.text}" → ${chronoHint.iso} (hasTime: ${chronoHint.hasTime})`,
    );
  }

  return parts.join("\n");
}

async function callHaiku(
  input: string,
  context: ParseTaskContext,
  chronoHint: ChronoHint | null,
): Promise<AiParsedTask | null> {
  const client = getAnthropicClient();
  if (!client) return null;

  try {
    const message = await client.messages.parse({
      model: HAIKU_MODEL,
      max_tokens: 512,
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        {
          role: "user",
          content: buildUserMessage(input, context, chronoHint),
        },
      ],
      output_config: {
        format: zodOutputFormat(aiParsedTaskSchema),
      },
    });

    return message.parsed_output;
  } catch (error) {
    console.error("Haiku parse failed:", error);
    return null;
  }
}

function localParse(input: string, context: ParseTaskContext): ParsedTaskPreview {
  const chronoHint = extractChronoHint(input);
  const hashTags = extractHashTags(input);
  const matchedProject =
    hashTags
      .map((tag) => matchProjectByName(tag, context.projects))
      .find(Boolean) ?? null;

  const labelNames = hashTags.filter(
    (tag) =>
      !matchedProject || tag !== matchedProject.name.toLowerCase(),
  );

  const priorityMatch = input.match(/\bp([1-4])\b/i);
  const durationMatch = input.match(
    /~?\s*(\d+)\s*(m|min|mins|minutes|h|hr|hrs|hours)\b/i,
  );

  let estimatedMinutes: number | null = null;
  if (durationMatch) {
    const value = Number.parseInt(durationMatch[1], 10);
    const unit = durationMatch[2].toLowerCase();
    estimatedMinutes =
      unit.startsWith("h") ? value * 60 : value;
  }

  const title = input
    .replace(/#([a-zA-Z0-9_-]+)/g, "")
    .replace(/\bp[1-4]\b/gi, "")
    .replace(/~?\d+\s*(m|min|mins|minutes|h|hr|hrs|hours)\b/gi, "")
    .replace(chronoHint?.text ?? /(?!)/, "")
    .replace(/\s+/g, " ")
    .trim();

  return {
    title: title || input.trim(),
    dueDate: chronoHint?.iso ?? null,
    dueHasTime: chronoHint?.hasTime ?? false,
    deadline: null,
    priority: priorityMatch ? Number.parseInt(priorityMatch[1], 10) : 4,
    projectId: matchedProject?.id ?? null,
    projectName: matchedProject?.name ?? null,
    labelNames,
    recurrenceRule: null,
    estimatedMinutes,
    energy: null,
    usedAi: false,
    fallbackReason: "AI unavailable — used local parsing",
  };
}

export async function parseTaskInput(
  input: string,
  context: ParseTaskContext,
): Promise<ParsedTaskPreview> {
  const trimmed = input.trim();
  if (!trimmed) {
    return titleOnlyFallback(input);
  }

  const chronoHint = extractChronoHint(trimmed);
  const aiResult = await callHaiku(trimmed, context, chronoHint);

  if (!aiResult) {
    return localParse(trimmed, context);
  }

  return resolvePreview(aiResult, context, chronoHint, true);
}
