import type { Project } from "@/lib/db";
import type { CreateProjectInput } from "@/lib/validations/project";

export function buildOptimisticProject(
  input: CreateProjectInput,
  clientId: string,
  position = 0,
): Project {
  return {
    id: clientId,
    workspaceId: input.workspaceId,
    parentProjectId: input.parentProjectId ?? null,
    name: input.name,
    icon: input.icon ?? "folder",
    color: input.color ?? "teal",
    defaultView: "list",
    position,
    isArchived: false,
    createdAt: new Date(),
  };
}
