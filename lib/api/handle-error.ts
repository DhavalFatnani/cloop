import { NextResponse } from "next/server";
import { z } from "zod";
import { TaskError } from "@/lib/tasks/errors";

export function handleTaskError(error: unknown) {
  if (error instanceof TaskError) {
    const status =
      error.code === "UNAUTHORIZED"
        ? 401
        : error.code === "FORBIDDEN"
          ? 403
          : 404;
    return NextResponse.json({ error: error.message }, { status });
  }

  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  console.error(error);
  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 },
  );
}
