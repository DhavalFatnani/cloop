/** Device + preference gates for heavy effects (shaders, particles, audio). */

export type EffectCapability = {
  reducedMotion: boolean;
  reducedData: boolean;
  lowPower: boolean;
  canUseWebGL: boolean;
  canUseHeavyEffects: boolean;
};

export function getReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function getReducedData(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-data: reduce)").matches;
}

export function getLowPowerDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  if (nav.deviceMemory !== undefined && nav.deviceMemory <= 4) return true;
  if (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 4) {
    return true;
  }
  return false;
}

export function canUseWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") ?? canvas.getContext("webgl"),
    );
  } catch {
    return false;
  }
}

export function getEffectCapability(): EffectCapability {
  const reducedMotion = getReducedMotion();
  const reducedData = getReducedData();
  const lowPower = getLowPowerDevice();
  const webgl = canUseWebGL();
  const canUseHeavyEffects =
    !reducedMotion && !reducedData && !lowPower && webgl;

  return {
    reducedMotion,
    reducedData,
    lowPower,
    canUseWebGL: webgl,
    canUseHeavyEffects,
  };
}
