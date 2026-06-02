"use client";

import { useState, useSyncExternalStore, useMemo } from "react";
import { CopyIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SelectValueLabel } from "@/components/ui/select-value-label";
import { useMcpTokens } from "@/hooks/use-mcp-tokens";
import { useProfileSettings } from "@/hooks/use-profile-settings";
import { useWorkspaces } from "@/hooks/use-workspaces";
import {
  ACCENT_THEMES,
  type AccentTheme,
  type Appearance,
} from "@/lib/validations/profile-settings";
import { buildNameLabels } from "@/lib/ui/select-labels";
import {
  playCelebrationChime,
  unlockCelebrationAudio,
} from "@/lib/celebrate/sound";
import { ThemeStudio } from "@/components/theme/theme-studio";
import { cn } from "@/lib/utils";

function useIsMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-surface p-5">
      <div className="mb-4">
        <h2 className="font-display text-h3 text-ink">{title}</h2>
        {description ? (
          <p className="mt-1 text-small text-ink-muted">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function SettingsPageClient() {
  const mounted = useIsMounted();
  const { theme, setTheme } = useTheme();
  const { settings, setAccent, setAppearance, setCelebrationSound, isSaving } =
    useProfileSettings();
  const { workspaces, activeWorkspaceId } = useWorkspaces();
  const { tokens, createToken, revokeToken, isCreating, isRevoking } =
    useMcpTokens();

  const [createOpen, setCreateOpen] = useState(false);
  const [tokenName, setTokenName] = useState("");
  const [tokenWorkspaceId, setTokenWorkspaceId] = useState(
    activeWorkspaceId ?? "",
  );
  const [revealedToken, setRevealedToken] = useState<string | null>(null);

  const savedAppearance = settings.appearance;
  const themePreference =
    theme === "light" || theme === "dark" || theme === "system"
      ? theme
      : "system";
  // Avoid hydration mismatch: don't read next-themes until mounted.
  const appearance: Appearance = savedAppearance ?? (mounted ? themePreference : "system");

  const accent = settings.accent ?? "jade";

  const workspaceLabels = useMemo(
    () => buildNameLabels(workspaces),
    [workspaces],
  );

  async function handleCreateToken() {
    if (!tokenName.trim() || !tokenWorkspaceId) return;
    const result = await createToken({
      name: tokenName.trim(),
      defaultWorkspaceId: tokenWorkspaceId,
    });
    setRevealedToken(result.plainToken);
    setTokenName("");
    setCreateOpen(false);
    toast.success("MCP token created");
  }

  function handleCelebrationSoundChange(enabled: boolean) {
    setCelebrationSound(enabled);
    if (enabled) {
      void unlockCelebrationAudio().then((ok) => {
        if (ok) playCelebrationChime();
      });
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <div>
        <h1 className="font-display text-h1 text-ink">Settings</h1>
        <p className="mt-1 text-small text-ink-muted">
          Appearance and external agent access.
        </p>
      </div>

      <SettingsSection
        title="Appearance"
        description="Light/dark mode and accent color apply across the app."
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label className="text-caption text-ink-muted">Theme</Label>
            {mounted ? (
              <SegmentedControl
                value={appearance}
                onValueChange={(value) => {
                  setTheme(value);
                  setAppearance(value);
                }}
                options={[
                  { value: "system", label: "System" },
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                ]}
              />
            ) : (
              <div
                aria-hidden
                className="inline-flex h-9 w-[14.5rem] rounded-lg border border-border bg-surface p-0.5"
              />
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label className="text-caption text-ink-muted">Accent</Label>
            <div className="flex flex-wrap gap-2">
              {ACCENT_THEMES.map((theme) => {
                const selected = accent === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setAccent(theme.id as AccentTheme)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-small transition-colors focus-visible:ring-3 focus-visible:ring-accent/40 focus-visible:outline-none",
                      selected
                        ? "border-accent bg-accent-subtle text-accent"
                        : "border-border bg-paper text-ink-secondary hover:border-border-strong",
                    )}
                  >
                    <span
                      className="size-4 rounded-full ring-1 ring-border"
                      style={{ background: `var(--accent-preview-${theme.id})` }}
                    />
                    {theme.label}
                  </button>
                );
              })}
            </div>
            {isSaving ? (
              <p className="text-caption text-ink-muted">Saving…</p>
            ) : null}
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Theme Studio"
        description="Fine-tune accent and neutral hues on the OKLCH token layer. Changes apply instantly with live preview."
      >
        <ThemeStudio />
      </SettingsSection>

      <SettingsSection
        title="Celebrations"
        description="Milestone animations when you close the last loop of the day, finish a project, and more."
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label htmlFor="celebration-sound" className="text-small text-ink">
              Celebration sound
            </Label>
            <p className="text-caption text-ink-muted">
              Optional short chime on milestones. Plays a preview when enabled.
            </p>
          </div>
          <Switch
            id="celebration-sound"
            checked={settings.celebrationSound === true}
            onCheckedChange={handleCelebrationSoundChange}
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title="MCP integration"
        description="Connect Claude Desktop or other MCP clients to manage your tasks."
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-small text-ink-secondary">
              Tokens authenticate external agents to your account. See{" "}
              <code className="rounded bg-paper px-1 py-0.5 font-mono text-caption">
                mcp-server/README.md
              </code>{" "}
              for setup.
            </p>
            <Button
              size="sm"
              onClick={() => {
                setTokenWorkspaceId(activeWorkspaceId ?? workspaces[0]?.id ?? "");
                setCreateOpen(true);
              }}
            >
              <PlusIcon className="size-4" />
              New token
            </Button>
          </div>

          {tokens.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-small text-ink-muted">
              No MCP tokens yet.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {tokens.map((token) => (
                <li
                  key={token.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-small font-medium text-ink">
                      {token.name}
                    </p>
                    <p className="text-caption text-ink-muted">
                      Created{" "}
                      {new Date(token.createdAt).toLocaleDateString()}
                      {token.lastUsedAt
                        ? ` · Last used ${new Date(token.lastUsedAt).toLocaleDateString()}`
                        : " · Never used"}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-danger hover:text-danger"
                    disabled={isRevoking}
                    onClick={() => {
                      void revokeToken(token.id).then(() =>
                        toast.success("Token revoked"),
                      );
                    }}
                  >
                    <Trash2Icon className="size-4" />
                    Revoke
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SettingsSection>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create MCP token</DialogTitle>
            <DialogDescription>
              Name this token for the client you are connecting (e.g. Claude
              Desktop).
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="token-name">Name</Label>
              <Input
                id="token-name"
                value={tokenName}
                onChange={(event) => setTokenName(event.target.value)}
                placeholder="Claude Desktop"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Default workspace</Label>
              <Select
                value={tokenWorkspaceId}
                onValueChange={(value) =>
                  value && setTokenWorkspaceId(value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select workspace">
                    <SelectValueLabel
                      value={tokenWorkspaceId}
                      labels={workspaceLabels}
                      placeholder="Select workspace"
                    />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {workspaces.map((workspace) => (
                    <SelectItem key={workspace.id} value={workspace.id}>
                      {workspace.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!tokenName.trim() || !tokenWorkspaceId || isCreating}
              onClick={() => void handleCreateToken()}
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={revealedToken !== null}
        onOpenChange={(open) => !open && setRevealedToken(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy your MCP token</DialogTitle>
            <DialogDescription>
              This token is shown once. Store it securely — you cannot view it
              again.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-paper p-3">
            <code className="min-w-0 flex-1 break-all font-mono text-caption text-ink">
              {revealedToken}
            </code>
            <Button
              size="icon-sm"
              variant="outline"
              onClick={() => {
                if (!revealedToken) return;
                void navigator.clipboard.writeText(revealedToken);
                toast.success("Copied to clipboard");
              }}
            >
              <CopyIcon className="size-4" />
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setRevealedToken(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
