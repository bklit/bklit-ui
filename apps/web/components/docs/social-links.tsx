import Link from "next/link";
import type { ComponentType } from "react";
import { DiscordIcon } from "../icons/discord";
import { XIcon } from "../icons/x";

/** Community links, shared with the docs Markdown (`lib/agent/docs-markdown`). */
export const SOCIAL_LINKS = [
  { label: "X / Twitter", href: "https://x.com/bklitai" },
  { label: "Discord", href: "https://discord.gg/75s4frfE8X" },
] as const;

const ICONS: Record<
  (typeof SOCIAL_LINKS)[number]["label"],
  ComponentType<{ className?: string }>
> = {
  "X / Twitter": XIcon,
  Discord: DiscordIcon,
};

export function SocialLinks() {
  return (
    <div className="not-prose grid grid-cols-2 gap-4">
      {SOCIAL_LINKS.map(({ label, href }) => {
        const Icon = ICONS[label];
        return (
          <Link
            className="flex w-full flex-col items-center rounded-xl bg-accent/60 p-6 transition-colors hover:bg-accent sm:p-10"
            href={href}
            key={href}
            rel="noreferrer"
            target="_blank"
          >
            <Icon className="size-10" />
            <p className="mt-2 font-medium">{label}</p>
          </Link>
        );
      })}
    </div>
  );
}
