"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildBottle, buildLabel } from "./geometry";
import { buildStudio } from "./studio";
import type { BottlePose } from "./pose";

const BOTTLE_HEIGHT = 3.635;
const BOTTLE_CENTER = 0.8175;
const TIP_Y = -0.7;

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};
const lerp = THREE.MathUtils.lerp;

/** Posición, tamaño y ritmo de las gotas que flotan alrededor del frasco. */
const DROPS: [x: number, y: number, z: number, size: number, phase: number][] = [
  [-1.32, 1.35, -0.4, 0.105, 0],
  [1.28, 0.35, 0.5, 0.135, 1.7],
  [-1.12, -0.55, 0.7, 0.085, 3.1],
  [1.02, 1.95, -0.7, 0.07, 4.2],
  [-1.5, 0.35, -1, 0.06, 5.3],
  [1.45, -0.85, -0.5, 0.09, 2.4],
  [-0.92, 2.35, 0.2, 0.05, 0.9],
];

/**
 * El lienzo es transparente (detrás está la página), así que el vidrio resuelve
 * su propia opacidad: donde hay esmalte es sólido y donde no, deja pasar el
 * fondo con el reflejo rojizo que hace la base gruesa de un frasco real.
 */
const GLASS_BODY = /* glsl */ `
  #include <transmission_fragment>
  float solid = smoothstep(0.55, 0.97, transmitted.a);
  float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.2);
  float up = clamp((vLocal.y + 1.0) / 0.27, 0.0, 1.0);
  float isBase = 1.0 - step(-0.5, vLocal.y);
  float mirror = smoothstep(0.38, 0.98, up) * isBase;
  float caustic = exp(-pow((up - 0.2) / 0.07, 2.0)) * isBase;
  vec3 clearTint = mix(vec3(0.46, 0.13, 0.14), vec3(0.075, 0.002, 0.008), max(mirror, rim * 0.7));
  clearTint += vec3(1.0, 0.62, 0.56) * caustic * 0.55;
  float clearAlpha = clamp(0.2 + mirror * 0.75 + rim * 0.5 + caustic * 0.35, 0.0, 1.0);
  // Los bordes curvos del vidrio concentran el color.
  vec3 body = transmitted.rgb * mix(1.0, 0.42, rim);
  // Quita el halo claro en el límite entre esmalte y vidrio.
  body = mix(vec3(0.045, 0.0, 0.004), body, smoothstep(0.84, 0.995, transmitted.a));
  totalDiffuse = mix(clearTint, body, solid);
  material.transmissionAlpha = 1.0;
  float glassAlpha = mix(clearAlpha, 1.0, solid);
`;

const GLASS_ALPHA = /* glsl */ `
  #include <dithering_fragment>
  float shine = max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b));
  float finalAlpha = clamp(max(glassAlpha, shine * 1.4), 0.0, 1.0);
  gl_FragColor = vec4(gl_FragColor.rgb * finalAlpha, finalAlpha);
`;

export interface BottleSceneProps {
  pose: { current: BottlePose };
  logoUrl: string;
  quality: "alto" | "medio";
  /** Congela el tiempo para capturar imágenes fijas. */
  frozen?: boolean;
  onReady?: () => void;
  onTip?: (x: number) => void;
}

export default function BottleScene({
  pose,
  logoUrl,
  quality,
  frozen = false,
  onReady,
  onTip,
}: BottleSceneProps) {
  const { gl, scene, size, camera } = useThree();
  const root = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const brush = useRef<THREE.Group>(null);
  const hang = useRef<THREE.Mesh>(null);
  const drops = useRef<THREE.Group>(null);
  const key = useRef<THREE.PointLight>(null);
  const readyFrames = useRef(0);

  const geo = useMemo(() => buildBottle(quality), [quality]);
  const label = useMemo(() => buildLabel(0.86, 0.74, -0.08), []);

  const mat = useMemo(() => {
    const lacquer = new THREE.MeshPhysicalMaterial({
      color: "#5a0217",
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 0.6,
    });
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      roughness: 0,
      ior: 1.5,
      transmission: 1,
      thickness: 0.42,
      attenuationColor: new THREE.Color("#f0c0bb"),
      attenuationDistance: 2.4,
      envMapIntensity: 1.25,
      specularIntensity: 1,
    });
    glass.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;")
        .replace("#include <transmission_fragment>", GLASS_BODY)
        .replace("#include <dithering_fragment>", GLASS_ALPHA);
    };
    const gold = new THREE.MeshStandardMaterial({
      color: "#e8c08a",
      metalness: 1,
      roughness: 0.17,
      envMapIntensity: 1.05,
    });
    const stem = new THREE.MeshPhysicalMaterial({
      color: "#1a0508",
      roughness: 0.25,
      clearcoat: 1,
      envMapIntensity: 0.9,
    });
    const print = new THREE.MeshStandardMaterial({
      color: "#f0cb92",
      metalness: 0.9,
      roughness: 0.32,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      envMapIntensity: 1.5,
      emissive: "#a8763a",
      emissiveIntensity: 0.35,
    });
    return { lacquer, glass, gold, stem, print };
  }, []);

  useEffect(() => {
    const env = buildStudio(gl);
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    let alive = true;
    new THREE.TextureLoader().load(logoUrl, (texture) => {
      if (!alive) return texture.dispose();
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      mat.print.map = texture;
      mat.print.emissiveMap = texture;
      mat.print.opacity = 1;
      mat.print.needsUpdate = true;
    });
    return () => {
      alive = false;
    };
  }, [logoUrl, mat]);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mat).forEach((m) => m.dispose());
      label.dispose();
    },
    [geo, mat, label],
  );

  useFrame((state, delta) => {
    const p = pose.current;
    const t = frozen ? 0 : state.clock.elapsedTime;
    const cam = camera as THREE.PerspectiveCamera;
    const perPx =
      (2 * cam.position.z * Math.tan((cam.fov * Math.PI) / 360)) / size.height;
    const toX = (x: number) => (x - size.width / 2) * perPx;
    const toY = (y: number) => (size.height / 2 - y) * perPx;

    const g = root.current;
    const s = spin.current;
    const b = brush.current;
    if (!g || !s || !b) return;

    const scale = (p.h * perPx) / BOTTLE_HEIGHT;
    const float = Math.sin(t * 0.8) * 0.035;
    g.scale.setScalar(scale);
    g.position.set(toX(p.x), toY(p.y) - BOTTLE_CENTER * scale + float * scale, 0);

    s.rotation.y = -0.3 + Math.sin(t * 0.45) * 0.24 + p.turn + p.px * 0.22;
    s.rotation.x = 0.07 + p.py * 0.05;
    s.rotation.z = Math.sin(t * 0.6) * 0.018 - 0.045 * (1 - p.open);

    // ---- Pincel: desenrosca, sube, se inclina y pinta. ----
    const lift = ease(p.open / 0.6);
    const tilt = ease((p.open - 0.45) / 0.55);
    const strokeX = (toX(p.stroke.x + p.stroke.w * p.sweep) - g.position.x) / scale;
    const strokeY = (toY(p.stroke.y) - g.position.y) / scale;
    const restX = 0.62;
    const restY = 1.86 + Math.sin(t * 0.9) * 0.04;
    const tipX = lerp(strokeX, restX, p.dock);
    const tipY = lerp(strokeY, restY, p.dock);
    b.position.set(
      lerp(0, tipX, tilt),
      lerp(lerp(TIP_Y, 1.62, lift), tipY, tilt),
      lerp(0, 0.75, tilt),
    );
    const press = Math.sin(clamp(p.sweep) * Math.PI) * 0.12;
    const angle = lerp(-0.66 - press, -0.5, p.dock);
    b.rotation.set(0, 0, angle * tilt + s.rotation.z * (1 - tilt));
    b.rotation.y = s.rotation.y * (1 - tilt) - lift * 3.2 * (1 - tilt);

    if (hang.current) {
      const cycle = (t * 0.42) % 1;
      const grow = ease(cycle / 0.55);
      const fall = clamp((cycle - 0.62) / 0.38);
      const visible = p.dock * ease((p.open - 0.9) / 0.1);
      const r = 0.052 * grow * visible * (fall >= 1 ? 0 : 1);
      hang.current.scale.set(r, r * (1.1 + grow * 0.35), r);
      hang.current.position.set(
        b.position.x,
        b.position.y - 0.03 - grow * 0.05 - fall * fall * 3.4,
        b.position.z,
      );
      hang.current.visible = r > 0.001;
    }

    if (drops.current) {
      drops.current.visible = p.drops > 0.01;
      drops.current.children.forEach((child, i) => {
        const [x, y, z, r, phase] = DROPS[i];
        const out = 1 + (1 - p.drops) * 0.6;
        child.position.set(
          x * out,
          y + Math.sin(t * 0.7 + phase) * 0.09 - (1 - p.drops) * (1.2 + r * 14),
          z,
        );
        child.rotation.z = Math.sin(t * 0.5 + phase) * 0.35;
        child.scale.setScalar(r * ease(p.drops * 1.6));
      });
    }

    // Luz dinámica: recorre el frasco despacio y responde al puntero.
    scene.environmentRotation.set(0, Math.sin(t * 0.32) * 0.22 + p.px * 0.18, 0);
    if (key.current) {
      key.current.position.set(
        g.position.x + Math.sin(t * 0.7) * 2.2 + p.px * 1.5,
        g.position.y + (1.6 + Math.cos(t * 0.5)) * scale,
        3.2,
      );
    }

    if (onTip) {
      const tipWorld = g.position.x + b.position.x * scale;
      onTip(tipWorld / perPx + size.width / 2);
    }

    if (readyFrames.current < 3 && ++readyFrames.current === 3) onReady?.();
    void delta;
  });

  return (
    <>
      <pointLight ref={key} color="#ffd9c4" intensity={9} distance={12} decay={1.6} />
      <group ref={root}>
        <group ref={spin}>
          <mesh geometry={geo.liquid} material={mat.lacquer} />
          <mesh geometry={geo.residue} material={mat.lacquer} />
          <mesh geometry={geo.glass} material={mat.glass} />
          <mesh geometry={label} material={mat.print} renderOrder={3} />
        </group>
        <group ref={brush}>
          <group position={[0, -TIP_Y, 0]}>
            <mesh geometry={geo.cap} material={mat.gold} />
            <mesh geometry={geo.stem} material={mat.stem} />
            <mesh geometry={geo.bristles} material={mat.lacquer} />
          </group>
        </group>
        <mesh ref={hang} geometry={geo.drop} material={mat.lacquer} visible={false} />
        <group ref={drops}>
          {DROPS.map((_, i) => (
            <mesh key={i} geometry={geo.drop} material={mat.lacquer} />
          ))}
        </group>
      </group>
      <Sparkles pose={pose} count={quality === "alto" ? 150 : 80} frozen={frozen} />
    </>
  );
}

const SPARK_VERTEX = /* glsl */ `
  attribute float seed;
  uniform float time;
  uniform float ratio;
  uniform float strength;
  varying float glow;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + time * (0.05 + seed * 0.09) + 4.0, 8.0) - 4.0;
    p.x += sin(time * 0.4 + seed * 40.0) * 0.14;
    float blink = pow(0.5 + 0.5 * sin(time * (1.2 + seed * 2.4) + seed * 90.0), 5.0);
    glow = (0.12 + blink) * strength;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (2.0 + seed * 7.0 + blink * 6.0) * ratio * (12.0 / -mv.z);
  }
`;

const SPARK_FRAGMENT = /* glsl */ `
  varying float glow;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float core = smoothstep(0.16, 0.0, d);
    float halo = smoothstep(0.5, 0.0, d) * 0.28;
    float star = max(0.0, 1.0 - abs(c.x * c.y) * 260.0) * smoothstep(0.5, 0.05, d) * 0.4;
    float a = (core + halo + star) * glow;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(0.93, 0.70, 0.40), vec3(1.0, 0.94, 0.84), core), a);
  }
`;

function Sparkles({
  pose,
  count,
  frozen,
}: {
  pose: { current: BottlePose };
  count: number;
  frozen: boolean;
}) {
  const { size, viewport } = useThree();
  const geometry = useMemo(() => {
    // Pseudoaleatorio determinista: misma composición en cada visita.
    const rand = (i: number, k: number) => {
      const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const position = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      position[i * 3] = rand(i, 1) * 2 - 1;
      position[i * 3 + 1] = rand(i, 2) * 8 - 4;
      position[i * 3 + 2] = rand(i, 3) * 4 - 2.4;
      seed[i] = rand(i, 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(position, 3));
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SPARK_VERTEX,
        fragmentShader: SPARK_FRAGMENT,
        uniforms: { time: { value: 0 }, ratio: { value: 1 }, strength: { value: 1 } },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const points = useRef<THREE.Points>(null);
  useFrame((state) => {
    material.uniforms.time.value = frozen ? 7.3 : state.clock.elapsedTime + 7.3;
    material.uniforms.ratio.value = state.gl.getPixelRatio();
    material.uniforms.strength.value = pose.current.spark;
    if (points.current) {
      points.current.visible = pose.current.spark > 0.01;
      points.current.scale.x = (viewport.width * size.width) / size.width / 1.9;
    }
  });

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
}
