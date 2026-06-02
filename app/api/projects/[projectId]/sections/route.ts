import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  createSection,
  listSections,
  requireUser,
} from "@/lib/tasks";
import { createSectionSchema } from "@/lib/validations/project";

type RouteContext = {
  params: Promise<{ projectId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { projectId } = await context.params;
    const sections = await listSections(user.id, projectId);
    return NextResponse.json({ sections });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { projectId } = await context.params;
    const body = createSectionSchema.parse(await request.json());
    const section = await createSection(user.id, projectId, body);
    return NextResponse.json({ section }, { status: 201 });
  } catch (error) {
    return handleTaskError(error);
  }
}
