"use client";

import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRightIcon, Loader2Icon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { createTaskWithOfflineSupport } from "@/lib/tasks/create-offline-aware";
import { notifyMutationError } from "@/lib/offline/mutation-feedback";
import { useProfileSettings } from "@/hooks/use-profile-settings";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { duration, ease, fadeInUp } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  ONBOARDING_STORAGE_KEY,
  useOnboardingStore,
} from "@/stores/onboarding-store";

const SCREENS = [
  {
    id: "welcome",
    title: "Close the loop",
    body: "Cloop is built around one idea: capture what matters, then finish it. Every task is a loop waiting to close.",
  },
  {
    id: "rhythm",
    title: "Work in rhythm",
    body: "Inbox, Today, and Focus keep you moving without noise. Keyboard-first, calm lists, earned celebrations when you truly finish.",
  },
  {
    id: "first-task",
    title: "Start your first loop",
    body: "Add one thing you want to do next. You can always open quick add with ⌘K.",
  },
] as const;

function CloopWordmark({ animate }: { animate: boolean }) {
  return (
    <motion.span
      className="font-display text-display tracking-tight text-ink"
      style={{ fontVariationSettings: '"wdth" 100' }}
      initial={false}
      animate={
        animate
          ? {
              fontVariationSettings: [
                '"wdth" 75"',
                '"wdth" 125"',
                '"wdth" 100"',
              ],
              fontWeight: [300, 800, 650],
            }
          : {
              fontVariationSettings: '"wdth" 100"',
              fontWeight: 650,
            }
      }
      transition={
        animate
          ? { duration: duration.slower, ease: ease.emphasized, times: [0, 0.55, 1] }
          : { duration: 0 }
      }
    >
      Cloop
    </motion.span>
  );
}

function OnboardingBackdrop({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className={cn(
          "absolute inset-0 bg-gradient-to-br from-accent/25 via-paper to-info-soft/30",
          !reducedMotion && "bg-[length:200%_200%] animate-[focus-gradient_28s_ease-in-out_infinite]",
        )}
      />
      {!reducedMotion ? (
        <>
          <motion.div
            className="absolute -top-20 left-[15%] size-80 rounded-full bg-accent/15 blur-3xl"
            animate={{ opacity: [0.35, 0.65, 0.35], scale: [1, 1.08, 1] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute right-[8%] bottom-[-5%] size-96 rounded-full bg-accent-subtle blur-3xl"
            animate={{ opacity: [0.25, 0.5, 0.25] }}
            transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          />
        </>
      ) : null}
      <div className="cloop-grain absolute inset-0 opacity-50" />
    </div>
  );
}

export function FirstRunOverlay() {
  const reducedMotion = useReducedMotion();
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useWorkspaces();
  const { settings, patchSettings } = useProfileSettings();
  const { hydrated, localComplete, hydrate, markComplete } = useOnboardingStore();
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (settings.onboardingComplete === true) {
      markComplete();
    }
  }, [settings.onboardingComplete, markComplete]);

  const serverComplete = settings.onboardingComplete === true;
  const shouldShow =
    hydrated && !localComplete && !serverComplete;

  const finish = useCallback(() => {
    markComplete();
    void patchSettings({ onboardingComplete: true }).catch(() => {
      // Offline-queued saves are applied locally; sync runs on reconnect.
    });
  }, [markComplete, patchSettings]);

  const skip = useCallback(() => {
    finish();
  }, [finish]);

  const openQuickAdd = useCallback(() => {
    finish();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "k", metaKey: true }),
    );
  }, [finish]);

  async function handleCreateTask() {
    if (!activeWorkspaceId || !title.trim()) return;
    setIsSaving(true);
    try {
      const { queued } = await createTaskWithOfflineSupport(queryClient, {
        workspaceId: activeWorkspaceId,
        title: title.trim(),
        projectId: null,
      });
      if (queued) {
        toast.message("Saved offline — will sync when you reconnect.");
      } else {
        toast.success("Your first loop is open");
      }
      finish();
    } catch (error) {
      notifyMutationError(error, "Failed to create task");
    } finally {
      setIsSaving(false);
    }
  }

  if (!shouldShow) return null;

  const screen = SCREENS[step];
  const isLast = step === SCREENS.length - 1;

  return (
    <AnimatePresence>
      <motion.div
        key="first-run"
        role="dialog"
        aria-modal
        aria-labelledby="first-run-title"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : duration.base }}
        className="fixed inset-0 z-200 flex items-center justify-center p-4 sm:p-8"
      >
        <OnboardingBackdrop reducedMotion={reducedMotion === true} />

        <motion.div
          layout
          variants={fadeInUp}
          initial="hidden"
          animate="visible"
          className="relative z-10 w-full max-w-lg rounded-2xl border border-border/80 bg-surface/95 p-8 shadow-sheet backdrop-blur-sm"
        >
          <div className="mb-6 flex items-start justify-between gap-4">
            <CloopWordmark animate={step === 0 && reducedMotion !== true} />
            <button
              type="button"
              onClick={skip}
              className="shrink-0 rounded-md px-2 py-1 text-caption text-ink-muted transition-colors hover:bg-paper hover:text-ink"
            >
              Skip
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={screen.id}
              initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : -6 }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: duration.base, ease: ease.standard }
              }
            >
              <h2
                id="first-run-title"
                className="font-display text-h2 text-ink"
              >
                {screen.title}
              </h2>
              <p className="mt-2 text-body text-ink-secondary">{screen.body}</p>

              {isLast ? (
                <div className="mt-6 flex flex-col gap-3">
                  <div className="flex gap-2">
                    <Input
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      placeholder="What’s on your mind?"
                      aria-label="First task title"
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          void handleCreateTask();
                        }
                      }}
                      autoFocus
                    />
                    <Button
                      disabled={!title.trim() || isSaving || !activeWorkspaceId}
                      onClick={() => void handleCreateTask()}
                    >
                      {isSaving ? (
                        <Loader2Icon className="size-4 animate-spin" />
                      ) : (
                        <ArrowRightIcon className="size-4" />
                      )}
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={openQuickAdd}
                  >
                    <SparklesIcon className="size-4" />
                    Use quick add instead
                    <Kbd>⌘K</Kbd>
                  </Button>
                </div>
              ) : null}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between gap-4">
            <div className="flex gap-1.5" aria-hidden>
              {SCREENS.map((item, index) => (
                <span
                  key={item.id}
                  className={cn(
                    "size-1.5 rounded-full transition-colors",
                    index === step ? "bg-accent" : "bg-border",
                  )}
                />
              ))}
            </div>

            {!isLast ? (
              <Button
                onClick={() => setStep((current) => Math.min(current + 1, SCREENS.length - 1))}
              >
                Continue
                <ArrowRightIcon className="size-4" />
              </Button>
            ) : (
              <Button variant="ghost" onClick={skip}>
                Skip for now
              </Button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export { ONBOARDING_STORAGE_KEY };
