"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDaysIcon,
  CalendarIcon,
  CheckCircle2Icon,
  CircleIcon,
  HistoryIcon,
  InboxIcon,
  LightbulbIcon,
  Loader2Icon,
  MoonIcon,
  PlusIcon,
  SettingsIcon,
  SearchIcon,
  SparklesIcon,
  TargetIcon,
  SunIcon,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Kbd } from "@/components/ui/kbd";
import { useCommandTaskSearch } from "@/hooks/use-command-task-search";
import { useProjects } from "@/hooks/use-projects";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { useTheme } from "next-themes";
import { getRecentEntries, recordRecentRoute, recordRecentTask } from "@/lib/command/recent";
import { formatDueDate } from "@/lib/task-ui";
import { getProjectIcon } from "@/lib/project-ui";
import { useAssistantStore } from "@/stores/assistant-store";
import { openKeyboardShortcutsDialog } from "@/stores/shortcuts-dialog-store";
import { useTaskDetailStore } from "@/stores/task-detail-store";
import { openFocusFromTask, openFocusSetup } from "@/stores/focus-mode-store";
import { openQuickAdd } from "@/stores/quick-add-store";
import type { RecentEntry } from "@/lib/command/recent";

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [recents, setRecents] = useState<RecentEntry[]>([]);
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();
  const { tree } = useProjects();
  const { activeWorkspaceId } = useWorkspaces();
  const openAssistant = useAssistantStore((state) => state.openAssistant);
  const openAssistantWithPrompt = useAssistantStore(
    (state) => state.openAssistantWithPrompt,
  );
  const openTask = useTaskDetailStore((state) => state.openTask);
  const detailTaskId = useTaskDetailStore((state) => state.taskId);

  const trimmed = search.trim();
  const { data: taskResults = [], isFetching: isSearching } =
    useCommandTaskSearch(activeWorkspaceId, trimmed, open);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key === "k" &&
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey
      ) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setRecents(getRecentEntries());
    }
  }, [open]);

  function run(action: () => void) {
    action();
    setOpen(false);
    setSearch("");
  }

  function goRoute(href: string, label: string) {
    recordRecentRoute(href, label);
    router.push(href);
  }

  function openTaskFromPalette(taskId: string, title: string) {
    recordRecentTask({ id: taskId, title });
    openTask(taskId);
  }

  const recentTasks = recents.filter((entry) => entry.type === "task");
  const recentRoutes = recents.filter((entry) => entry.type === "route");

  return (
    <CommandDialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setSearch("");
      }}
    >
      <CommandInput
        placeholder="Search tasks, projects, actions…"
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {trimmed.length === 1 && (
          <CommandGroup heading="Tasks">
            <CommandItem disabled value="search-hint">
              Keep typing to search…
            </CommandItem>
          </CommandGroup>
        )}

        {trimmed.length >= 2 && (
          <>
            <CommandGroup heading="Tasks">
              {isSearching ? (
                <CommandItem disabled value="search-loading">
                  <Loader2Icon className="size-4 animate-spin" />
                  Searching…
                </CommandItem>
              ) : taskResults.length === 0 ? (
                <CommandItem disabled value="search-empty">
                  No tasks match &ldquo;{trimmed}&rdquo;
                </CommandItem>
              ) : (
                taskResults.slice(0, 12).map((task) => {
                  const due = formatDueDate(task.dueDate, task.dueHasTime);
                  return (
                    <CommandItem
                      key={task.id}
                      value={`task ${task.title} ${task.id}`}
                      onSelect={() =>
                        run(() => openTaskFromPalette(task.id, task.title))
                      }
                    >
                      {task.isCompleted ? (
                        <CheckCircle2Icon className="size-4 text-accent" />
                      ) : (
                        <CircleIcon className="size-4 text-ink-muted" />
                      )}
                      <span className="truncate">{task.title}</span>
                      {due ? (
                        <span className="ml-auto text-caption text-ink-muted">
                          {due}
                        </span>
                      ) : null}
                    </CommandItem>
                  );
                })
              )}
              <CommandItem
                value={`search-all ${trimmed}`}
                onSelect={() =>
                  run(() =>
                    goRoute(
                      `/search?q=${encodeURIComponent(trimmed)}`,
                      `Search: ${trimmed}`,
                    ),
                  )
                }
              >
                <SearchIcon className="size-4" strokeWidth={1.5} />
                View all results for &ldquo;{trimmed}&rdquo;
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {trimmed.length === 0 && recentTasks.length > 0 && (
          <>
            <CommandGroup heading="Recent tasks">
              {recentTasks.slice(0, 5).map((entry) => (
                <CommandItem
                  key={entry.id}
                  value={`recent-task ${entry.title} ${entry.id}`}
                  onSelect={() =>
                    run(() => openTaskFromPalette(entry.id, entry.title))
                  }
                >
                  <HistoryIcon className="size-4 text-ink-muted" />
                  <span className="truncate">{entry.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {trimmed.length === 0 && recentRoutes.length > 0 && (
          <>
            <CommandGroup heading="Recent places">
              {recentRoutes.slice(0, 4).map((entry) => (
                <CommandItem
                  key={entry.href}
                  value={`recent-route ${entry.label} ${entry.href}`}
                  onSelect={() => run(() => goRoute(entry.href, entry.label))}
                >
                  <HistoryIcon className="size-4 text-ink-muted" />
                  {entry.label}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Actions">
          <CommandItem
            value="what should i do now ai suggest priority"
            onSelect={() =>
              run(() =>
                openAssistantWithPrompt(
                  "What should I do now? Consider my open tasks, deadlines, energy, and available time. Suggest 1–3 concrete next actions.",
                ),
              )
            }
          >
            <LightbulbIcon className="size-4" strokeWidth={1.5} />
            What should I do now?
          </CommandItem>
          <CommandItem
            value="quick add new task"
            onSelect={() => run(openQuickAdd)}
          >
            <PlusIcon className="size-4" />
            Quick add task
            <span className="ml-auto flex gap-1">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
          </CommandItem>
          <CommandItem
            value="start focus session plan tasks"
            onSelect={() => run(openFocusSetup)}
          >
            <TargetIcon className="size-4" strokeWidth={1.5} />
            Start focus session
          </CommandItem>
          <CommandItem
            value="focus history analytics sessions"
            onSelect={() => run(() => router.push("/focus"))}
          >
            <TargetIcon className="size-4" strokeWidth={1.5} />
            Focus history
          </CommandItem>
          {detailTaskId ? (
            <CommandItem
              value="focus on open task single"
              onSelect={() =>
                run(() => openFocusFromTask(detailTaskId, ""))
              }
            >
              <TargetIcon className="size-4" strokeWidth={1.5} />
              Focus on open task
            </CommandItem>
          ) : null}
          <CommandItem
            value="open assistant ai chat"
            onSelect={() => run(openAssistant)}
          >
            <SparklesIcon className="size-4" strokeWidth={1.5} />
            Open assistant
            <Kbd className="ml-auto">⌘⇧A</Kbd>
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />

        <CommandGroup heading="Navigate">
          <CommandItem
            onSelect={() => run(() => goRoute("/inbox", "Inbox"))}
          >
            <InboxIcon className="size-4" />
            Go to Inbox
          </CommandItem>
          <CommandItem
            onSelect={() => run(() => goRoute("/today", "Today"))}
          >
            <CalendarIcon className="size-4" />
            Go to Today
          </CommandItem>
          <CommandItem
            onSelect={() => run(() => goRoute("/upcoming", "Upcoming"))}
          >
            <CalendarDaysIcon className="size-4" />
            Go to Upcoming
          </CommandItem>
          <CommandItem
            onSelect={() => run(() => goRoute("/settings", "Settings"))}
          >
            <SettingsIcon className="size-4" strokeWidth={1.5} />
            Go to Settings
          </CommandItem>
        </CommandGroup>

        {tree.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Projects">
              {tree.flatMap((project) => {
                const ProjectIcon = getProjectIcon(project.icon);
                const items = [
                  <CommandItem
                    key={project.id}
                    onSelect={() =>
                      run(() => goRoute(`/projects/${project.id}`, project.name))
                    }
                  >
                    <ProjectIcon className="size-4" />
                    {project.name}
                  </CommandItem>,
                ];
                for (const child of project.children) {
                  const ChildIcon = getProjectIcon(child.icon);
                  const label = `${project.name} / ${child.name}`;
                  items.push(
                    <CommandItem
                      key={child.id}
                      onSelect={() =>
                        run(() =>
                          goRoute(`/projects/${child.id}`, label),
                        )
                      }
                    >
                      <ChildIcon className="size-4" />
                      {label}
                    </CommandItem>,
                  );
                }
                return items;
              })}
            </CommandGroup>
          </>
        )}

        <CommandSeparator />
        <CommandGroup heading="Appearance">
          <CommandItem
            onSelect={() =>
              run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))
            }
          >
            {resolvedTheme === "dark" ? (
              <SunIcon className="size-4" />
            ) : (
              <MoonIcon className="size-4" />
            )}
            Toggle theme
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Shortcuts">
          <CommandItem
            value="keyboard shortcuts help"
            onSelect={() => run(openKeyboardShortcutsDialog)}
          >
            Keyboard shortcuts
            <span className="ml-auto flex gap-1">
              <Kbd>⇧</Kbd>
              <Kbd>/</Kbd>
            </span>
          </CommandItem>
          <CommandItem disabled>
            Command palette
            <span className="ml-auto flex gap-1">
              <Kbd>⌘</Kbd>
              <Kbd>⇧</Kbd>
              <Kbd>K</Kbd>
            </span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
