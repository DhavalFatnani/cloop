"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { useShortcutsDialogStore } from "@/stores/shortcuts-dialog-store";

const SHORTCUTS: { group: string; items: { label: string; keys: string[] }[] }[] =
  [
    {
      group: "General",
      items: [
        { label: "Quick add", keys: ["⌘", "K"] },
        { label: "Command palette", keys: ["⌘", "⇧", "K"] },
        { label: "Open assistant", keys: ["⌘", "⇧", "A"] },
        { label: "Keyboard shortcuts", keys: ["⇧", "/"] },
        { label: "Undo", keys: ["⌘", "Z"] },
      ],
    },
    {
      group: "Tasks",
      items: [
        { label: "Complete task", keys: ["Click loop"] },
        { label: "Multi-select toggle", keys: ["⌘", "Click"] },
        { label: "Multi-select range", keys: ["⇧", "Click"] },
        { label: "Clear selection", keys: ["Esc"] },
      ],
    },
    {
      group: "Dev",
      items: [{ label: "Performance overlay", keys: ["⌘", "⇧", "P"] }],
    },
  ];

export function KeyboardShortcutsDialog() {
  const open = useShortcutsDialogStore((state) => state.open);
  const onOpenChange = useShortcutsDialogStore.setState;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => onOpenChange({ open: nextOpen })}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            Cloop is built for keyboard-first work. Press{" "}
            <Kbd>⇧</Kbd>
            <Kbd>/</Kbd> anytime to reopen this sheet.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 pt-2">
          {SHORTCUTS.map((section) => (
            <div key={section.group}>
              <h3 className="mb-2 text-caption font-medium uppercase tracking-wide text-ink-muted">
                {section.group}
              </h3>
              <ul className="space-y-2">
                {section.items.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center justify-between gap-4 text-small"
                  >
                    <span className="text-ink-secondary">{item.label}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {item.keys.map((key) => (
                        <Kbd key={key}>{key}</Kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
