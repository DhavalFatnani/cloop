"use client";

import { AppBootstrapGate } from "@/components/app/app-bootstrap-gate";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { SparklesIcon, CircleHelpIcon, TargetIcon } from "lucide-react";
import { useGlobalShortcuts } from "@/hooks/use-global-shortcuts";
import { useVimNavigation } from "@/hooks/use-vim-navigation";
import { openKeyboardShortcutsDialog } from "@/stores/shortcuts-dialog-store";
import { openQuickAdd } from "@/stores/quick-add-store";
import { AppSidebar } from "@/components/app/app-sidebar";
import { FirstRunOverlay } from "@/components/onboarding/first-run-overlay";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useAssistantStore } from "@/stores/assistant-store";
import { openFocusSetup } from "@/stores/focus-mode-store";
import { useWorkspaces } from "@/hooks/use-workspaces";
import {
  fetchOpenTasks,
  openTasksQueryKey,
} from "@/lib/tasks/api-client";

// Heavy, mostly-idle surfaces are split into their own chunks (off the initial
// bundle) and loaded client-side. Each already renders null until its store
// opens it, so this only affects when the code is fetched, not behaviour.
const FocusModeOverlay = dynamic(
  () =>
    import("@/components/focus/focus-mode-overlay").then(
      (mod) => mod.FocusModeOverlay,
    ),
  { ssr: false },
);

const QuickAddDialog = dynamic(
  () => import("@/components/app/quick-add-dialog").then((m) => m.QuickAddDialog),
  { ssr: false },
);

const CommandMenu = dynamic(
  () => import("@/components/app/command-menu").then((m) => m.CommandMenu),
  { ssr: false },
);

const TaskDetailSheet = dynamic(
  () => import("@/components/tasks/task-detail-sheet").then((m) => m.TaskDetailSheet),
  { ssr: false },
);

const AssistantPanel = dynamic(
  () => import("@/components/app/assistant-panel").then((m) => m.AssistantPanel),
  { ssr: false },
);

const KeyboardShortcutsDialog = dynamic(
  () =>
    import("@/components/app/keyboard-shortcuts-dialog").then(
      (m) => m.KeyboardShortcutsDialog,
    ),
  { ssr: false },
);

const PerfOverlay = dynamic(
  () => import("@/components/dev/perf-overlay").then((m) => m.PerfOverlay),
  { ssr: false },
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const openAssistant = useAssistantStore((state) => state.openAssistant);
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useWorkspaces();
  useGlobalShortcuts();
  useVimNavigation();

  function handleOpenFocusSetup() {
    if (activeWorkspaceId) {
      void queryClient.prefetchQuery({
        queryKey: openTasksQueryKey(activeWorkspaceId),
        queryFn: () => fetchOpenTasks(activeWorkspaceId),
      });
    }
    openFocusSetup();
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() === "a" &&
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey
      ) {
        event.preventDefault();
        openAssistant();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [openAssistant]);

  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-small focus:text-ink focus:shadow-popover focus:ring-2 focus:ring-accent/40 focus:outline-none"
      >
        Skip to content
      </a>
      <AppSidebar />
      <SidebarInset className="bg-paper">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="mr-1 h-4!" />
          <div className="ml-auto flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="hidden sm:flex"
              onClick={handleOpenFocusSetup}
            >
              <TargetIcon className="size-4" strokeWidth={1.5} />
              Focus
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="hidden sm:flex"
              onClick={openAssistant}
            >
              <SparklesIcon className="size-4" strokeWidth={1.5} />
              Assistant
              <Kbd>⌘⇧A</Kbd>
            </Button>
            <button
              type="button"
              className="hidden items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1 text-caption text-ink-muted transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none sm:flex"
              onClick={openQuickAdd}
            >
              Quick add
              <Kbd>⌘K</Kbd>
            </button>
            <ThemeToggle />
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (Shift+/)"
              onClick={openKeyboardShortcutsDialog}
            >
              <CircleHelpIcon className="size-4" strokeWidth={1.5} />
            </Button>
          </div>
        </header>
        <main id="main-content" className="flex flex-1 flex-col p-6">
          <AppBootstrapGate>{children}</AppBootstrapGate>
        </main>
      </SidebarInset>
      <FirstRunOverlay />
      <QuickAddDialog />
      <CommandMenu />
      <TaskDetailSheet />
      <FocusModeOverlay />
      <AssistantPanel />
      <PerfOverlay />
      <KeyboardShortcutsDialog />
    </SidebarProvider>
  );
}
