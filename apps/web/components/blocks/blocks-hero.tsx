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
      subtitle="Copy a SaaS analytics dashboard, a finance dashboard or a single stat card into your app with the shadcn CLI. Each block is MIT-licensed source code you own, built from Bklit charts and shadcn/ui components"
      title="React dashboard chart blocks for shadcn/ui"
    />
  );
}
