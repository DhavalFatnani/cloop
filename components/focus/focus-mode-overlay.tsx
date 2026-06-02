"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence } from "motion/react";
import { FocusActiveView } from "@/components/focus/focus-active-view";
import { FocusSetupView } from "@/components/focus/focus-setup-view";
import { FocusSummaryView } from "@/components/focus/focus-summary-view";
import { useProfileSettings } from "@/hooks/use-profile-settings";
import {
  startFocusAmbientSound,
  stopFocusAmbientSound,
} from "@/lib/focus/ambient-sound";
import { playSound } from "@/lib/sounds/sound-engine";
import { useFocusModeStore } from "@/stores/focus-mode-store";
import { useTaskDetailStore } from "@/stores/task-detail-store";

export function FocusModeOverlay() {
  const isOpen = useFocusModeStore((state) => state.isOpen);
  const phase = useFocusModeStore((state) => state.phase);
  const closeFocus = useFocusModeStore((state) => state.closeFocus);
  const endSession = useFocusModeStore((state) => state.endSession);
  const closeTaskDetail = useTaskDetailStore((state) => state.closeTask);
  const { settings } = useProfileSettings();
  const soundsEnabled = settings.soundsEnabled === true;
  const focusAmbientSound = settings.focusAmbientSound === true;
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (wasOpenRef.current && !isOpen && soundsEnabled) {
      playSound("focus-end", true);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, soundsEnabled]);

  useEffect(() => {
    if (!isOpen) {
      stopFocusAmbientSound();
      return;
    }

    if (phase === "active" && focusAmbientSound) {
      startFocusAmbientSound();
      if (soundsEnabled) playSound("focus-start", true);
    } else {
      stopFocusAmbientSound();
    }

    return () => {
      stopFocusAmbientSound();
    };
  }, [isOpen, phase, focusAmbientSound, soundsEnabled]);

  useEffect(() => {
    if (!isOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();

      if (phase === "setup") {
        closeFocus();
        return;
      }

      if (phase === "active") {
        // Don't silently discard an in-progress session — confirm first.
        if (window.confirm("End this focus session?")) {
          endSession();
        }
        return;
      }

      closeFocus();
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, phase, closeFocus, endSession]);

  function handleCloseSummary() {
    closeFocus();
    closeTaskDetail();
  }

  return (
    <AnimatePresence>
      {isOpen ? (
        <>
          {phase === "setup" ? (
            <FocusSetupView key="setup" onClose={closeFocus} />
          ) : null}
          {phase === "active" ? (
            <FocusActiveView key="active" onEndSession={endSession} />
          ) : null}
          {phase === "summary" ? (
            <FocusSummaryView key="summary" onClose={handleCloseSummary} />
          ) : null}
        </>
      ) : null}
    </AnimatePresence>
  );
}
