let ambientNodes: {
  context: AudioContext;
  gain: GainNode;
  oscillators: OscillatorNode[];
} | null = null;

export function startFocusAmbientSound(volume = 0.04) {
  if (typeof window === "undefined") return;
  stopFocusAmbientSound();

  const Ctx =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return;

  const context = new Ctx();
  const gain = context.createGain();
  gain.gain.value = volume;
  gain.connect(context.destination);

  const frequencies = [110, 164.81, 220];
  const oscillators = frequencies.map((frequency) => {
    const oscillator = context.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    const toneGain = context.createGain();
    toneGain.gain.value = 0.33;
    oscillator.connect(toneGain);
    toneGain.connect(gain);
    oscillator.start();
    return oscillator;
  });

  ambientNodes = { context, gain, oscillators };
  void context.resume().catch(() => undefined);
}

export function stopFocusAmbientSound() {
  if (!ambientNodes) return;
  for (const oscillator of ambientNodes.oscillators) {
    try {
      oscillator.stop();
    } catch {
      // already stopped
    }
  }
  void ambientNodes.context.close().catch(() => undefined);
  ambientNodes = null;
}
