"use client";

import { forwardRef, useImperativeHandle, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  DndContext,
  type DragEndEvent,
  type DragStartEvent,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FolderPlusIcon,
  GripVerticalIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { isOptimisticId } from "@/lib/offline/mutation-queue";
import { ProjectFormDialog } from "@/components/app/project-form-dialog";
import { ProjectIcon } from "@/components/app/project-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useProjects } from "@/hooks/use-projects";
import { useWorkspaces } from "@/hooks/use-workspaces";
import type { ProjectTreeNode } from "@/lib/project-tree";
import type {
  ProjectColor,
  ProjectIcon as ProjectIconName,
} from "@/lib/validations/project";
import { cn } from "@/lib/utils";

type DialogState =
  | { type: "create"; parentProjectId?: string | null }
  | { type: "rename"; project: ProjectTreeNode }
  | null;

export type ProjectTreeHandle = {
  openCreate: () => void;
};

function findSiblingGroup(
  tree: ProjectTreeNode[],
  projectId: string,
): { parentId: string | null; nodes: ProjectTreeNode[] } | null {
  function walk(
    nodes: ProjectTreeNode[],
    parentId: string | null,
  ): { parentId: string | null; nodes: ProjectTreeNode[] } | null {
    if (nodes.some((node) => node.id === projectId)) {
      return { parentId, nodes };
    }

    for (const node of nodes) {
      const found = walk(node.children, node.id);
      if (found) return found;
    }

    return null;
  }

  return walk(tree, null);
}

function findProjectInTree(
  tree: ProjectTreeNode[],
  projectId: string,
): ProjectTreeNode | null {
  for (const node of tree) {
    if (node.id === projectId) return node;
    const child = findProjectInTree(node.children, projectId);
    if (child) return child;
  }
  return null;
}

function ProjectDragOverlay({ project }: { project: ProjectTreeNode }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-surface px-2 py-1.5 text-small shadow-drag">
      <ProjectIcon icon={project.icon} color={project.color} className="size-4" />
      <span className="truncate font-medium text-ink">{project.name}</span>
    </div>
  );
}

function SortableProjectRow({
  project,
  depth,
  expanded,
  onToggle,
  onMenu,
  isActive,
  subContent,
}: {
  project: ProjectTreeNode;
  depth: number;
  expanded: boolean;
  onToggle: () => void;
  onMenu: (action: string) => void;
  isActive: boolean;
  subContent?: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: project.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const hasChildren = project.children.length > 0;

  return (
    <SidebarMenuItem
      ref={setNodeRef}
      style={style}
      className={cn(isDragging && "opacity-40")}
    >
      <div className="flex w-full min-w-0 items-center pr-6">
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`Drag to reorder ${project.name}`}
          className="inline-flex size-5 shrink-0 cursor-grab items-center justify-center text-ink-muted opacity-0 group-hover/menu-item:opacity-100"
          onClick={(event) => event.preventDefault()}
          {...attributes}
          {...listeners}
        >
          <GripVerticalIcon className="size-3.5" strokeWidth={1.5} />
        </button>
        <SidebarMenuButton
          isActive={isActive}
          render={<Link href={`/projects/${project.id}`} prefetch={false} />}
          tooltip={project.name}
          size="sm"
          className="min-w-0 flex-1"
        >
          <button
            type="button"
            className={cn(
              "inline-flex size-4 shrink-0 items-center justify-center rounded-sm",
              hasChildren || depth === 0
                ? "opacity-100"
                : "pointer-events-none opacity-0",
            )}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              if (hasChildren) onToggle();
            }}
            aria-label={expanded ? "Collapse" : "Expand"}
          >
            {hasChildren ? (
              expanded ? (
                <ChevronDownIcon className="size-3.5" strokeWidth={1.5} />
              ) : (
                <ChevronRightIcon className="size-3.5" strokeWidth={1.5} />
              )
            ) : (
              <span className="size-3.5" />
            )}
          </button>
          <ProjectIcon icon={project.icon} color={project.color} />
          <span className={cn("truncate", depth > 0 && "text-small")}>
            {project.name}
          </span>
        </SidebarMenuButton>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuAction showOnHover aria-label={`${project.name} actions`} />
          }
        >
          <MoreHorizontalIcon className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="right">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => onMenu("rename")}>
              <PencilIcon className="size-4" />
              Rename
            </DropdownMenuItem>
            {depth === 0 && (
              <DropdownMenuItem onClick={() => onMenu("subproject")}>
                <FolderPlusIcon className="size-4" />
                Add sub-project
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => onMenu("archive")}>
              <ArchiveIcon className="size-4" />
              Archive
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onMenu("delete")}
            >
              <Trash2Icon className="size-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {subContent}
    </SidebarMenuItem>
  );
}

function SortableSubProjectRow({
  project,
  onMenu,
  isActive,
}: {
  project: ProjectTreeNode;
  onMenu: (action: string) => void;
  isActive: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: project.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <SidebarMenuSubItem
      ref={setNodeRef}
      style={style}
      className={cn(isDragging && "opacity-40")}
    >
      <div className="flex w-full min-w-0 items-center pr-6">
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`Drag to reorder ${project.name}`}
          className="inline-flex size-5 shrink-0 cursor-grab items-center justify-center text-ink-muted opacity-0 group-hover/menu-sub-item:opacity-100"
          onClick={(event) => event.preventDefault()}
          {...attributes}
          {...listeners}
        >
          <GripVerticalIcon className="size-3.5" strokeWidth={1.5} />
        </button>
        <SidebarMenuSubButton
          isActive={isActive}
          render={<Link href={`/projects/${project.id}`} prefetch={false} />}
          size="sm"
          className="min-w-0 flex-1"
        >
          <ProjectIcon
            icon={project.icon}
            color={project.color}
            className="size-4"
          />
          <span className="truncate">{project.name}</span>
        </SidebarMenuSubButton>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuAction
              showOnHover
              aria-label={`${project.name} actions`}
              className="top-1 right-0"
            />
          }
        >
          <MoreHorizontalIcon className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="right">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => onMenu("rename")}>
              <PencilIcon className="size-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onMenu("archive")}>
              <ArchiveIcon className="size-4" />
              Archive
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onMenu("delete")}
            >
              <Trash2Icon className="size-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuSubItem>
  );
}

function ArchivedProjectRow({
  project,
  depth,
  onMenu,
  isActive,
  subContent,
}: {
  project: ProjectTreeNode;
  depth: number;
  onMenu: (action: string) => void;
  isActive: boolean;
  subContent?: React.ReactNode;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        render={<Link href={`/projects/${project.id}`} prefetch={false} />}
        tooltip={project.name}
        size="sm"
        className="opacity-70"
      >
        <span className="size-4 shrink-0" />
        <ProjectIcon icon={project.icon} color={project.color} />
        <span className={cn("truncate", depth > 0 && "text-small")}>
          {project.name}
        </span>
      </SidebarMenuButton>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuAction
              showOnHover
              aria-label={`${project.name} actions`}
            />
          }
        >
          <MoreHorizontalIcon className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="right">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => onMenu("unarchive")}>
              <ArchiveRestoreIcon className="size-4" />
              Unarchive
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onMenu("delete")}
            >
              <Trash2Icon className="size-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {subContent}
    </SidebarMenuItem>
  );
}

function ArchivedProjectsSection({
  nodes,
  expanded,
  onToggle,
  onMenu,
  pathname,
}: {
  nodes: ProjectTreeNode[];
  expanded: boolean;
  onToggle: () => void;
  onMenu: (project: ProjectTreeNode, action: string) => void;
  pathname: string;
}) {
  if (nodes.length === 0) return null;

  const count = nodes.reduce(
    (total, project) => total + 1 + project.children.length,
    0,
  );

  return (
    <div className="mt-2 border-t border-border pt-2">
      <button
        type="button"
        className="flex w-full items-center gap-1.5 px-3 py-1.5 text-caption text-ink-muted transition-colors hover:text-ink"
        onClick={onToggle}
      >
        {expanded ? (
          <ChevronDownIcon className="size-3.5" strokeWidth={1.5} />
        ) : (
          <ChevronRightIcon className="size-3.5" strokeWidth={1.5} />
        )}
        Archived
        <span className="opacity-70">({count})</span>
      </button>
      {expanded && (
        <SidebarMenu className="gap-0.5">
          {nodes.map((project) => (
            <ArchivedProjectRow
              key={project.id}
              project={project}
              depth={0}
              onMenu={(action) => onMenu(project, action)}
              isActive={pathname === `/projects/${project.id}`}
              subContent={
                project.children.length > 0 ? (
                  <SidebarMenuSub>
                    {project.children.map((child) => (
                      <SidebarMenuSubItem key={child.id}>
                        <SidebarMenuSubButton
                          isActive={pathname === `/projects/${child.id}`}
                          render={
                            <Link href={`/projects/${child.id}`} prefetch={false} />
                          }
                          size="sm"
                          className="opacity-70"
                        >
                          <ProjectIcon
                            icon={child.icon}
                            color={child.color}
                            className="size-4"
                          />
                          <span>{child.name}</span>
                        </SidebarMenuSubButton>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <SidebarMenuAction
                                showOnHover
                                aria-label={`${child.name} actions`}
                                className="top-1 right-0"
                              />
                            }
                          >
                            <MoreHorizontalIcon className="size-3.5" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" side="right">
                            <DropdownMenuGroup>
                              <DropdownMenuItem
                                onClick={() => onMenu(child, "unarchive")}
                              >
                                <ArchiveRestoreIcon className="size-4" />
                                Unarchive
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => onMenu(child, "delete")}
                              >
                                <Trash2Icon className="size-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                ) : null
              }
            />
          ))}
        </SidebarMenu>
      )}
    </div>
  );
}

function ProjectList({
  nodes,
  depth,
  expandedIds,
  toggleExpanded,
  pathname,
  onMenu,
}: {
  nodes: ProjectTreeNode[];
  depth: number;
  expandedIds: Set<string>;
  toggleExpanded: (id: string) => void;
  pathname: string;
  onMenu: (project: ProjectTreeNode, action: string) => void;
}) {
  return (
    <SortableContext
      items={nodes.map((node) => node.id)}
      strategy={verticalListSortingStrategy}
    >
      {depth === 0 ? (
        <SidebarMenu className="gap-0.5">
          {nodes.map((project) => {
            const isActive = pathname === `/projects/${project.id}`;
            const expanded = expandedIds.has(project.id);

            return (
              <SortableProjectRow
                key={project.id}
                project={project}
                depth={depth}
                expanded={expanded}
                onToggle={() => toggleExpanded(project.id)}
                onMenu={(action) => onMenu(project, action)}
                isActive={isActive}
                subContent={
                  expanded && project.children.length > 0 ? (
                    <SidebarMenuSub>
                      <ProjectList
                        nodes={project.children}
                        depth={depth + 1}
                        expandedIds={expandedIds}
                        toggleExpanded={toggleExpanded}
                        pathname={pathname}
                        onMenu={onMenu}
                      />
                    </SidebarMenuSub>
                  ) : null
                }
              />
            );
          })}
        </SidebarMenu>
      ) : (
        <>
          {nodes.map((project) => {
            const isActive = pathname === `/projects/${project.id}`;
            return (
              <SortableSubProjectRow
                key={project.id}
                project={project}
                onMenu={(action) => onMenu(project, action)}
                isActive={isActive}
              />
            );
          })}
        </>
      )}
    </SortableContext>
  );
}

export const ProjectTree = forwardRef<ProjectTreeHandle>(
  function ProjectTree(_props, ref) {
    const pathname = usePathname();
    const router = useRouter();
    const { activeWorkspaceId } = useWorkspaces();
    const {
      tree,
      archivedTree,
      isLoading,
      createProject,
      updateProject,
      deleteProject,
      reorderProjects,
    } = useProjects();

    const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
    const [archivedExpanded, setArchivedExpanded] = useState(false);
    const [dialog, setDialog] = useState<DialogState>(null);
    const [activeProject, setActiveProject] = useState<ProjectTreeNode | null>(
      null,
    );

    const workspaceId = activeWorkspaceId ?? "";

    const sensors = useSensors(
      useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
      useSensor(KeyboardSensor, {
        coordinateGetter: sortableKeyboardCoordinates,
      }),
    );

    useImperativeHandle(ref, () => ({
      openCreate: () => setDialog({ type: "create" }),
    }));

    function toggleExpanded(id: string) {
      setExpandedIds((current) => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    }

    async function handleReorder(
      parentId: string | null,
      items: ProjectTreeNode[],
    ) {
      if (!workspaceId) return;
      try {
        await reorderProjects({
          workspaceId,
          items: items.map((item, index) => ({
            id: item.id,
            position: index,
            parentProjectId: parentId,
          })),
        });
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to reorder projects",
        );
      }
    }

    function handleDragStart(event: DragStartEvent) {
      setActiveProject(
        findProjectInTree(tree, String(event.active.id)) ?? null,
      );
    }

    async function handleDragEnd(event: DragEndEvent) {
      setActiveProject(null);

      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const activeGroup = findSiblingGroup(tree, String(active.id));
      const overGroup = findSiblingGroup(tree, String(over.id));
      if (!activeGroup || !overGroup) return;
      if (activeGroup.parentId !== overGroup.parentId) return;

      const oldIndex = activeGroup.nodes.findIndex(
        (node) => node.id === active.id,
      );
      const newIndex = activeGroup.nodes.findIndex(
        (node) => node.id === over.id,
      );
      if (oldIndex < 0 || newIndex < 0) return;

      await handleReorder(
        activeGroup.parentId,
        arrayMove(activeGroup.nodes, oldIndex, newIndex),
      );
    }

    async function handleMenu(project: ProjectTreeNode, action: string) {
      try {
        if (action === "rename") {
          setDialog({ type: "rename", project });
          return;
        }
        if (action === "subproject") {
          setDialog({ type: "create", parentProjectId: project.id });
          setExpandedIds((current) => new Set(current).add(project.id));
          return;
        }
        if (action === "archive") {
          await updateProject({
            id: project.id,
            input: { isArchived: true },
          });
          toast.success(`Archived ${project.name}`);
          if (pathname === `/projects/${project.id}`) {
            router.push("/inbox");
          }
          return;
        }
        if (action === "delete") {
          await deleteProject(project.id);
          toast.success(`Deleted ${project.name}`);
          if (pathname === `/projects/${project.id}`) {
            router.push("/inbox");
          }
        }
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Action failed",
        );
      }
    }

    async function handleArchivedMenu(project: ProjectTreeNode, action: string) {
      try {
        if (action === "unarchive") {
          await updateProject({
            id: project.id,
            input: { isArchived: false },
          });
          toast.success(`Restored ${project.name}`);
          return;
        }
        if (action === "delete") {
          await deleteProject(project.id);
          toast.success(`Deleted ${project.name}`);
          if (pathname === `/projects/${project.id}`) {
            router.push("/inbox");
          }
        }
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Action failed",
        );
      }
    }

    const dialogProps = useMemo(() => {
      if (!dialog) return null;
      if (dialog.type === "create") {
        return {
          title: dialog.parentProjectId ? "New sub-project" : "New project",
          submitLabel: "Create",
          initialName: "",
          onSubmit: async (values: {
            name: string;
            icon: ProjectIconName;
            color: ProjectColor;
          }) => {
            const project = await createProject({
              workspaceId,
              name: values.name,
              icon: values.icon,
              color: values.color,
              parentProjectId: dialog.parentProjectId ?? null,
            });
            if (isOptimisticId(project.id)) {
              toast.message(
                `Created "${values.name}" offline — will sync when you reconnect`,
              );
            }
            router.push(`/projects/${project.id}`);
          },
        };
      }
      return {
        title: "Rename project",
        submitLabel: "Save",
        initialName: dialog.project.name,
        initialIcon: dialog.project.icon,
        initialColor: dialog.project.color,
        onSubmit: async (values: {
          name: string;
          icon: ProjectIconName;
          color: ProjectColor;
        }) => {
          await updateProject({
            id: dialog.project.id,
            input: values,
          });
        },
      };
    }, [dialog, workspaceId, createProject, updateProject, router]);

    if (isLoading) {
      return <Skeleton className="mx-2 h-8 w-[calc(100%-1rem)]" />;
    }

    const archivedSection = (
      <ArchivedProjectsSection
        nodes={archivedTree}
        expanded={archivedExpanded}
        onToggle={() => setArchivedExpanded((current) => !current)}
        onMenu={handleArchivedMenu}
        pathname={pathname}
      />
    );

    const formDialog = dialogProps ? (
      <ProjectFormDialog
        open={!!dialog}
        onOpenChange={(open) => !open && setDialog(null)}
        {...dialogProps}
      />
    ) : null;

    if (tree.length === 0) {
      return (
        <>
          <p className="px-3 py-2 text-caption text-ink-muted">No projects yet</p>
          {archivedSection}
          {formDialog}
        </>
      );
    }

    return (
      <>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <ProjectList
            nodes={tree}
            depth={0}
            expandedIds={expandedIds}
            toggleExpanded={toggleExpanded}
            pathname={pathname}
            onMenu={handleMenu}
          />
          <DragOverlay dropAnimation={null}>
            {activeProject ? (
              <ProjectDragOverlay project={activeProject} />
            ) : null}
          </DragOverlay>
        </DndContext>
        {archivedSection}
        {formDialog}
      </>
    );
  },
);
