import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { siteContainerClassName } from "@/components/design/site-chrome";
import { cn } from "@/lib/utils";

const agents = [
  ["grok", "Grok Build"],
  ["claude", "Claude Code"],
  ["codex", "Codex"],
  ["gemini", "Gemini CLI"],
] as const;

const install = "npx skills add bklit/bklit-ui";

export function HomeAgentSkills() {
  return (
    <section
      aria-labelledby="agent-skills-heading"
      className={cn(
        siteContainerClassName,
        "flex flex-wrap items-center gap-x-10 gap-y-5 py-7 xl:py-9"
      )}
    >
      <h2 id="agent-skills-heading">
        <Link
          className="inline-flex items-center gap-1 font-medium text-sm hover:underline"
          href="/docs/skills"
        >
          Built for coding agents
          <Icon
            className="text-muted-foreground"
            name="IconArrowUpRight"
            size={16}
          />
        </Link>
      </h2>
      <ul className="grid grid-cols-2 items-center gap-x-8 gap-y-4 font-medium text-muted-foreground text-sm sm:flex">
        {agents.map(([mark, name]) => (
          <li className="flex items-center gap-2" key={mark}>
            <svg aria-hidden className="size-5" viewBox="0 0 24 24">
              <title>{name}</title>
              <use href={`/img/agent-marks.svg#${mark}`} />
            </svg>
            {name}
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2 rounded-lg border bg-muted/40 py-1 pr-1 pl-3">
        <code className="select-all text-xs sm:text-sm">{install}</code>
        <CopyButton
          aria-label="Copy agent skills install command"
          text={install}
        />
      </div>
    </section>
  );
}
