import { handleTaskError } from "@/lib/api/handle-error";
import { revokeMcpToken } from "@/lib/mcp/tokens";
import { requireUser } from "@/lib/tasks";

type RouteContext = { params: Promise<{ tokenId: string }> };

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { tokenId } = await context.params;
    await revokeMcpToken(user.id, tokenId);
    return Response.json({ ok: true });
  } catch (error) {
    return handleTaskError(error);
  }
}
