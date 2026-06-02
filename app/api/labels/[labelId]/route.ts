import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { deleteLabel, requireUser, updateLabel } from "@/lib/tasks";
import { updateLabelSchema } from "@/lib/validations/label";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ labelId: string }> },
) {
  try {
    const user = await requireUser();
    const { labelId } = await context.params;
    const body = updateLabelSchema.parse(await request.json());
    const label = await updateLabel(user.id, labelId, body);
    return NextResponse.json({ label });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ labelId: string }> },
) {
  try {
    const user = await requireUser();
    const { labelId } = await context.params;
    await deleteLabel(user.id, labelId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleTaskError(error);
  }
}
