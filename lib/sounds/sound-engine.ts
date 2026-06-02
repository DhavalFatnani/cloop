import { getReducedMotion } from "@/lib/capability";

type SoundKind =
  | "complete"
  | "send"
  | "error"
  | "focus-start"
  | "focus-end"
  | "celebration";

const SOUND_PROFILES: Record<
  SoundKind,
  { frequency: number; duration: number; type: OscillatorType; gain: number }
> = {
  complete: { frequency: 880, duration: 0.08, type: "sine", gain: 0.06 },
  send: { frequency: 660, duration: 0.06, type: "triangle", gain: 0.05 },
  error: { frequency: 220, duration: 0.12, type: "square", gain: 0.04 },
  "focus-start": { frequency: 440, duration: 0.15, type: "sine", gain: 0.05 },
  "focus-end": { frequency: 330, duration: 0.2, type: "sine", gain: 0.05 },
  celebration: { frequency: 523, duration: 0.25, type: "triangle", gain: 0.07 },
};

let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    const Ctx =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    audioContext = new Ctx();
  }
  return audioContext;
}

export function playSound(kind: SoundKind, enabled: boolean) {
  if (!enabled || getReducedMotion()) return;

  const ctx = getContext();
  if (!ctx) return;

  const profile = SOUND_PROFILES[kind];
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = profile.type;
  oscillator.frequency.value = profile.frequency;
  gain.gain.value = profile.gain;
  oscillator.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime;
  gain.gain.setValueAtTime(profile.gain, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + profile.duration);

  oscillator.start(now);
  oscillator.stop(now + profile.duration + 0.02);

  void ctx.resume().catch(() => undefined);
}
