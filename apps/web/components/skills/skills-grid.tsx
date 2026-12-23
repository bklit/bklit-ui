import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SkillPlate } from "./skill-plate";

const skills = [
  {
    slug: "build",
    name: "Build",
    command: "bklit-ui",
    number: "01",
    description: "Install a chart, connect your data and add interactions.",
  },
  {
    slug: "design",
    name: "Design",
    command: "bklit-ui-design",
    number: "02",
    description: "Match colors, patterns and shapes to your design system.",
  },
  {
    slug: "migrate",
    name: "Migrate",
    command: "bklit-ui-migrate",
    number: "03",
    description: "Move charts from Recharts, shadcn or TanStack to Bklit UI.",
  },
  {
    slug: "vocabulary",
    name: "Vocabulary",
    command: "bklit-ui-vocabulary",
    number: "04",
    description: "Describe a chart part and find its name, component and prop.",
  },
] as const;

/**
 * The four skills as numbered line drawings, shared by `/skills` and
 * `/docs/skills`. `compact` stays at two columns for the docs article.
 */
export function SkillsGrid({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid sm:grid-cols-2",
        !compact && "lg:grid-cols-4",
        className
      )}
    >
      {skills.map((skill, i) => (
        <article
          className={cn(
            "group relative flex flex-col px-6 py-7 transition-colors hover:bg-background xl:px-9",
            !compact && i > 0 && "lg:border-s",
            i % 2 === 1 && "sm:border-s",
            i > 1 && (compact ? "border-t" : "max-lg:border-t"),
            i === 1 && "max-sm:border-t"
          )}
          key={skill.slug}
        >
          <div className="flex items-center justify-between font-mono text-muted-foreground text-xs">
            <span>Fig. {skill.number}</span>
            <Icon
              className="group-hover:text-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
              name="IconArrowUpRight"
              size={18}
            />
          </div>
          <SkillPlate
            className="mx-auto my-6 max-w-56 text-foreground/90 transition-colors duration-200 group-focus-within:text-chart-1 group-hover:text-chart-1 xl:my-9"
            slug={skill.slug}
          />
          <h3 className="font-medium text-2xl text-foreground tracking-tight">
            <Link
              className="outline-hidden after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset"
              href={`/docs/skills/${skill.slug}`}
            >
              {skill.name}
            </Link>
          </h3>
          <p className="mt-2 mb-5 max-w-xs text-pretty text-muted-foreground text-sm leading-relaxed sm:text-base">
            {skill.description}
          </p>
          <code className="mt-auto text-muted-foreground text-xs">
            /{skill.command}
          </code>
        </article>
      ))}
    </div>
  );
}
