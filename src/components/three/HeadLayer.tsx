"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useSectionObserver } from "@/hooks/useSectionObserver";
import { useInteractionStore } from "@/lib/interactionStore";
import { detectTier, isCoarsePointer, type DeviceTier } from "@/lib/deviceTier";

// Load the WebGL canvas client-side only (Three.js has no SSR).
const HeadCanvas = dynamic(() => import("./HeadCanvas"), { ssr: false });

/**
 * Fixed, behind-the-DOM 3D layer for the whole site.
 *
 * Phase 6 (mobile): this used to hard-gate the head off below 768px, which is
 * why phones only ever saw the gradient. Mobile now renders the real head on a
 * reduced particle budget (see `deviceTier.ts`); only reduced-motion and
 * missing-WebGL still fall back to the static gradient.
 *
 * The layer also publishes `isTouch` into the interaction store, which is what
 * switches the explore stage from cursor steering to drag steering.
 */
export function HeadLayer() {
  // Section tracking runs regardless of render mode so the store stays warm.
  useSectionObserver();

  const [tier, setTier] = useState<DeviceTier | "pending">("pending");

  useEffect(() => {
    const decide = () => {
      setTier(detectTier());
      useInteractionStore.getState().setIsTouch(isCoarsePointer());
    };
    decide();
    window.addEventListener("resize", decide);
    return () => window.removeEventListener("resize", decide);
  }, []);

  return (
    <div
      aria-hidden
      className="fixed inset-0 -z-10 pointer-events-none"
      // 100svh (not 100vh) so the head is centred in the VISIBLE viewport on
      // mobile rather than in the taller layout viewport hidden behind the
      // browser chrome. svh is static, so unlike dvh it never resizes the
      // drawing buffer mid-scroll as the URL bar collapses. Width is 100% (not
      // 100vw) so a desktop scrollbar can't push the canvas into overflow.
      style={{ width: "100%", height: "100svh" }}
    >
      {(tier === "desktop" || tier === "mobile") && <HeadCanvas tier={tier} />}
      {tier === "fallback" && <StaticFallback />}
    </div>
  );
}

/**
 * Static background for reduced-motion / no-WebGL. Replace with an exported 3/4
 * particle-head PNG at /head-fallback.png once the scene is dialed in:
 *   <img src="/head-fallback.png" alt="" className="h-full w-full object-cover opacity-70" />
 */
function StaticFallback() {
  return (
    <div
      className="h-full w-full"
      style={{
        background:
          "radial-gradient(closest-side at 50% 42%, rgba(64,224,208,0.16), rgba(64,224,208,0.05) 45%, transparent 70%)",
      }}
    />
  );
}
