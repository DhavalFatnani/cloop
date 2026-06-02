import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  createSavedFilter,
  listSavedFilters,
  requireUser,
} from "@/lib/tasks";
import { createSavedFilterSchema } from "@/lib/validations/saved-filter";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const workspaceId = new URL(request.url).searchParams.get("workspaceId");

    if (!workspaceId) {
      return NextResponse.json(
        { error: "workspaceId is required" },
        { status: 400 },
      );
    }

    const filters = await listSavedFilters(user.id, workspaceId);
    return NextResponse.json({ filters });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createSavedFilterSchema.parse(await request.json());
    const filter = await createSavedFilter(user.id, body);
    return NextResponse.json({ filter }, { status: 201 });
  } catch (error) {
    return handleTaskError(error);
  }
}
