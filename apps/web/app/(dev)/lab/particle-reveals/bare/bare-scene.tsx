"use client";

import { ParticleReveal, type ParticleRevealKind } from "@bklitui/ui/charts";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { cleanSettings } from "../controls";
import { PARTICLE_SCENES } from "../scenes";

function parseSettings(json: string | null) {
  try {
    return cleanSettings(JSON.parse(json ?? "null")).settings;
  } catch {
    return {};
  }
}

export function BareScene() {
  const params = useSearchParams();
  const [run, setRun] = useState(0);
  const chart = (params.get("chart") ?? "pie") as ParticleRevealKind;
  const scenes = PARTICLE_SCENES[chart] ?? PARTICLE_SCENES.pie;
  const scene =
    scenes.find(({ id }) => id === params.get("scene")) ?? scenes[0];
  if (!scene) {
    return null;
  }
  return (
    <main className="flex flex-col gap-16 p-16">
      <button
        className="self-start"
        onClick={() => setRun((n) => n + 1)}
        type="button"
      >
        Replay
      </button>
      <ParticleReveal
        className={scene.width ?? "max-w-md"}
        disabled={params.get("particles") === "0"}
        key={run}
        {...parseSettings(params.get("settings"))}
      >
        {scene.render()}
      </ParticleReveal>
    </main>
  );
}
