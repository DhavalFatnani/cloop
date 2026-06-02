import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { apiTokens, db, type ApiToken } from "@/lib/db";
import { requireWorkspaceAccess } from "@/lib/tasks/context";
import { NotFoundError } from "@/lib/tasks/errors";
import type { CreateMcpTokenInput } from "@/lib/validations/mcp-token";

export type McpSession = {
  tokenId: string;
  userId: string;
  defaultWorkspaceId: string;
};

export type McpTokenSummary = Pick<
  ApiToken,
  "id" | "name" | "defaultWorkspaceId" | "lastUsedAt" | "createdAt"
>;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function generatePlainToken(): string {
  return `cloop_${randomBytes(32).toString("base64url")}`;
}

export async function authenticateMcpToken(
  plainToken: string,
): Promise<McpSession | null> {
  const tokenHash = hashToken(plainToken);
  const [record] = await db
    .select()
    .from(apiTokens)
    .where(eq(apiTokens.tokenHash, tokenHash))
    .limit(1);

  if (!record) return null;

  await db
    .update(apiTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiTokens.id, record.id));

  return {
    tokenId: record.id,
    userId: record.userId,
    defaultWorkspaceId: record.defaultWorkspaceId,
  };
}

export async function listMcpTokens(userId: string): Promise<McpTokenSummary[]> {
  return db
    .select({
      id: apiTokens.id,
      name: apiTokens.name,
      defaultWorkspaceId: apiTokens.defaultWorkspaceId,
      lastUsedAt: apiTokens.lastUsedAt,
      createdAt: apiTokens.createdAt,
    })
    .from(apiTokens)
    .where(eq(apiTokens.userId, userId))
    .orderBy(desc(apiTokens.createdAt));
}

export async function createMcpToken(
  userId: string,
  input: CreateMcpTokenInput,
): Promise<{ token: McpTokenSummary; plainToken: string }> {
  await requireWorkspaceAccess(userId, input.defaultWorkspaceId);

  const plainToken = generatePlainToken();
  const [token] = await db
    .insert(apiTokens)
    .values({
      userId,
      name: input.name,
      tokenHash: hashToken(plainToken),
      defaultWorkspaceId: input.defaultWorkspaceId,
    })
    .returning({
      id: apiTokens.id,
      name: apiTokens.name,
      defaultWorkspaceId: apiTokens.defaultWorkspaceId,
      lastUsedAt: apiTokens.lastUsedAt,
      createdAt: apiTokens.createdAt,
    });

  return { token, plainToken };
}

export async function revokeMcpToken(
  userId: string,
  tokenId: string,
): Promise<void> {
  const [deleted] = await db
    .delete(apiTokens)
    .where(and(eq(apiTokens.id, tokenId), eq(apiTokens.userId, userId)))
    .returning({ id: apiTokens.id });

  if (!deleted) {
    throw new NotFoundError("Token not found");
  }
}
