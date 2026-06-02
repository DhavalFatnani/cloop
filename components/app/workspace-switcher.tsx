"use client";

import { useState } from "react";
import {
  CheckIcon,
  ChevronsUpDownIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { cn } from "@/lib/utils";

type DialogMode = "create" | "rename" | "delete" | null;

export function WorkspaceSwitcher() {
  const {
    workspaces,
    activeWorkspace,
    activeWorkspaceId,
    setActiveWorkspaceId,
    isLoading,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    isCreating,
    isUpdating,
    isDeleting,
  } = useWorkspaces();

  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  function openCreate() {
    setName("");
    setError(null);
    setDialogMode("create");
  }

  function openRename() {
    if (!activeWorkspace) return;
    setName(activeWorkspace.name);
    setError(null);
    setDialogMode("rename");
  }

  function openDelete() {
    setError(null);
    setDialogMode("delete");
  }

  async function handleCreate() {
    try {
      setError(null);
      await createWorkspace(name.trim());
      setDialogMode(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create workspace");
    }
  }

  async function handleRename() {
    if (!activeWorkspace) return;
    try {
      setError(null);
      await updateWorkspace({ id: activeWorkspace.id, name: name.trim() });
      setDialogMode(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rename workspace");
    }
  }

  async function handleDelete() {
    if (!activeWorkspace) return;
    try {
      setError(null);
      await deleteWorkspace(activeWorkspace.id);
      setDialogMode(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete workspace");
    }
  }

  if (isLoading) {
    return <Skeleton className="h-9 w-full" />;
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              className="w-full justify-between font-normal"
            />
          }
        >
          <span className="truncate">
            {activeWorkspace?.name ?? "Select workspace"}
          </span>
          <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            {workspaces.map((workspace) => (
              <DropdownMenuItem
                key={workspace.id}
                onClick={() => setActiveWorkspaceId(workspace.id)}
              >
                <CheckIcon
                  className={cn(
                    "size-4",
                    workspace.id === activeWorkspaceId
                      ? "opacity-100"
                      : "opacity-0",
                  )}
                />
                <span className="truncate">{workspace.name}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={openCreate}>
              <PlusIcon className="size-4" />
              Create workspace
            </DropdownMenuItem>
            {activeWorkspace && (
              <>
                <DropdownMenuItem onClick={openRename}>
                  <PencilIcon className="size-4" />
                  Rename workspace
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={openDelete}
                  disabled={workspaces.length <= 1}
                >
                  <Trash2Icon className="size-4" />
                  Delete workspace
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={dialogMode === "create" || dialogMode === "rename"}
        onOpenChange={(open) => !open && setDialogMode(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialogMode === "create" ? "Create workspace" : "Rename workspace"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="workspace-name">Name</Label>
            <Input
              id="workspace-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Workspace name"
              autoFocus
            />
            {error && (
              <p className="text-destructive text-sm">{error}</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogMode(null)}>
              Cancel
            </Button>
            <Button
              disabled={
                !name.trim() ||
                (dialogMode === "create" ? isCreating : isUpdating)
              }
              onClick={dialogMode === "create" ? handleCreate : handleRename}
            >
              {dialogMode === "create" ? "Create" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialogMode === "delete"}
        onOpenChange={(open) => !open && setDialogMode(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete workspace</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm">
            Delete &ldquo;{activeWorkspace?.name}&rdquo; and all of its tasks?
            This cannot be undone.
          </p>
          {error && <p className="text-destructive text-sm">{error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogMode(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDelete}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
