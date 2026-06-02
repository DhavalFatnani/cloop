"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CopyIcon, DownloadIcon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useProfileSettings } from "@/hooks/use-profile-settings";
import {
  applyCustomTheme,
  clearCustomTheme,
  DEFAULT_CUSTOM_THEME,
  exportThemeJson,
  importThemeJson,
  type CustomTheme,
} from "@/lib/theme/custom-theme";
import { cn } from "@/lib/utils";

function HueSlider({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-caption text-ink-muted">
          {label}
        </Label>
        <span className="font-mono text-caption tabular-nums text-ink-secondary">
          {value}°
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={360}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-border accent-accent"
      />
    </div>
  );
}

function PreviewSwatches({ theme }: { theme: CustomTheme }) {
  const accentHue = theme.accentHue ?? DEFAULT_CUSTOM_THEME.accentHue ?? 175;
  const neutralHue = theme.neutralHue ?? DEFAULT_CUSTOM_THEME.neutralHue ?? 85;

  const swatches = [
    {
      label: "Accent",
      style: { background: `oklch(0.52 0.11 ${accentHue})` },
    },
    {
      label: "Paper",
      style: { background: `oklch(0.985 0.006 ${neutralHue})` },
    },
    {
      label: "Ink",
      style: { background: `oklch(0.22 0.015 ${neutralHue - 25})` },
    },
    {
      label: "Border",
      style: { background: `oklch(0.88 0.008 ${neutralHue})` },
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-2">
      {swatches.map((swatch) => (
        <div key={swatch.label} className="flex flex-col gap-1.5">
          <div
            className="h-10 rounded-lg border border-border ring-1 ring-border/50"
            style={swatch.style}
          />
          <span className="text-center text-caption text-ink-muted">
            {swatch.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ThemeStudio() {
  const {
    settings,
    setCustomTheme,
    setSoundsEnabled,
    setFocusAmbientSound,
    isSaving,
  } = useProfileSettings();

  const [importOpen, setImportOpen] = useState(false);
  const [importRaw, setImportRaw] = useState("");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const savedTheme = useMemo<CustomTheme>(
    () => ({ ...DEFAULT_CUSTOM_THEME, ...settings.customTheme }),
    [settings.customTheme],
  );

  const [draftTheme, setDraftTheme] = useState<CustomTheme>(savedTheme);

  useEffect(() => {
    if (saveTimerRef.current) return;
    setDraftTheme(savedTheme);
  }, [savedTheme]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const scheduleSave = useCallback(
    (next: CustomTheme) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        setCustomTheme(next);
      }, 500);
    },
    [setCustomTheme],
  );

  const updateTheme = useCallback(
    (patch: Partial<CustomTheme>) => {
      setDraftTheme((current) => {
        const next = { ...current, ...patch };
        applyCustomTheme(next);
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave],
  );

  function handleExport() {
    const json = exportThemeJson(draftTheme);
    void navigator.clipboard.writeText(json);
    toast.success("Theme JSON copied to clipboard");
  }

  function handleDownload() {
    const json = exportThemeJson(draftTheme);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "cloop-theme.json";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Theme downloaded");
  }

  function handleImport() {
    try {
      const parsed = importThemeJson(importRaw);
      const next = { ...DEFAULT_CUSTOM_THEME, ...parsed };
      applyCustomTheme(next);
      setDraftTheme(next);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      setCustomTheme(next);
      setImportOpen(false);
      setImportRaw("");
      toast.success("Theme imported");
    } catch {
      toast.error("Invalid theme JSON");
    }
  }

  function handleReset() {
    clearCustomTheme();
    setDraftTheme({ ...DEFAULT_CUSTOM_THEME });
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setCustomTheme({});
    toast.success("Theme reset to defaults");
  }

  return (
    <div className="flex flex-col gap-5">
      <PreviewSwatches theme={draftTheme} />

      <HueSlider
        id="accent-hue"
        label="Accent hue"
        value={draftTheme.accentHue ?? 175}
        onChange={(accentHue) => updateTheme({ accentHue })}
      />

      <HueSlider
        id="neutral-hue"
        label="Neutral hue"
        value={draftTheme.neutralHue ?? 85}
        onChange={(neutralHue) => updateTheme({ neutralHue })}
      />

      <div className="flex items-center justify-between gap-4">
        <div>
          <Label htmlFor="texture-grain" className="text-small text-ink">
            Grain texture
          </Label>
          <p className="text-caption text-ink-muted">
            Subtle noise on expressive surfaces app-wide.
          </p>
        </div>
        <Switch
          id="texture-grain"
          checked={draftTheme.texture === "grain"}
          onCheckedChange={(checked) =>
            updateTheme({ texture: checked ? "grain" : "none" })
          }
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={handleExport}>
          <CopyIcon className="size-4" />
          Copy JSON
        </Button>
        <Button size="sm" variant="outline" onClick={handleDownload}>
          <DownloadIcon className="size-4" />
          Download
        </Button>
        <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}>
          <UploadIcon className="size-4" />
          Import
        </Button>
        <Button size="sm" variant="ghost" onClick={handleReset}>
          Reset
        </Button>
      </div>

      <div className="border-t border-border pt-4">
        <p className="mb-3 text-caption font-medium tracking-wide text-ink-muted uppercase">
          Sound (optional)
        </p>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="sounds-enabled" className="text-small text-ink">
                UI sounds
              </Label>
              <p className="text-caption text-ink-muted">
                Master toggle for optional sounds. Off by default.
              </p>
            </div>
            <Switch
              id="sounds-enabled"
              checked={settings.soundsEnabled === true}
              onCheckedChange={setSoundsEnabled}
            />
          </div>
          <div
            className={cn(
              "flex items-center justify-between gap-4",
              !settings.soundsEnabled && "opacity-50",
            )}
          >
            <div>
              <Label htmlFor="focus-ambient" className="text-small text-ink">
                Focus ambient sound
              </Label>
              <p className="text-caption text-ink-muted">
                Ambient soundscape during Focus mode.
              </p>
            </div>
            <Switch
              id="focus-ambient"
              checked={settings.focusAmbientSound === true}
              disabled={!settings.soundsEnabled}
              onCheckedChange={setFocusAmbientSound}
            />
          </div>
        </div>
      </div>

      {isSaving ? (
        <p className="text-caption text-ink-muted">Saving…</p>
      ) : null}

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import theme</DialogTitle>
            <DialogDescription>
              Paste exported Cloop theme JSON. Accent and neutral hues will
              apply instantly.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={importRaw}
            onChange={(event) => setImportRaw(event.target.value)}
            placeholder='{ "version": 1, "theme": { ... } }'
            rows={8}
            className="font-mono text-caption"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button disabled={!importRaw.trim()} onClick={handleImport}>
              Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
