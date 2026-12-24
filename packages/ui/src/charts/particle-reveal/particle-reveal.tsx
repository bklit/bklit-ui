"use client";

import {
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { useHydratedReducedMotion } from "../use-hydrated-reduced-motion";
import {
  type ParticleMark,
  ParticleRevealContext,
  type ParticleRevealContextValue,
} from "./context";
import {
  createParticleHost,
  type ParticleHost,
  particlesSupported,
} from "./engine";
import { PARTICLE_REVEAL_PRESETS } from "./presets/index";
import {
  mergeParticleSettings,
  type ParticleRevealSettings,
  particleLeadSeconds,
} from "./settings";

export interface ParticleRevealProps extends Partial<ParticleRevealSettings> {
  /** One chart: `RingChart`, `PieChart`, `RadialChart` or `FunnelChart`. */
  children: ReactNode;
  /** Render the chart with its plain entry animation. Default false. */
  disabled?: boolean;
  /** How far particles may fly past the chart's edges, px. Default 48. */
  bleed?: number;
  className?: string;
}

const noSubscription = () => () => undefined;

/**
 * Forms a chart out of particles as it enters:
 *
 *   <ParticleReveal>
 *     <PieChart data={data}>…</PieChart>
 *   </ParticleReveal>
 *
 * Same look as `<ParticleLine>`: particles swirl in and land just as the mark's
 * own front sweeps past, sparkle there for a moment and fade. Timing, stagger and easing stay the chart's own. Every
 * reveal on the page shares one WebGL context (`engine.ts`). Under reduced
 * motion, or without WebGL2, the chart enters as it would without the wrapper.
 */
export function ParticleReveal({
  children,
  disabled = false,
  bleed = 48,
  className,
  ...overrides
}: ParticleRevealProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<ParticleHost | null>(null);
  const reducedMotion = useHydratedReducedMotion();
  const supported = useSyncExternalStore(
    noSubscription,
    particlesSupported,
    () => true
  );
  const enabled = supported && !(disabled || reducedMotion);

  // Callers write settings inline, so compare them by value.
  const overridesKey = JSON.stringify(overrides);
  const value = useMemo((): ParticleRevealContextValue | null => {
    if (!enabled) {
      return null;
    }
    const custom = JSON.parse(overridesKey) as Partial<ParticleRevealSettings>;
    const settings = {
      ring: mergeParticleSettings(PARTICLE_REVEAL_PRESETS.ring, custom),
      pie: mergeParticleSettings(PARTICLE_REVEAL_PRESETS.pie, custom),
      radial: mergeParticleSettings(PARTICLE_REVEAL_PRESETS.radial, custom),
      funnel: mergeParticleSettings(PARTICLE_REVEAL_PRESETS.funnel, custom),
    };
    return {
      leadFor: (kind) => particleLeadSeconds(settings[kind]),
      play: (mark: ParticleMark) => {
        // Marks' effects run before this component's, so the first one to
        // play creates the host.
        if (!hostRef.current && layerRef.current) {
          hostRef.current = createParticleHost(layerRef.current);
        }
        return (
          hostRef.current?.play(mark, settings[mark.kind]) ?? (() => undefined)
        );
      },
    };
  }, [enabled, overridesKey]);

  useEffect(
    () => () => {
      hostRef.current?.dispose();
      hostRef.current = null;
    },
    []
  );

  return (
    <div className={cn("relative isolate w-full", className)}>
      <ParticleRevealContext.Provider value={value}>
        {children}
      </ParticleRevealContext.Provider>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute"
        data-slot="particle-reveal"
        ref={layerRef}
        style={{ inset: -bleed, zIndex: 15 }}
      />
    </div>
  );
}

ParticleReveal.displayName = "ParticleReveal";

export default ParticleReveal;
