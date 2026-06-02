import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  deleteSavedFilter,
  requireUser,
  updateSavedFilter,
} from "@/lib/tasks";
import { updateSavedFilterSchema } from "@/lib/validations/saved-filter";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ filterId: string }> },
) {
  try {
    const user = await requireUser();
    const { filterId } = await context.params;
    const body = updateSavedFilterSchema.parse(await request.json());
    const filter = await updateSavedFilter(user.id, filterId, body);
    return NextResponse.json({ filter });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ filterId: string }> },
) {
  try {
    const user = await requireUser();
    const { filterId } = await context.params;
    await deleteSavedFilter(user.id, filterId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleTaskError(error);
  }
}
