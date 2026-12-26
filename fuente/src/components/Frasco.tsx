"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import BottleScene from "./bottle/BottleScene";
import type { BottlePose } from "./bottle/pose";
import { asset } from "@/lib/asset";

interface FrascoProps {
  pose: { current: BottlePose };
  activo: boolean;
  movil: boolean;
  onReady: () => void;
  onTip: (x: number) => void;
  onError: () => void;
}

/** Baja la resolución si el equipo no llega a un ritmo fluido. */
function Rendimiento({ activo }: { activo: boolean }) {
  const setDpr = useThree((s) => s.setDpr);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    if (!activo) return;
    let id = 0;
    let ultimo = 0;
    let lentos = 0;
    let cuadros = 0;
    const medir = (ahora: number) => {
      if (ultimo && ahora - ultimo < 400) {
        cuadros++;
        if (ahora - ultimo > 26) lentos++;
      }
      ultimo = ahora;
      if (cuadros >= 50) {
        const actual = gl.getPixelRatio();
        if (lentos > 25 && actual > 0.8) setDpr(Math.max(0.75, actual - 0.3));
        cuadros = 0;
        lentos = 0;
      }
      id = requestAnimationFrame(medir);
    };
    id = requestAnimationFrame(medir);
    return () => cancelAnimationFrame(id);
  }, [activo, gl, setDpr]);
  return null;
}

class Red extends Component<{ children: ReactNode; onError: () => void }, { roto: boolean }> {
  state = { roto: false };
  static getDerivedStateFromError() {
    return { roto: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.roto ? null : this.props.children;
  }
}

export default function Frasco({ pose, activo, movil, onReady, onTip, onError }: FrascoProps) {
  const [dpr] = useState(() => Math.min(window.devicePixelRatio || 1, movil ? 1.6 : 1.75));
  return (
    <Red onError={onError}>
      <Canvas
        dpr={dpr}
        frameloop={activo ? "always" : "never"}
        camera={{ fov: 22, position: [0, 0, 12], near: 1, far: 40 }}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        resize={{ scroll: false, debounce: 120 }}
        style={{ pointerEvents: "none" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.transmissionResolutionScale = movil ? 0.6 : 0.8;
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            onError();
          });
        }}
      >
        <BottleScene
          pose={pose}
          logoUrl={asset("images/logo-frasco.png")}
          quality={movil ? "medio" : "alto"}
          onReady={onReady}
          onTip={onTip}
        />
        <Rendimiento activo={activo} />
      </Canvas>
    </Red>
  );
}
