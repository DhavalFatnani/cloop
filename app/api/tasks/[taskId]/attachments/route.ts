import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  createFileAttachment,
  createUrlAttachment,
  listTaskAttachments,
  requireUser,
} from "@/lib/tasks";
import { createUrlAttachmentSchema } from "@/lib/validations/attachment";

type RouteContext = {
  params: Promise<{ taskId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { taskId } = await context.params;
    const attachments = await listTaskAttachments(user.id, taskId);
    return NextResponse.json({ attachments });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { taskId } = await context.params;
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "file is required" }, { status: 400 });
      }

      const attachment = await createFileAttachment(user.id, taskId, file);
      return NextResponse.json({ attachment }, { status: 201 });
    }

    const body = createUrlAttachmentSchema.parse(await request.json());
    const attachment = await createUrlAttachment(user.id, taskId, body.url);
    return NextResponse.json({ attachment }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("File type")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message.includes("exceeds")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message.includes("Vercel Blob")) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    return handleTaskError(error);
  }
}
