"use client";

import { useEffect } from "react";
import { CelebrationOverlay } from "@/components/celebrate/celebration-overlay";
import { installCelebrationAudioUnlock } from "@/lib/celebrate/sound";

export function CelebrationProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => installCelebrationAudioUnlock(), []);

  return (
    <>
      {children}
      <CelebrationOverlay />
    </>
  );
}
