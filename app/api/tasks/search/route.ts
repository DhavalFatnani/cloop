import { NextResponse } from "next/server";
import { z } from "zod";
import { handleTaskError } from "@/lib/api/handle-error";
import { requireUser, searchTasks } from "@/lib/tasks";

const searchQuerySchema = z.object({
  workspaceId: z.string().uuid(),
  q: z.string().trim().min(1).max(200),
});

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = searchQuerySchema.parse(params);
    const tasks = await searchTasks(user.id, query.workspaceId, query.q);
    return NextResponse.json({ tasks, query: query.q });
  } catch (error) {
    return handleTaskError(error);
  }
}
