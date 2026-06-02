import { NextResponse } from "next/server";
import { parseTaskInput } from "@/lib/ai/parse-task";
import { handleTaskError } from "@/lib/api/handle-error";
import { listLabels, listProjects, requireUser } from "@/lib/tasks";
import { parseTaskRequestSchema } from "@/lib/validations/parse-task";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = parseTaskRequestSchema.parse(await request.json());

    const [projects, labels] = await Promise.all([
      listProjects(user.id, body.workspaceId),
      listLabels(user.id, body.workspaceId),
    ]);

    const parsed = await parseTaskInput(body.input, { projects, labels });
    return NextResponse.json({ parsed });
  } catch (error) {
    return handleTaskError(error);
  }
}
