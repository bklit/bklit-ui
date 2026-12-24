import type { ReactElement } from "react";

/** One chart configuration to preview. `render` returns the chart WITHOUT `<ParticleReveal>`. */
export interface ParticleScene {
  id: string;
  label: string;
  /** Tailwind max-width class for the chart's box. Default `max-w-md`. */
  width?: string;
  render: () => ReactElement;
}
