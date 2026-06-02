"use client";

import { useEffect, useRef } from "react";
import { getEffectCapability } from "@/lib/capability";
import { cn } from "@/lib/utils";

/** Lightweight WebGL gradient — lazy alternative to CSS ambient background. */
export function FocusShaderBackground({
  intensity = 1,
  className,
}: {
  intensity?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { canUseHeavyEffects } = getEffectCapability();
    if (!canUseHeavyEffects) return;

    const glContext =
      canvas.getContext("webgl2", { alpha: true }) ??
      canvas.getContext("webgl", { alpha: true });
    if (!glContext) return;

    const gl = glContext;

    const vertexSource = `
      attribute vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fragmentSource = `
      precision mediump float;
      uniform float u_time;
      uniform vec2 u_resolution;
      void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution;
        float wave = sin(uv.x * 6.0 + u_time * 0.4) * 0.5 + 0.5;
        float wave2 = cos(uv.y * 5.0 - u_time * 0.3) * 0.5 + 0.5;
        vec3 color = mix(vec3(0.12, 0.55, 0.45), vec3(0.08, 0.2, 0.35), wave * wave2);
        gl_FragColor = vec4(color, ${intensity.toFixed(2)});
      }
    `;

    function compile(type: number, source: string) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    }

    const vertexShader = compile(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = compile(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    if (!buffer) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const positionLocation = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const timeLocation = gl.getUniformLocation(program, "u_time");
    const resolutionLocation = gl.getUniformLocation(program, "u_resolution");

    let raf = 0;
    const surface = canvas;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio, 2);
      surface.width = surface.clientWidth * dpr;
      surface.height = surface.clientHeight * dpr;
      gl.viewport(0, 0, surface.width, surface.height);
    }

    function render(time: number) {
      if (timeLocation) gl.uniform1f(timeLocation, time * 0.001);
      if (resolutionLocation) {
        gl.uniform2f(resolutionLocation, surface.width, surface.height);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(render);
    }

    resize();
    raf = requestAnimationFrame(render);
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      gl.deleteBuffer(buffer);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
    />
  );
}
