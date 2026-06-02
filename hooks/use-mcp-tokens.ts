"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateMcpTokenInput } from "@/lib/validations/mcp-token";

export type McpTokenRecord = {
  id: string;
  name: string;
  defaultWorkspaceId: string;
  lastUsedAt: string | null;
  createdAt: string;
};

async function fetchMcpTokens(): Promise<McpTokenRecord[]> {
  const response = await fetch("/api/mcp/tokens");
  if (!response.ok) {
    throw new Error("Failed to load MCP tokens");
  }
  const data = (await response.json()) as { tokens: McpTokenRecord[] };
  return data.tokens;
}

export function useMcpTokens() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["mcp-tokens"],
    queryFn: fetchMcpTokens,
  });

  const createMutation = useMutation({
    mutationFn: async (input: CreateMcpTokenInput) => {
      const response = await fetch("/api/mcp/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "Failed to create token");
      }
      return response.json() as Promise<{
        token: McpTokenRecord;
        plainToken: string;
      }>;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["mcp-tokens"] });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (tokenId: string) => {
      const response = await fetch(`/api/mcp/tokens/${tokenId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to revoke token");
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["mcp-tokens"] });
    },
  });

  return {
    tokens: query.data ?? [],
    isLoading: query.isLoading,
    createToken: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    revokeToken: revokeMutation.mutateAsync,
    isRevoking: revokeMutation.isPending,
  };
}
