let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    audioContext = new Ctx();
  }
  return audioContext;
}

/** Call during a user gesture so milestone chimes can play after async mutations. */
export async function unlockCelebrationAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  return ctx.state === "running";
}

function scheduleChime(ctx: AudioContext) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(523.25, now);
  osc.frequency.linearRampToValueAtTime(659.25, now + 0.1);
  osc.frequency.linearRampToValueAtTime(783.99, now + 0.22);

  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
  gain.gain.linearRampToValueAtTime(0.12, now + 0.12);
  gain.gain.linearRampToValueAtTime(0, now + 0.45);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.5);
}

/** Short, soft chime — only when user opts in via settings */
export function playCelebrationChime() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const run = () => {
    if (ctx.state !== "running") return;
    scheduleChime(ctx);
  };

  if (ctx.state === "running") {
    run();
    return;
  }

  void ctx.resume().then(run).catch(() => {
    // Still suspended — browser blocked audio outside a gesture
  });
}

/** Install capture listeners so the audio context unlocks on the next interaction. */
export function installCelebrationAudioUnlock() {
  if (typeof window === "undefined") return () => {};

  const unlock = () => {
    void unlockCelebrationAudio();
  };

  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", unlock, { capture: true });

  return () => {
    window.removeEventListener("pointerdown", unlock, { capture: true });
    window.removeEventListener("keydown", unlock, { capture: true });
  };
}
