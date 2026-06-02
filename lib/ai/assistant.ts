import type Anthropic from "@anthropic-ai/sdk";
import type { AssistantStreamEvent } from "@/lib/validations/assistant";
import { getAnthropicClient, SONNET_MODEL } from "@/lib/ai/client";
import { ASSISTANT_TOOLS } from "@/lib/ai/tools/definitions";
import {
  executeAssistantTool,
  type AssistantToolContext,
} from "@/lib/ai/tools/execute";

const MAX_TOOL_TURNS = 8;

function buildSystemPrompt(context: AssistantToolContext): string {
  return `You are Cloop, a personal task management assistant.

Active workspace: "${context.workspaceName}" (${context.workspaceId}).
User local date: ${context.asOf} (tz offset ${context.tzOffset} minutes from UTC).

You help users capture, organize, and reschedule tasks. Use tools to read and mutate data — never invent task ids or project names without looking them up first.

Guidelines:
- Prefer list_tasks, search_tasks, or list_today_overdue before bulk changes.
- For "move everything due today to tomorrow", list today's tasks then bulk_reschedule or reschedule_task.
- To add subtasks, use create_task with parentTaskId.
- delete_task requires confirmed=true ONLY after the user explicitly confirms deletion in chat.
- Keep replies concise and actionable. Summarize what you changed.
- Format replies in GitHub-flavored Markdown: use short paragraphs, hyphen bullet lists for task summaries, and **bold** for counts or key outcomes. Do not wrap the entire reply in a single code block.
- All operations must stay within workspaces the user owns.`;
}

function toAnthropicMessages(
  messages: { role: "user" | "assistant"; content: string }[],
): Anthropic.MessageParam[] {
  return messages.map((message) => ({
    role: message.role,
    content: message.content,
  }));
}

export async function runAssistant(
  context: AssistantToolContext,
  messages: { role: "user" | "assistant"; content: string }[],
  emit: (event: AssistantStreamEvent) => void,
): Promise<void> {
  const client = getAnthropicClient();
  if (!client) {
    emit({
      type: "error",
      message:
        "AI assistant is not configured. Add ANTHROPIC_API_KEY to enable it.",
    });
    return;
  }

  let conversation = toAnthropicMessages(messages);

  for (let turn = 0; turn < MAX_TOOL_TURNS; turn += 1) {
    const stream = client.messages.stream({
      model: SONNET_MODEL,
      max_tokens: 4096,
      system: buildSystemPrompt(context),
      tools: ASSISTANT_TOOLS,
      messages: conversation,
    });

    stream.on("text", (delta) => {
      emit({ type: "text", delta });
    });

    const response = await stream.finalMessage();

    if (response.stop_reason !== "tool_use") {
      emit({ type: "done" });
      return;
    }

    const toolUses = response.content.filter(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
    );

    conversation = [
      ...conversation,
      { role: "assistant", content: response.content },
    ];

    const toolResults: Anthropic.ToolResultBlockParam[] = [];

    for (const toolUse of toolUses) {
      emit({ type: "tool", name: toolUse.name, status: "running" });
      const result = await executeAssistantTool(
        context,
        toolUse.name,
        toolUse.input,
      );
      const errored =
        typeof result === "object" &&
        result !== null &&
        "error" in result &&
        Boolean((result as { error?: string }).error);
      emit({
        type: "tool",
        name: toolUse.name,
        status: errored ? "error" : "done",
      });
      toolResults.push({
        type: "tool_result",
        tool_use_id: toolUse.id,
        content: JSON.stringify(result),
      });
    }

    conversation = [
      ...conversation,
      { role: "user", content: toolResults },
    ];
  }

  emit({
    type: "error",
    message: "Assistant reached the maximum number of tool steps.",
  });
}
