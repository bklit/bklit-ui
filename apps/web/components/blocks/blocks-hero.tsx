"use client";

import { GridPageHero } from "@/components/design/grid-page-hero";
import { drawBlocks } from "@/components/design/plotter/fields";
import { Plotter } from "@/components/design/plotter/plotter";
import { Button } from "@/components/ui/button";

export function BlocksHero() {
  return (
    <GridPageHero
      action={
        <Button
          onClick={() => {
            document
              .getElementById("blocks")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
          size="lg"
          variant="default"
        >
          Browse blocks
        </Button>
      }
      illustration={<Plotter draw={drawBlocks} />}
      subtitle="Ready-to-go chart blocks for dashboards and analytics"
      title="Blocks"
    />
  );
}
