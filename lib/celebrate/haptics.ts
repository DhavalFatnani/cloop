export function triggerCompletionHaptic(kind: "light" | "medium" = "medium") {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;

  const pattern = kind === "light" ? [12, 40, 12] : [18, 60, 24];
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported vibrate
  }
}
