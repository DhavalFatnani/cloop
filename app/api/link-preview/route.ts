import { NextResponse } from "next/server";
import { fetchLinkPreview } from "@/lib/attachments/link-preview";
import { handleTaskError } from "@/lib/api/handle-error";
import { requireUser } from "@/lib/tasks";
import { linkPreviewRequestSchema } from "@/lib/validations/attachment";

export async function POST(request: Request) {
  try {
    await requireUser();
    const body = linkPreviewRequestSchema.parse(await request.json());
    const preview = await fetchLinkPreview(body.url);
    return NextResponse.json({ preview });
  } catch (error) {
    if (error instanceof Error && error.message.includes("URL")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return handleTaskError(error);
  }
}
