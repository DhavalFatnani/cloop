import { runAssistant } from "@/lib/ai/assistant";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  getWorkspace,
  listWorkspaces,
  requireUser,
} from "@/lib/tasks";
import { calendarDateKey } from "@/lib/scheduling/dates";
import type { AssistantStreamEvent } from "@/lib/validations/assistant";
import { assistantRequestSchema } from "@/lib/validations/assistant";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = assistantRequestSchema.parse(await request.json());
    const tzOffset = body.tzOffset ?? new Date().getTimezoneOffset();
    const asOf = body.asOf ?? calendarDateKey(new Date(), tzOffset);

    await getWorkspace(user.id, body.workspaceId);
    const workspaces = await listWorkspaces(user.id);
    const workspace = workspaces.find((item) => item.id === body.workspaceId);
    if (!workspace) {
      return Response.json({ error: "Workspace not found" }, { status: 404 });
    }

    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const emit = (event: AssistantStreamEvent) => {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\n\n`),
          );
        };

        try {
          await runAssistant(
            {
              userId: user.id,
              workspaceId: body.workspaceId,
              workspaceName: workspace.name,
              tzOffset,
              asOf,
            },
            body.messages,
            emit,
          );
        } catch (error) {
          emit({
            type: "error",
            message:
              error instanceof Error ? error.message : "Assistant failed",
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    return handleTaskError(error);
  }
}
