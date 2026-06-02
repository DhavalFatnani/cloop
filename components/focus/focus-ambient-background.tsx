"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { getEffectCapability } from "@/lib/capability";
import { cn } from "@/lib/utils";

const FocusShaderBackground = dynamic(
  () =>
    import("@/components/focus/focus-shader-background").then(
      (mod) => mod.FocusShaderBackground,
    ),
  { ssr: false },
);

export function FocusAmbientBackground({
  intensity = 1,
}: {
  intensity?: number;
}) {
  const reducedMotion = useReducedMotion();
  const [canShader, setCanShader] = useState(false);

  useEffect(() => {
    setCanShader(!reducedMotion && getEffectCapability().canUseHeavyEffects);
  }, [reducedMotion]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {canShader ? (
        <FocusShaderBackground intensity={intensity * 0.85} />
      ) : null}

      <div
        className={cn(
          "absolute inset-0 bg-[length:220%_220%] bg-gradient-to-br",
          "from-accent/25 via-paper to-accent-subtle/50",
          !reducedMotion && "animate-[focus-gradient_22s_ease-in-out_infinite]",
          canShader && "mix-blend-soft-light",
        )}
        style={{ opacity: intensity }}
      />

      {!reducedMotion && (
        <>
          <motion.div
            className="absolute -top-24 left-[10%] size-72 rounded-full bg-accent/20 blur-3xl"
            animate={{ x: [0, 40, -20, 0], y: [0, 30, 10, 0] }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute right-[5%] bottom-[-10%] size-96 rounded-full bg-accent-subtle blur-3xl"
            animate={{ x: [0, -30, 20, 0], y: [0, -20, 30, 0] }}
            transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute top-[35%] left-[45%] size-56 rounded-full bg-info-soft blur-3xl"
            animate={{ scale: [1, 1.15, 0.95, 1], opacity: [0.4, 0.7, 0.5, 0.4] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          />
        </>
      )}

      <div className="cloop-grain absolute inset-0 opacity-40" />
    </div>
  );
}
