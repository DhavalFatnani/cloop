"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  BarChart3Icon,
  CalendarDaysIcon,
  CalendarIcon,
  FilterIcon,
  InboxIcon,
  PlusIcon,
  RewindIcon,
  SettingsIcon,
  TagIcon,
  TargetIcon,
} from "lucide-react";
import { UserButton } from "@neondatabase/auth-ui";
import { ProjectTree, type ProjectTreeHandle } from "@/components/app/project-tree";
import { SavedFilterDialog } from "@/components/app/saved-filter-dialog";
import { WorkspaceSwitcher } from "@/components/app/workspace-switcher";
import { useNavPrefetch } from "@/hooks/use-nav-prefetch";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { useWorkspaces } from "@/hooks/use-workspaces";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { spring } from "@/lib/motion";

const navItems = [
  {
    href: "/inbox",
    label: "Inbox",
    icon: InboxIcon,
    prefetch: "inbox" as const,
  },
  {
    href: "/today",
    label: "Today",
    icon: CalendarIcon,
    prefetch: "today" as const,
  },
  {
    href: "/upcoming",
    label: "Upcoming",
    icon: CalendarDaysIcon,
    prefetch: "upcoming" as const,
  },
  {
    href: "/focus",
    label: "Focus",
    icon: TargetIcon,
    prefetch: null,
  },
  {
    href: "/insights",
    label: "Insights",
    icon: BarChart3Icon,
    prefetch: null,
  },
  {
    href: "/rewind",
    label: "Rewind",
    icon: RewindIcon,
    prefetch: null,
  },
  { href: "/labels", label: "Labels", icon: TagIcon, prefetch: null },
];

export function AppSidebar() {
  const pathname = usePathname();
  const projectTreeRef = useRef<ProjectTreeHandle>(null);
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);
  const { activeWorkspaceId } = useWorkspaces();
  const { filters } = useSavedFilters(activeWorkspaceId);
  const { prefetchInbox, prefetchToday, prefetchUpcoming } =
    useNavPrefetch(activeWorkspaceId);

  function prefetchNav(kind: "inbox" | "today" | "upcoming" | null) {
    if (kind === "inbox") prefetchInbox();
    if (kind === "today") prefetchToday();
    if (kind === "upcoming") prefetchUpcoming();
  }

  return (
    <Sidebar className="border-border border-r bg-surface">
      <SidebarHeader className="gap-3 p-3">
        <Link
          href="/"
          aria-label="Cloop home"
          className="font-display px-1 text-h3 tracking-tight text-ink rounded-md focus-visible:ring-3 focus-visible:ring-accent/40 focus-visible:outline-none"
        >
          Cloop
        </Link>
        <WorkspaceSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-caption text-ink-muted">
            Views
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="relative gap-0.5">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.href} className="relative">
                    {isActive && (
                      <motion.div
                        layoutId="sidebar-active-pill"
                        className="absolute inset-0 rounded-md bg-accent-subtle"
                        transition={spring.smooth}
                      />
                    )}
                    <SidebarMenuButton
                      isActive={isActive}
                      render={<Link href={item.href} />}
                      tooltip={item.label}
                      onMouseEnter={() => prefetchNav(item.prefetch)}
                      onFocus={() => prefetchNav(item.prefetch)}
                      className="relative z-10 text-body data-[active=true]:bg-transparent data-[active=true]:text-accent"
                    >
                      <item.icon className="size-4" strokeWidth={1.5} />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel className="text-caption text-ink-muted">
            Smart views
          </SidebarGroupLabel>
          <SidebarGroupAction
            aria-label="New smart view"
            onClick={() => setFilterDialogOpen(true)}
          >
            <PlusIcon className="size-4" strokeWidth={1.5} />
          </SidebarGroupAction>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {filters.map((filter) => {
                const href = `/filters/${filter.id}`;
                const isActive = pathname === href;
                return (
                  <SidebarMenuItem key={filter.id} className="relative">
                    {isActive && (
                      <motion.div
                        layoutId="sidebar-active-pill"
                        className="absolute inset-0 rounded-md bg-accent-subtle"
                        transition={spring.smooth}
                      />
                    )}
                    <SidebarMenuButton
                      isActive={isActive}
                      render={<Link href={href} />}
                      tooltip={filter.name}
                      className="relative z-10 text-body data-[active=true]:bg-transparent data-[active=true]:text-accent"
                    >
                      <FilterIcon className="size-4" strokeWidth={1.5} />
                      <span>{filter.name}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Projects</SidebarGroupLabel>
          <SidebarGroupAction
            aria-label="New project"
            onClick={() => projectTreeRef.current?.openCreate()}
          >
            <PlusIcon className="size-4" strokeWidth={1.5} />
          </SidebarGroupAction>
          <SidebarGroupContent>
            <ProjectTree ref={projectTreeRef} />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-border border-t p-3">
        <SidebarMenu className="mb-2">
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={pathname === "/settings"}
              render={<Link href="/settings" />}
              tooltip="Settings"
            >
              <SettingsIcon className="size-4" strokeWidth={1.5} />
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <UserButton size="icon" />
      </SidebarFooter>
      <SidebarRail />
      <SavedFilterDialog
        open={filterDialogOpen}
        onOpenChange={setFilterDialogOpen}
      />
    </Sidebar>
  );
}
