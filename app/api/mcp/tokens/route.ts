import { handleTaskError } from "@/lib/api/handle-error";
import { createMcpToken, listMcpTokens } from "@/lib/mcp/tokens";
import { requireUser } from "@/lib/tasks";
import { createMcpTokenSchema } from "@/lib/validations/mcp-token";

export async function GET() {
  try {
    const user = await requireUser();
    const tokens = await listMcpTokens(user.id);
    return Response.json({ tokens });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createMcpTokenSchema.parse(await request.json());
    const result = await createMcpToken(user.id, body);
    return Response.json(result, { status: 201 });
  } catch (error) {
    return handleTaskError(error);
  }
}
