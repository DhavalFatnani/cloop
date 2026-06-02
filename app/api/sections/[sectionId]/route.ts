import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  deleteSection,
  requireUser,
  updateSection,
} from "@/lib/tasks";
import { updateSectionSchema } from "@/lib/validations/project";

type RouteContext = {
  params: Promise<{ sectionId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { sectionId } = await context.params;
    const body = updateSectionSchema.parse(await request.json());
    const section = await updateSection(user.id, sectionId, body);
    return NextResponse.json({ section });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { sectionId } = await context.params;
    await deleteSection(user.id, sectionId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleTaskError(error);
  }
}
