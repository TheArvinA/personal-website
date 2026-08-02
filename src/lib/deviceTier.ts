/**
 * Device capability tiering for the particle head (Phase 6 — mobile).
 *
 * Before this module the head was gated OFF entirely below 768px
 * (`HeadLayer`'s old `small` check), so phones only ever saw the static
 * gradient fallback. The head is now rendered on mobile too, but with a
 * reduced particle budget and a capped device-pixel-ratio, because the desktop
 * budget (20k base + 165k candidate pool = 185k surface samples) is both a
 * multi-second main-thread stall at load AND far more fill-rate than a phone
 * GPU can spend on an additively-blended point cloud.
 *
 * Three tiers:
 *   "desktop"  — full budget, mouse steering.
 *   "mobile"   — reduced budget + capped DPR + touch drag steering.
 *   "fallback" — no WebGL canvas at all (static gradient). Reserved for
 *                reduced-motion users and browsers without WebGL.
 *
 * Reduced-motion deliberately still routes to "fallback" rather than to a
 * motionless head: the implementation plan (§5, reduced-motion note) treats the
 * static gradient as the reduced-motion experience, and Work falls back to its
 * visible project list there.
 */

export type DeviceTier = "desktop" | "mobile" | "fallback";

/** Per-tier particle + render budget, consumed by HeadCanvas and ParticleHead. */
export interface ParticleBudget {
  /** Always-visible base particles spread over the whole head. */
  count: number;
  /** Extra uniform samples, filtered down to the zones by `zoneKeep`. */
  pool: number;
  /** Upper bound passed to R3F's `dpr` — the real cost driver on retina phones. */
  dprMax: number;
  /** `uSize` uniform: point sprite size. Smaller framebuffer → smaller points. */
  pointSize: number;
  /** MSAA. Pointless on an additive point cloud and expensive on mobile. */
  antialias: boolean;
}

/**
 * Mobile keeps the SAME base:pool ratio as desktop (1 : 8.25) so the zone
 * density "pop" reads identically — only the absolute count drops. 7000/57750
 * is ~35% of desktop, chosen against the screen-area ratio (a 390x844 phone is
 * ~25% of a 1440x900 desktop), so perceived particle density per screen area
 * stays close to the tuned desktop look rather than looking sparse.
 */
export const PARTICLE_BUDGET: Record<"desktop" | "mobile", ParticleBudget> = {
  desktop: {
    count: 20000,
    pool: 165000,
    dprMax: 1.75,
    pointSize: 2.4,
    antialias: true,
  },
  mobile: {
    count: 7000,
    pool: 57750,
    dprMax: 1.5,
    pointSize: 2.2,
    antialias: false,
  },
};

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext("webgl") || c.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

/**
 * True when the primary input is a finger/stylus rather than a mouse.
 *
 * `(pointer: coarse)` is the correct signal here, NOT viewport width: a narrow
 * desktop window is still a mouse (keep hover steering), and a large tablet is
 * still touch (needs drag steering). Width is used only as the perf hint below.
 */
export function isCoarsePointer(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

/** Viewport width under which we assume a phone-class GPU/thermal budget. */
export const MOBILE_MAX_WIDTH = 900;

/**
 * Resolve the render tier for the current device. Called on mount and on
 * resize (a desktop window dragged narrow drops to the mobile budget, which is
 * the safe direction — it never upgrades a phone into the desktop budget,
 * since `isCoarsePointer` stays true).
 */
export function detectTier(): DeviceTier {
  if (prefersReducedMotion() || !webglAvailable()) return "fallback";
  const narrow = window.innerWidth < MOBILE_MAX_WIDTH;
  return narrow || isCoarsePointer() ? "mobile" : "desktop";
}

/** Budget for a tier. "fallback" never renders a canvas, so it maps to mobile. */
export function budgetFor(tier: DeviceTier): ParticleBudget {
  return tier === "desktop" ? PARTICLE_BUDGET.desktop : PARTICLE_BUDGET.mobile;
}
