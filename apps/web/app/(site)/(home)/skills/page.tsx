import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import {
  SiteDivider,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { JsonLd } from "@/components/seo/json-ld";
import { SkillsGrid } from "@/components/skills/skills-grid";
import { SkillsHeroArt } from "@/components/skills/skills-hero-art";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { skillsInstallCommand } from "@/lib/skills-install";
import { cn } from "@/lib/utils";

export const metadata = pageMetadata({
  title: "Agent Skills for React Charts",
  path: "/skills",
  description:
    "Install four Bklit UI skills to build, style and migrate charts with your coding agent, or find the right component and prop for a chart detail.",
});

function Install() {
  const command = skillsInstallCommand();
  return (
    <div className="@container mt-2 flex w-full max-w-sm items-center justify-between gap-1 rounded-xl border bg-background py-1 ps-3 pe-1 shadow-xs/5">
      <code className="select-all @[20rem]:text-sm text-xs">
        <span
          aria-hidden
          className="me-2 @[18rem]:inline hidden select-none text-muted-foreground"
        >
          $
        </span>
        {command}
      </code>
      <CopyButton
        aria-label="Copy install command"
        className="size-11 sm:size-11"
        text={command}
      />
    </div>
  );
}

function GuideLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      className="group/link inline-flex min-h-11 items-center gap-1.5 rounded-sm font-medium text-sm underline-offset-4 hover:underline focus-visible:outline-2"
      href={href}
    >
      {children}
      <Icon
        className="motion-safe:transition-transform motion-safe:group-hover/link:translate-x-0.5"
        name="IconArrowRight"
        size={16}
      />
    </Link>
  );
}

function Agents() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-muted-foreground">
      {[
        ["claude", "Claude Code"],
        ["codex", "Codex"],
        ["grok", "Grok Build"],
        ["gemini", "Gemini CLI"],
      ].map(([id, name]) => (
        <svg className="size-5" key={id} role="img" viewBox="0 0 24 24">
          <title>{name}</title>
          <use href={`/img/agent-marks.svg#${id}`} />
        </svg>
      ))}
    </div>
  );
}

export default function SkillsPage() {
  return (
    <main className="relative isolate pb-20">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Agent Skills", path: "/skills" },
        ])}
      />
      <header
        className={cn(
          siteContainerClassName,
          "grid items-center gap-x-4 pt-12 lg:grid-cols-[1fr_1.1fr] lg:py-6"
        )}
      >
        <div className="flex flex-col items-start gap-5 sm:px-6 xl:ps-12">
          <h1 className="text-balance font-semibold text-[clamp(2.25rem,11vw,4rem)] leading-[1.04] tracking-[-0.03em] lg:text-[min(5vw,4.5rem)]">
            Chart skills for <br />
            <span className="text-muted-foreground">your coding agent.</span>
          </h1>
          <p className="max-w-[28rem] text-pretty text-base text-muted-foreground leading-relaxed sm:text-lg">
            Teach your agent to build, style and migrate charts with your own
            components and data.
          </p>
          <Install />
          <div className="flex w-full max-w-sm flex-wrap items-center justify-between gap-x-4">
            <GuideLink href="/docs/skills">Read the skills guide</GuideLink>
            <Agents />
          </div>
        </div>
        <div className="mx-auto w-full max-w-xl lg:max-w-none">
          <SkillsHeroArt />
        </div>
      </header>
      <SiteDivider />
      <section className={cn(siteContainerClassName, "px-0 lg:px-0")}>
        <h2 className="sr-only">Explore the skills</h2>
        <SkillsGrid />
      </section>
      <SiteDivider />
      <div
        className={cn(
          siteContainerClassName,
          "flex flex-wrap items-center justify-between gap-x-6 py-5"
        )}
      >
        <p className="text-pretty text-muted-foreground text-sm">
          One command installs all four. Your agent picks a skill based on your
          request.
        </p>
        <GuideLink href="/docs/skills#claude-code-plugin">
          Install as a Claude Code plugin
        </GuideLink>
      </div>
    </main>
  );
}
