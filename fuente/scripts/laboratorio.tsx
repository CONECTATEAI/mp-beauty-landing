// Banco de pruebas del frasco: también genera las imágenes de respaldo.
import { createRoot } from "react-dom/client";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import BottleScene from "../src/components/bottle/BottleScene";
import { createPose } from "../src/components/bottle/pose";

const q = new URLSearchParams(location.search);
const n = (k: string, d: number) => Number(q.get(k) ?? d);
document.body.style.cssText = "margin:0;background:" + (q.get("bg") ?? "transparent");
const pose = { current: createPose() };
const W = innerWidth, H = innerHeight;
Object.assign(pose.current, {
  x: W * n("x", 0.5), y: H * n("y", 0.5), h: H * n("h", 0.8),
  turn: n("turn", 0), open: n("open", 0), sweep: n("sweep", 0), dock: n("dock", 0),
  drops: n("drops", 0), spark: n("spark", 0),
  stroke: { x: W * n("sx", 0.1), y: H * n("sy", 0.25), w: W * n("sw", 0.8) },
});
const root = document.createElement("div");
root.style.cssText = "position:fixed;inset:0";
document.body.append(root);
createRoot(root).render(
  <Canvas
    dpr={n("dpr", 1)}
    camera={{ fov: 22, position: [0, 0, 12], near: 1, far: 40 }}
    gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
    onCreated={({ gl }) => {
      gl.toneMapping = THREE.NeutralToneMapping;
      gl.toneMappingExposure = 1.05;
    }}
  >
    <BottleScene pose={pose} logoUrl="/images/logo-frasco.png" quality="alto" frozen
      onReady={() => setTimeout(() => ((window as any).listo = true), 900)} />
  </Canvas>,
);
