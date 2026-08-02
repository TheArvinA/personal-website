"use client";

import { Canvas } from "@react-three/fiber";
import { ParticleHead } from "./ParticleHead";
import { RotateHint } from "./RotateHint";
import { budgetFor, type DeviceTier } from "@/lib/deviceTier";

/**
 * The WebGL canvas. Kept intentionally thin so it can be dynamically
 * imported with ssr:false from HeadLayer. No lights needed — the points
 * use an unlit additive shader.
 *
 * Everything perf-sensitive is tier-driven (Phase 6): DPR is the single biggest
 * cost on a 3x-density phone screen, and MSAA is wasted on an additively
 * blended point cloud, so mobile drops both.
 */
export default function HeadCanvas({ tier }: { tier: DeviceTier }) {
  const budget = budgetFor(tier);

  return (
    <Canvas
      dpr={[1, budget.dprMax]}
      gl={{
        antialias: budget.antialias,
        alpha: true,
        powerPreference: "high-performance",
      }}
      camera={{ position: [0, 0, 3.6], fov: 38 }}
      style={{ width: "100%", height: "100%" }}
    >
      <ParticleHead tier={tier} />
      <RotateHint />
    </Canvas>
  );
}
