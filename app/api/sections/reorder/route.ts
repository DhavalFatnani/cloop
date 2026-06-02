import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { reorderSections, requireUser } from "@/lib/tasks";
import { reorderSectionsSchema } from "@/lib/validations/project";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = reorderSectionsSchema.parse(await request.json());
    const sections = await reorderSections(user.id, body);
    return NextResponse.json({ sections });
  } catch (error) {
    return handleTaskError(error);
  }
}
