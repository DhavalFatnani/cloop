import { NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { handleTaskError } from "@/lib/api/handle-error";
import { getTaskAttachment, requireUser } from "@/lib/tasks";

type RouteContext = {
  params: Promise<{ taskId: string; attachmentId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { taskId, attachmentId } = await context.params;
    const attachment = await getTaskAttachment(user.id, taskId, attachmentId);

    if (attachment.kind !== "file" || !attachment.blobPathname) {
      return NextResponse.json({ error: "Not a file attachment" }, { status: 404 });
    }

    const blobAccess =
      process.env.BLOB_ACCESS === "public" ? "public" : "private";

    const result = await get(attachment.blobPathname, { access: blobAccess });
    if (!result) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const fileName = attachment.fileName ?? "download";
    const encodedName = encodeURIComponent(fileName);

    return new Response(result.stream, {
      headers: {
        "Content-Type": attachment.mimeType ?? "application/octet-stream",
        "Content-Disposition": `inline; filename="${fileName}"; filename*=UTF-8''${encodedName}`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    return handleTaskError(error);
  }
}
