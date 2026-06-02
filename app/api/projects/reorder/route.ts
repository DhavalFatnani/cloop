import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { reorderProjects, requireUser } from "@/lib/tasks";
import { reorderProjectsSchema } from "@/lib/validations/project";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = reorderProjectsSchema.parse(await request.json());
    const projects = await reorderProjects(user.id, body);
    return NextResponse.json({ projects });
  } catch (error) {
    return handleTaskError(error);
  }
}
