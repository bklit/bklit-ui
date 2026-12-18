import Link from "next/link";
import chartVariations from "@/components/charts/chart-variation-count.json";
import { HeroMorph } from "@/components/design/hero-morph";
import { Button } from "@/components/ui/button";

function WorksWith() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground text-sm max-[360px]:gap-x-2 max-[360px]:text-xs sm:gap-x-6">
      <span className="font-mono text-[11px] uppercase tracking-wider">
        Works with
      </span>
      <Link
        className="flex items-center gap-1.5 hover:text-foreground"
        href="/docs/installation"
      >
        <svg
          aria-hidden
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          viewBox="-12 -12 24 24"
        >
          <title>React</title>
          <circle fill="currentColor" r="1.5" />
          {[0, 60, 120].map((angle) => (
            <ellipse
              key={angle}
              rx="11"
              ry="4.3"
              transform={`rotate(${angle})`}
            />
          ))}
        </svg>
        React
      </Link>
      <Link
        className="flex items-center gap-1.5 hover:text-foreground"
        href="/docs/react-native"
      >
        <svg
          aria-hidden
          className="size-4"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <title>Expo</title>
          <path d="M0 20.084c.043.53.23 1.063.718 1.778.58.849 1.576 1.315 2.303.567.49-.505 5.794-9.776 8.35-13.29a.761.761 0 011.248 0c2.556 3.514 7.86 12.785 8.35 13.29.727.748 1.723.282 2.303-.567.57-.835.728-1.42.728-2.046 0-.426-8.26-15.798-9.092-17.078-.8-1.23-1.044-1.498-2.397-1.542h-1.032c-1.353.044-1.597.311-2.398 1.542C8.267 3.991.33 18.758 0 19.77Z" />
        </svg>
        React Native <span className="text-xs">(Expo)</span>
      </Link>
    </div>
  );
}

export function DesignHeroCanvas() {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[5fr_6fr] lg:gap-14 xl:gap-20">
      <div className="flex flex-col items-start gap-5 sm:gap-6">
        <h1 className="max-w-2xl text-balance font-bold font-heading text-4xl leading-[1.06] sm:text-5xl xl:text-6xl">
          Design engineered charts for React and React Native
        </h1>
        <p className="max-w-lg text-pretty text-muted-foreground sm:text-lg">
          Open-source, animated charts for shadcn/ui and Expo (beta). Copy the
          code or give your agent{" "}
          <Link
            className="text-foreground underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-foreground"
            href="/docs/skills"
          >
            four ready-to-use skills
          </Link>{" "}
          to build, style and migrate charts.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button render={<Link href="/docs/installation" />} size="lg">
            Get started
          </Button>
          <Button
            render={<Link href="/charts/area-chart" />}
            size="lg"
            variant="outline"
          >
            Browse {chartVariations.count} charts
          </Button>
        </div>
        <WorksWith />
      </div>
      <HeroMorph />
    </div>
  );
}
