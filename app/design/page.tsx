"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { InboxIcon } from "lucide-react";
import { LoopCheckbox } from "@/components/ui/checkbox";
import { Chip, EnergyChip, PriorityChip } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Kbd } from "@/components/ui/kbd";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { listItem, spring, staggerContainer } from "@/lib/motion";

const colorTokens = [
  "paper",
  "surface",
  "surface-elevated",
  "ink",
  "ink-secondary",
  "ink-muted",
  "border",
  "border-strong",
  "accent",
  "accent-subtle",
  "success",
  "warning",
  "danger",
  "info",
  "priority-1",
  "priority-2",
  "priority-3",
  "priority-4",
  "energy-low",
  "energy-medium",
  "energy-high",
] as const;

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h2 className="font-display text-h2 text-ink">{title}</h2>
      {children}
    </section>
  );
}

function LoopCloseDemo() {
  const [tasks, setTasks] = useState([
    { id: "1", title: "Review design system tokens" },
    { id: "2", title: "Close the loop on inbox zero" },
    { id: "3", title: "Ship Phase 3 project tree" },
  ]);

  function complete(id: string) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  return (
    <div className="max-w-md rounded-xl border border-border bg-surface p-3">
      <AnimatePresence mode="popLayout">
        {tasks.map((task, index) => (
          <motion.div
            key={task.id}
            layout
            variants={listItem}
            initial="hidden"
            animate="visible"
            exit="exit"
            custom={index}
            className="flex items-center gap-3 rounded-lg px-2 py-2"
          >
            <LoopCheckbox
              checked={false}
              onCheckedChange={() => complete(task.id)}
              aria-label={`Complete ${task.title}`}
            />
            <span className="text-body text-ink">{task.title}</span>
          </motion.div>
        ))}
      </AnimatePresence>
      {tasks.length === 0 && (
        <p className="text-small text-ink-muted px-2 py-4 text-center">
          All loops closed.
        </p>
      )}
    </div>
  );
}

export default function DesignPage() {
  const [view, setView] = useState<"list" | "board" | "calendar">("list");
  const [filterSelected, setFilterSelected] = useState(false);

  return (
    <div className="mx-auto max-w-5xl space-y-16 pb-24">
      <header className="space-y-2 border-b border-border pb-8">
        <p className="text-caption text-accent uppercase tracking-wide">
          Dev only
        </p>
        <h1 className="font-display text-display text-ink">Cloop Design System</h1>
        <p className="text-body text-ink-secondary">
          Living reference for tokens, typography, motion, and primitives.
        </p>
      </header>

      <Section title="Color tokens">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {colorTokens.map((token) => (
            <div key={token} className="space-y-2">
              <div
                className="h-12 rounded-lg border border-border"
                style={{ background: `var(--${token})` }}
              />
              <p className="text-caption text-ink-muted">{token}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
          <p className="font-display text-display">Display — Cloop</p>
          <p className="font-display text-h1">Heading 1</p>
          <p className="font-display text-h2">Heading 2</p>
          <p className="font-display text-h3">Heading 3</p>
          <p className="text-body">Body — the workhorse at 15px with tabular figures: 12/31/2026 · 2:30pm</p>
          <p className="text-small text-ink-secondary">Small secondary text</p>
          <p className="font-mono text-caption text-ink-muted">Mono caption — cmd+k shortcut</p>
        </div>
      </Section>

      <Section title="Spacing & radii">
        <div className="flex flex-wrap items-end gap-4">
          {[4, 8, 12, 16, 24, 32, 48].map((size) => (
            <div key={size} className="text-center">
              <div
                className="bg-accent-subtle"
                style={{ width: size, height: size }}
              />
              <p className="text-caption text-ink-muted mt-2">{size}px</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-4">
          {(["sm", "md", "lg", "xl", "full"] as const).map((radius) => (
            <div
              key={radius}
              className="flex size-16 items-center justify-center border border-border bg-surface text-caption"
              style={{ borderRadius: `var(--radius-${radius})` }}
            >
              {radius}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Shadows">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface-elevated p-6 shadow-popover">
            shadow-popover
          </div>
          <div className="rounded-xl border border-border bg-surface-elevated p-6 shadow-sheet">
            shadow-sheet
          </div>
          <div className="rounded-xl border border-border bg-surface-elevated p-6 shadow-drag">
            shadow-drag
          </div>
        </div>
      </Section>

      <Section title="Signature — close the loop">
        <p className="text-small text-ink-muted mb-4">
          Complete tasks to see the ring close, spring pop, and row settle out.
        </p>
        <LoopCloseDemo />
      </Section>

      <Section title="Motion">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid gap-3 sm:grid-cols-3"
        >
          {[0, 1, 2].map((index) => (
            <motion.div
              key={index}
              variants={listItem}
              custom={index}
              className="rounded-lg border border-border bg-surface p-4 text-small"
            >
              Staggered list item {index + 1}
            </motion.div>
          ))}
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={spring.snappy}
          className="mt-4 inline-flex rounded-lg border border-border bg-accent-subtle px-4 py-2 text-small text-accent"
        >
          Hover / press me
        </motion.div>
      </Section>

      <Section title="Primitives">
        <div className="space-y-8 rounded-xl border border-border bg-surface p-6">
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <IconButton aria-label="Inbox">
              <InboxIcon className="size-4" />
            </IconButton>
            <Kbd>⌘K</Kbd>
            <Switch defaultChecked />
            <Avatar>
              <AvatarFallback>CL</AvatarFallback>
            </Avatar>
            <Badge>Badge</Badge>
          </div>
          <div className="grid max-w-md gap-3">
            <Input placeholder="Input" />
            <Textarea placeholder="Textarea" rows={2} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip>Default</Chip>
            <Chip tone="accent">Accent</Chip>
            <PriorityChip priority={1} />
            <PriorityChip priority={2} />
            <PriorityChip priority={3} />
            <PriorityChip priority={4} />
            <EnergyChip energy="low" />
            <EnergyChip energy="medium" />
            <EnergyChip energy="high" />
            <Chip
              interactive
              selected={filterSelected}
              tone="accent"
              onClick={() => setFilterSelected((current) => !current)}
            >
              Filter chip
            </Chip>
            <Chip removable onRemove={() => undefined}>
              Removable
            </Chip>
          </div>
          <SegmentedControl
            value={view}
            onValueChange={setView}
            options={[
              { value: "list", label: "List" },
              { value: "board", label: "Board" },
              { value: "calendar", label: "Calendar" },
            ]}
          />
          <Tabs defaultValue="a">
            <TabsList>
              <TabsTrigger value="a">Tab A</TabsTrigger>
              <TabsTrigger value="b">Tab B</TabsTrigger>
            </TabsList>
            <TabsContent value="a" className="text-small text-ink-muted pt-3">
              Tab content A
            </TabsContent>
          </Tabs>
          <Separator />
          <Skeleton className="h-8 w-48" />
          <EmptyState
            icon={<InboxIcon className="size-5" strokeWidth={1.5} />}
            title="Nothing here yet"
            description="Empty states use display typography and restrained atmosphere."
          />
        </div>
      </Section>
    </div>
  );
}
