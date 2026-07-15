import type { Section } from "@/lib/db";
import type { Project } from "@/lib/db";
import type { Label } from "@/lib/db";
import type { SavedFilter } from "@/lib/db";
import type { Reminder } from "@/lib/db";
import type { TaskAttachment } from "@/lib/db";
import type { Workspace } from "@/lib/db";

export function serializeSection(section: Section) {
  return {
    id: section.id,
    projectId: section.projectId,
    name: section.name,
    position: section.position,
    createdAt: section.createdAt.toISOString(),
  };
}

export function serializeProject(project: Project) {
  return {
    id: project.id,
    workspaceId: project.workspaceId,
    name: project.name,
    parentProjectId: project.parentProjectId,
    icon: project.icon,
    color: project.color,
    defaultView: project.defaultView,
    position: project.position,
    isArchived: project.isArchived,
    createdAt: project.createdAt.toISOString(),
  };
}

export function serializeLabel(label: Label) {
  return {
    id: label.id,
    name: label.name,
    color: label.color,
  };
}

export function serializeWorkspace(workspace: Workspace) {
  return {
    id: workspace.id,
    name: workspace.name,
    isDefault: workspace.isDefault,
    position: workspace.position,
  };
}

export function serializeSavedFilter(filter: SavedFilter) {
  return {
    id: filter.id,
    name: filter.name,
    position: filter.position,
    query: filter.query,
  };
}

export function serializeReminder(reminder: Reminder) {
  return {
    id: reminder.id,
    taskId: reminder.taskId,
    remindAt: reminder.remindAt?.toISOString() ?? null,
    relativeOffsetMinutes: reminder.relativeOffsetMinutes,
    createdAt: reminder.createdAt.toISOString(),
  };
}

export function serializeAttachment(attachment: TaskAttachment) {
  return {
    id: attachment.id,
    taskId: attachment.taskId,
    kind: attachment.kind,
    fileName: attachment.fileName,
    mimeType: attachment.mimeType,
    sizeBytes: attachment.sizeBytes,
    url: attachment.url,
    previewTitle: attachment.previewTitle,
    previewDescription: attachment.previewDescription,
    previewImageUrl: attachment.previewImageUrl,
    previewSiteName: attachment.previewSiteName,
    position: attachment.position,
    createdAt: attachment.createdAt.toISOString(),
  };
}
