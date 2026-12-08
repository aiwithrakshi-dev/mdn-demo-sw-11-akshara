// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { prefersReducedMotion } from "../../motion/tokens";

function shouldUsePosterFallback(): boolean {
  if (typeof window === "undefined") return true;
  if (prefersReducedMotion()) return true;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4) return true;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
  } catch {
    return true;
  }
  return false;
}

function makeTileTexture(letter: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#E9DCC5";
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.fillStyle = fg;
    ctx.font = "700 132px 'Baloo 2', 'Baloo Tamma 2', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(letter, 128, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function WoodenScene({ pointerX, pointerY }: { pointerX: number; pointerY: number }) {
  const groupRef = useRef<THREE.Group>(null);

  const textures = useMemo(
    () => [
      makeTileTexture("ಅ", "#FFFFFF", "#1E7A4C"),
      makeTileTexture("अ", "#FFFFFF", "#2F7BBF"),
      makeTileTexture("A", "#FFFFFF", "#C2385A"),
    ],
    []
  );

  useEffect(() => {
    return () => {
      textures.forEach((t) => t.dispose());
    };
  }, [textures]);

  useFrame(({ invalidate }) => {
    if (!groupRef.current) return;
    // Gentle pointer tilt up to 6 degrees (0.104 rad)
    const targetRotY = pointerX * 0.1;
    const targetRotX = -pointerY * 0.08;
    groupRef.current.rotation.y += (targetRotY - groupRef.current.rotation.y) * 0.12;
    groupRef.current.rotation.x += (targetRotX - groupRef.current.rotation.x) * 0.12;
    if (
      Math.abs(targetRotY - groupRef.current.rotation.y) > 0.002 ||
      Math.abs(targetRotX - groupRef.current.rotation.x) > 0.002
    ) {
      invalidate();
    }
  });

  const beadPositions = [-1.4, -0.95, -0.5, -0.05, 0.75, 1.2];

  return (
    <group ref={groupRef}>
      {/* Three wooden letter tiles clicking together */}
      {[-1.35, 0, 1.35].map((x, idx) => (
        <group key={idx} position={[x, 0.35 + (idx === 1 ? 0.12 : 0), idx === 1 ? 0.15 : 0]} rotation={[0, (idx - 1) * -0.1, 0]}>
          <RoundedBox args={[1.15, 1.15, 0.24]} radius={0.14} smoothness={3}>
            <meshStandardMaterial color="#F6EDDD" roughness={0.72} metalness={0.05} />
          </RoundedBox>
          <mesh position={[0, 0, 0.125]}>
            <planeGeometry args={[1.02, 1.02]} />
            <meshStandardMaterial map={textures[idx]} roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Abacus rod + sliding beads in Courtyard Classroom tokens */}
      <mesh position={[0, -0.78, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 3.6, 16]} />
        <meshStandardMaterial color="#8A5D00" roughness={0.65} />
      </mesh>
      {beadPositions.map((bx, i) => (
        <mesh key={i} position={[bx, -0.78, 0]}>
          <sphereGeometry args={[0.17, 20, 20]} />
          <meshStandardMaterial
            color={i < 4 ? "#F2A900" : "#1E7A4C"}
            roughness={0.55}
            metalness={0.05}
          />
        </mesh>
      ))}

      <ContactShadows position={[0, -1.25, 0]} opacity={0.28} scale={7} blur={2.4} far={3} />
    </group>
  );
}

function PosterFallback() {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center rounded-xl border p-6"
      style={{ backgroundColor: "var(--surface-2)", borderColor: "var(--line)" }}
      role="img"
      aria-label="Wooden letter tiles showing Kannada ಅ, Hindi अ, and English A above counting beads"
    >
      <div className="flex items-center gap-4">
        {[
          { sym: "ಅ", color: "#1E7A4C" },
          { sym: "अ", color: "#2F7BBF" },
          { sym: "A", color: "#C2385A" },
        ].map((t) => (
          <div
            key={t.sym}
            className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 text-4xl font-bold"
            style={{
              backgroundColor: "#FFFFFF",
              borderColor: "#E9DCC5",
              color: t.color,
              boxShadow: "var(--shadow-tile)",
              fontFamily: "var(--font-display)",
            }}
          >
            {t.sym}
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-2">
        <div className="h-1.5 w-8 rounded-full" style={{ backgroundColor: "#8A5D00" }} />
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-5 w-5 rounded-full" style={{ backgroundColor: "#F2A900" }} />
        ))}
        <div className="h-1.5 w-6 rounded-full" style={{ backgroundColor: "#8A5D00" }} />
        {[0, 1].map((i) => (
          <span key={i} className="h-5 w-5 rounded-full" style={{ backgroundColor: "#1E7A4C" }} />
        ))}
      </div>
    </div>
  );
}

export function LettersIntoWords({ className = "h-72 w-full" }: { className?: string }) {
  const [fallback, setFallback] = useState(true);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setFallback(shouldUsePosterFallback());
  }, []);

  if (fallback) {
    return (
      <div className={className}>
        <PosterFallback />
      </div>
    );
  }

  return (
    <div
      className={`${className} overflow-hidden rounded-xl border`}
      style={{ backgroundColor: "var(--surface-2)", borderColor: "var(--line)" }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        setPointer({ x: nx, y: ny });
      }}
      onPointerLeave={() => setPointer({ x: 0, y: 0 })}
    >
      <Suspense fallback={<PosterFallback />}>
        <Canvas dpr={[1, 1.5]} frameloop="demand" camera={{ position: [0, 0.2, 4.4], fov: 38 }}>
          <ambientLight intensity={0.85} />
          <directionalLight position={[4, 6, 5]} intensity={1.1} />
          <WoodenScene pointerX={pointer.x} pointerY={pointer.y} />
        </Canvas>
      </Suspense>
    </div>
  );
}

export default LettersIntoWords;
