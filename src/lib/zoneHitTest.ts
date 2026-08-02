import type { ZoneScreen } from "@/lib/interactionStore";
import { ZONE_COUNT } from "@/lib/regions";
import {
  FACING_MIN,
  HIT_THRESHOLD,
  HIT_INNER_FACTOR,
} from "@/lib/interactionTuning";

/** GLSL-style smoothstep. */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Screen-space zone hit-test (implementation plan §4.3) — shared by the desktop
 * hover resolve in `useInteractionDirector` and the touch tap resolve in
 * `WorkExplorer`, so a finger and a cursor agree on what counts as "on a zone".
 *
 * Returns the argmax-scoring FRONT-FACING zone, or -1 when nothing clears
 * HIT_THRESHOLD. Back-facing zones are skipped entirely: without the facing
 * check a zone hidden behind the skull would still win on screen distance.
 *
 * `radiusScale` widens the target for imprecise input — a fingertip covers far
 * more of a phone screen than a cursor hotspot does of a desktop one.
 */
export function hitTestZone(
  x: number,
  y: number,
  zoneScreen: ZoneScreen[],
  radiusScale = 1
): number {
  let bestZone = -1;
  let bestScore = HIT_THRESHOLD; // must exceed the floor to activate
  for (let i = 0; i < ZONE_COUNT; i++) {
    const zs = zoneScreen[i];
    if (zs.facing < FACING_MIN) continue; // back-facing → un-hittable
    const r = zs.rEdgePx * radiusScale;
    const dist = Math.hypot(x - zs.x, y - zs.y);
    const score = 1 - smoothstep(HIT_INNER_FACTOR * r, r, dist);
    if (score >= bestScore) {
      bestScore = score;
      bestZone = i;
    }
  }
  return bestZone;
}

/** Finger-sized target multiplier for tap hit-testing. */
export const TOUCH_HIT_RADIUS_SCALE = 1.4;
