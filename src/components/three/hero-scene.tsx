"use client";

import { Billboard, Edges, Environment, Float, Lightformer, PerformanceMonitor, Sparkles } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { AnimationIntensity } from "@/lib/types";
import { seededRandom } from "@/lib/utils";

export interface HeroSceneProps {
  colors: { primary: string; secondary: string; highlight: string };
  intensity: AnimationIntensity;
  /** Render one still frame and stop (prefers-reduced-motion). */
  still: boolean;
  isMobile: boolean;
  onReady?: () => void;
}

const QUALITY = {
  low: { particles: 220, sparkles: 40, bloom: false },
  medium: { particles: 480, sparkles: 70, bloom: true },
  high: { particles: 760, sparkles: 100, bloom: true },
} as const;

/** Shared pointer state from window events (canvas itself ignores pointer events). */
const pointer = { x: 0, y: 0 };

function makeGlowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// -----------------------------------------------------------------------------
// Scene pieces
// -----------------------------------------------------------------------------

/** Bright, un-tonemapped colour so a mesh feeds the bloom pass. */
const glow = (hex: string, k = 1.8) => new THREE.Color(hex).multiplyScalar(k);

const DARK_GLASS = { color: "#1b130e", metalness: 0.55, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.3, envMapIntensity: 1.3 } as const;

/** A floating glass platform with glowing edges: one tier of the stack. */
function Slab({ y, color }: { y: number; color: string }) {
  const edge = useMemo(() => glow(color, 2.2), [color]);
  return (
    <mesh position={[0, y, 0]}>
      <boxGeometry args={[3, 0.1, 2.1]} />
      <meshPhysicalMaterial {...DARK_GLASS} transparent opacity={0.82} />
      <Edges color={edge} toneMapped={false} />
    </mesh>
  );
}

/** Frontend tier: a browser window with a little page layout inside. */
function BrowserWindow({ y, colors }: { y: number; colors: HeroSceneProps["colors"] }) {
  const c = useMemo(
    () => ({ edge: glow(colors.highlight, 2), hero: glow(colors.primary, 1.1), card: glow(colors.highlight, 0.9), nav: glow("#fff1e0", 0.7) }),
    [colors.highlight, colors.primary],
  );
  const z = 0.035; // just in front of the window face
  return (
    <group position={[0, y + 0.68, -0.25]}>
      <mesh>
        <boxGeometry args={[1.9, 1.2, 0.06]} />
        <meshPhysicalMaterial {...DARK_GLASS} />
        <Edges color={c.edge} toneMapped={false} />
      </mesh>
      {/* title bar + traffic lights */}
      <mesh position={[0, 0.5, z]}>
        <planeGeometry args={[1.9, 0.18]} />
        <meshBasicMaterial color="#2a1d15" />
      </mesh>
      {["#ff5f57", "#febc2e", "#28c840"].map((col, i) => (
        <mesh key={col} position={[-0.82 + i * 0.1, 0.5, z + 0.002]}>
          <circleGeometry args={[0.028, 16]} />
          <meshBasicMaterial color={glow(col, 1.3)} toneMapped={false} />
        </mesh>
      ))}
      {/* nav, hero block, three cards */}
      <mesh position={[-0.35, 0.3, z]}>
        <planeGeometry args={[1.0, 0.06]} />
        <meshBasicMaterial color={c.nav} toneMapped={false} transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.05, z]}>
        <planeGeometry args={[1.66, 0.34]} />
        <meshBasicMaterial color={c.hero} toneMapped={false} transparent opacity={0.75} />
      </mesh>
      {[-0.56, 0, 0.56].map((x) => (
        <mesh key={x} position={[x, -0.33, z]}>
          <planeGeometry args={[0.5, 0.3]} />
          <meshBasicMaterial color={c.card} toneMapped={false} transparent opacity={0.35} />
        </mesh>
      ))}
    </group>
  );
}

/** Backend tier: server units whose status lights blink out of phase. */
function Servers({ y, color, still }: { y: number; color: string; still: boolean }) {
  const leds = useRef<THREE.MeshBasicMaterial[]>([]);
  const on = useMemo(() => glow(color, 2.6), [color]);
  const off = useMemo(() => new THREE.Color(color).multiplyScalar(0.25), [color]);
  const edge = useMemo(() => glow(color, 1.8), [color]);
  useFrame(({ clock }) => {
    if (still) return;
    const t = clock.elapsedTime;
    leds.current.forEach((m, i) => m && m.color.copy(Math.sin(t * (2.2 + (i % 3) * 0.9) + i * 1.7) > 0.1 ? on : off));
  });
  let k = 0;
  return (
    <group position={[0, y, 0]}>
      {[-0.55, 0.55].map((x) => (
        <group key={x} position={[x, 0.53, 0]}>
          <mesh>
            <boxGeometry args={[0.72, 0.95, 0.72]} />
            <meshPhysicalMaterial {...DARK_GLASS} />
            <Edges color={edge} toneMapped={false} />
          </mesh>
          {[0.3, 0.1, -0.1, -0.3].map((ly) => {
            const idx = k++;
            return (
              <group key={ly} position={[0, ly, 0.362]}>
                <mesh position={[-0.06, 0, 0]}>
                  <planeGeometry args={[0.44, 0.045]} />
                  <meshBasicMaterial color="#3a2a20" />
                </mesh>
                <mesh position={[0.25, 0, 0.001]}>
                  <circleGeometry args={[0.03, 12]} />
                  <meshBasicMaterial
                    ref={(m) => {
                      if (m) leds.current[idx] = m;
                    }}
                    color={on}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
}

/** Database tier: the classic stacked-cylinder icon, with glowing rims. */
function Database({ y, color, x = 0, scale = 1 }: { y: number; color: string; x?: number; scale?: number }) {
  const rim = useMemo(() => glow(color, 2.2), [color]);
  return (
    <group position={[x, y + 0.16 * scale, 0]} scale={scale}>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, i * 0.27, 0]}>
          <mesh>
            <cylinderGeometry args={[0.46, 0.46, 0.22, 48]} />
            <meshPhysicalMaterial {...DARK_GLASS} />
          </mesh>
          <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.46, 0.012, 8, 64]} />
            <meshBasicMaterial color={rim} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Glowing beams between tiers, with requests travelling down and responses coming back up. */
function DataFlow({ top, bottom, colors, still }: { top: number; bottom: number; colors: HeroSceneProps["colors"]; still: boolean }) {
  const packets = useRef<THREE.Mesh[]>([]);
  const lanes = useMemo(
    () => [
      { x: -1.25, z: 0.75, down: true, speed: 0.32, offset: 0 },
      { x: -1.25, z: 0.75, down: false, speed: 0.32, offset: 0.5 },
      { x: 1.25, z: 0.75, down: true, speed: 0.26, offset: 0.25 },
      { x: 1.25, z: 0.75, down: false, speed: 0.26, offset: 0.75 },
    ],
    [],
  );
  const beam = useMemo(() => glow(colors.primary, 0.9), [colors.primary]);
  const req = useMemo(() => glow(colors.highlight, 3), [colors.highlight]);
  const res = useMemo(() => glow(colors.secondary, 3), [colors.secondary]);
  useFrame(({ clock }) => {
    const t = still ? 0 : clock.elapsedTime;
    lanes.forEach((l, i) => {
      const m = packets.current[i];
      if (!m) return;
      const p = (t * l.speed + l.offset) % 1;
      m.position.y = l.down ? top - (top - bottom) * p : bottom + (top - bottom) * p;
    });
  });
  const h = top - bottom;
  return (
    <group>
      {[-1.25, 1.25].map((x) => (
        <mesh key={x} position={[x, bottom + h / 2, 0.75]}>
          <cylinderGeometry args={[0.012, 0.012, h, 8]} />
          <meshBasicMaterial color={beam} toneMapped={false} transparent opacity={0.55} />
        </mesh>
      ))}
      {lanes.map((l, i) => (
        <mesh
          key={i}
          position={[l.x + (l.down ? -0.05 : 0.05), top, l.z]}
          ref={(m) => {
            if (m) packets.current[i] = m;
          }}
        >
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshBasicMaterial color={l.down ? req : res} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** A floating "</>" built from glowing bars. */
function CodeGlyph({ color, position }: { color: string; position: [number, number, number] }) {
  const c = useMemo(() => glow(color, 2.4), [color]);
  const bar = (key: string, x: number, y: number, rot: number, len: number) => (
    <mesh key={key} position={[x, y, 0]} rotation={[0, 0, rot]}>
      <boxGeometry args={[len, 0.05, 0.05]} />
      <meshBasicMaterial color={c} toneMapped={false} />
    </mesh>
  );
  const a = 0.62;
  return (
    <Float speed={1.6} rotationIntensity={0.4} floatIntensity={0.8} floatingRange={[-0.08, 0.08]}>
      <group position={position} scale={0.75}>
        {bar("l1", -0.42, 0.09, a, 0.31)}
        {bar("l2", -0.42, -0.09, -a, 0.31)}
        {bar("s", 0, 0, 1.2, 0.52)}
        {bar("r1", 0.42, 0.09, -a, 0.31)}
        {bar("r2", 0.42, -0.09, a, 0.31)}
      </group>
    </Float>
  );
}

/** Draw a tier chip (dot, title, detail) into a texture at 2× for crisp text. */
function makeLabelTexture(title: string, detail: string, color: string) {
  const W = 560;
  const H = 136;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const r = 26;
  ctx.beginPath();
  ctx.roundRect(3, 3, W - 6, H - 6, r);
  ctx.fillStyle = "rgba(18, 12, 9, 0.82)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(40, 50, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 25px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "5px";
  ctx.textBaseline = "middle";
  ctx.fillText(title.toUpperCase(), 64, 51);
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
  ctx.fillStyle = "rgba(255, 255, 255, 0.66)";
  ctx.font = "500 25px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(detail, 30, 95);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Tier name chip, drawn in the scene and always facing the camera. */
function TierLabel({ position, title, detail, color }: { position: [number, number, number]; title: string; detail: string; color: string }) {
  const texture = useMemo(() => makeLabelTexture(title, detail, color), [title, detail, color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <Billboard position={position}>
      <mesh renderOrder={10}>
        <planeGeometry args={[2.5, 2.5 * (136 / 560)]} />
        <meshBasicMaterial map={texture} transparent depthTest={false} depthWrite={false} color="#d9d2cc" />
      </mesh>
    </Billboard>
  );
}

/** The whole full-stack tower: frontend on top of the API, on top of the data. */
function FullStack({ colors, still, labels }: { colors: HeroSceneProps["colors"]; still: boolean; labels: boolean }) {
  const group = useRef<THREE.Group>(null);
  const Y = { front: 1.25, back: 0, data: -1.25 };
  useFrame(({ clock }) => {
    if (still || !group.current) return;
    const t = clock.elapsedTime;
    group.current.rotation.y = -0.55 + Math.sin(t * 0.25) * 0.32;
    group.current.position.y = -0.45 + Math.sin(t * 0.7) * 0.06;
  });
  return (
    <group ref={group} rotation={[0.3, -0.55, 0]} position={[0, -0.45, 0]} scale={0.72}>
      <Slab y={Y.front} color={colors.highlight} />
      <BrowserWindow y={Y.front} colors={colors} />
      <Slab y={Y.back} color={colors.primary} />
      <Servers y={Y.back} color={colors.primary} still={still} />
      <Slab y={Y.data} color={colors.secondary} />
      <Database y={Y.data} color={colors.secondary} x={-0.35} />
      <Database y={Y.data} color={colors.secondary} x={0.75} scale={0.7} />
      <DataFlow top={Y.front} bottom={Y.data} colors={colors} still={still} />
      <CodeGlyph color={colors.highlight} position={[1.1, Y.front + 1.5, 0.2]} />
      {labels && (
        <>
          {/* anchored just off each slab's front-left corner */}
          <TierLabel position={[-2.75, Y.front + 0.15, 1.05]} title="Frontend" detail="HTML · CSS · JavaScript · React" color={colors.highlight} />
          <TierLabel position={[-2.75, Y.back + 0.15, 1.05]} title="Backend" detail="Node.js · Express · REST APIs" color={colors.primary} />
          <TierLabel position={[-2.75, Y.data + 0.15, 1.05]} title="Database" detail="PostgreSQL · MySQL · MongoDB" color={colors.secondary} />
        </>
      )}
    </group>
  );
}

function Particles({ count, color, still }: { count: number; color: string; still: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const [geometry, texture] = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const random = seededRandom(1337 + count);
    for (let i = 0; i < count; i++) {
      // Points distributed in a thick spherical shell.
      const r = 3 + random() * 7;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.6;
      positions[i * 3 + 2] = r * Math.cos(phi) - 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return [geo, makeGlowTexture()] as const;
  }, [count]);
  useEffect(
    () => () => {
      geometry.dispose();
      texture.dispose();
    },
    [geometry, texture],
  );

  useFrame((_, dt) => {
    if (still || !ref.current) return;
    ref.current.rotation.y += dt * 0.015;
    ref.current.rotation.x += dt * 0.004;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        size={0.07}
        map={texture}
        color={color}
        transparent
        opacity={0.75}
        depthWrite={false}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function Glow({ color }: { color: string }) {
  const texture = useMemo(() => makeGlowTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite scale={[6, 6, 1]} position={[0, 0, -1.6]}>
      <spriteMaterial map={texture} color={color} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
}

/** Mouse parallax + scroll-out, smoothed with frame-rate independent damping. */
function Rig({ children, still }: { children: React.ReactNode; still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const viewport = useThree((s) => s.viewport);
  // Desktop: sit to the right of the headline. Narrow screens: centred, smaller.
  const wide = viewport.aspect > 1.15;
  const baseX = wide ? Math.min(viewport.width * 0.29, 4.1) : 0;
  const baseY = wide ? 0 : 1.1;
  const scale = wide ? 0.82 : 0.66;

  useFrame(({ camera }, dt) => {
    const g = group.current;
    if (!g) return;
    if (still) {
      g.position.set(baseX, baseY, 0);
      return;
    }
    const scrollP = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.2);
    const damp = THREE.MathUtils.damp;
    g.rotation.y = damp(g.rotation.y, pointer.x * 0.45, 3, dt);
    g.rotation.x = damp(g.rotation.x, -pointer.y * 0.25 + scrollP * 0.4, 3, dt);
    g.position.x = damp(g.position.x, baseX, 3, dt);
    g.position.y = damp(g.position.y, baseY + scrollP * 1.8, 4, dt);
    camera.position.x = damp(camera.position.x, pointer.x * 0.35, 2, dt);
    camera.position.y = damp(camera.position.y, pointer.y * 0.25, 2, dt);
    camera.lookAt(0, 0, 0);
  });

  return (
    <group ref={group} scale={scale} position={[baseX, baseY, 0]}>
      {children}
    </group>
  );
}

// -----------------------------------------------------------------------------
// Canvas
// -----------------------------------------------------------------------------

export default function HeroScene({ colors, intensity, still, isMobile, onReady }: HeroSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const maxDpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, isMobile ? 1.25 : 1.5);
  const [dpr, setDpr] = useState(maxDpr);

  const q = QUALITY[intensity];
  const [bloom, setBloom] = useState<boolean>(q.bloom && !isMobile);
  const particles = isMobile ? Math.round(q.particles * 0.45) : q.particles;
  const sparkles = isMobile ? Math.round(q.sparkles * 0.5) : q.sparkles;

  // Pause rendering whenever the hero is off-screen or the tab is hidden.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let inView = true;
    const update = () => setVisible(inView && document.visibilityState === "visible");
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    if (!still) window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pointermove", onMove);
    };
  }, [still]);


  return (
    <div ref={containerRef} className="absolute inset-0" aria-hidden="true">
      <Canvas
        dpr={dpr}
        frameloop={still ? "demand" : visible ? "always" : "never"}
        camera={{ position: [0, 0, 8], fov: 42, near: 0.1, far: 60 }}
        gl={{ antialias: !isMobile && !bloom, alpha: true, powerPreference: "high-performance", stencil: false }}
        style={{ pointerEvents: "none" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.1;
          // Give the first frame time to render before fading in.
          requestAnimationFrame(() => onReady?.());
        }}
      >
        <PerformanceMonitor
          onDecline={() => {
            setDpr(1);
            setBloom(false);
          }}
          onIncline={() => setDpr(maxDpr)}
          flipflops={3}
          onFallback={() => {
            setDpr(1);
            setBloom(false);
          }}
        />
        <ambientLight intensity={0.2} />
        <directionalLight position={[4, 5, 6]} intensity={1.2} color="#fff1e0" />
        <pointLight position={[-5, 3, 2]} intensity={14} distance={14} color={colors.primary} />
        <pointLight position={[5, -3, 1]} intensity={10} distance={14} color={colors.secondary} />

        {/* Warm studio lighting for the metal to mirror, rendered once into a tiny environment map. */}
        <Environment resolution={128} frames={1}>
          <color attach="background" args={["#3a1a0a"]} />
          <Lightformer form="rect" intensity={4} color={colors.highlight} position={[-4, 3, -2]} scale={[7, 2.2, 1]} />
          <Lightformer form="rect" intensity={3.2} color={colors.primary} position={[5, 0, -1]} scale={[3, 6, 1]} />
          <Lightformer form="rect" intensity={2.6} color={colors.secondary} position={[-5, -2, 1]} scale={[3, 5, 1]} />
          <Lightformer form="rect" intensity={2.6} color="#fff4e6" position={[1.5, 4.5, 2]} rotation={[Math.PI / 2, 0, 0.4]} scale={[6, 1.2, 1]} />
          <Lightformer form="rect" intensity={1.6} color={colors.primary} position={[0, -4.5, 2]} scale={[9, 1, 1]} />
          <Lightformer form="circle" intensity={1.4} color="#ffd9a8" position={[2, 1, 6]} scale={3} />
          <Lightformer form="rect" intensity={1.4} color={colors.secondary} position={[0, 1, -6]} scale={[10, 6, 1]} />
        </Environment>

        <Particles count={particles} color={colors.highlight} still={still} />
        <Rig still={still}>
          <Glow color={colors.primary} />
          <FullStack colors={colors} still={still} labels={!isMobile} />
          <Sparkles count={sparkles} scale={[6.5, 5.5, 4]} size={2.4} speed={still ? 0 : 0.3} opacity={0.8} color={colors.highlight} noise={0.6} />
        </Rig>

        {bloom && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={0.55} luminanceSmoothing={0.2} intensity={0.85} radius={0.7} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
