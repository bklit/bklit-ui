"use client";

import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { CopyAction, useCopyFeedback } from "@/components/copy-button";
import { SkillsInstallCommand } from "@/components/skills-install-command";
import { Button } from "@/components/ui/button";
import {
  Menu,
  MenuGroup,
  MenuItem,
  MenuLinkItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import {
  Popover,
  PopoverDescription,
  PopoverPopup,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { getAnalyticsUrl, trackEvent } from "@/lib/analytics/track-client";
import { SITE_URL } from "@/lib/site-url";

const providers = [
  { name: "Claude", mark: "claude", href: "https://claude.ai/new?q=" },
  { name: "ChatGPT", mark: "openai", href: "https://chatgpt.com/?q=" },
  { name: "Grok", mark: "grok", href: "https://grok.com/?q=" },
  { name: "T3 Code", mark: "t3", href: "https://app.t3.codes/new?prompt=" },
];

function InstallSkills() {
  return (
    <Popover>
      <PopoverTrigger render={<Button size="compact" variant="ghost" />}>
        Install skills
        <Icon data-icon="inline-end" name="IconChevronDownSmall" />
      </PopoverTrigger>
      <PopoverPopup
        align="end"
        className="max-w-[calc(100vw-2rem)]"
        sideOffset={6}
      >
        <div className="flex flex-col gap-3">
          <PopoverTitle className="text-sm">Install agent skills</PopoverTitle>
          <PopoverDescription className="max-w-72">
            Run in your project to teach your agent how to build, style and
            migrate Bklit UI charts.
          </PopoverDescription>
          <SkillsInstallCommand />
          <Link
            className="inline-flex items-center gap-1 self-start text-sm hover:underline"
            href="/docs/skills"
          >
            Explore the skills
            <Icon
              className="text-muted-foreground"
              name="IconArrowUpRight"
              size={16}
            />
          </Link>
        </div>
      </PopoverPopup>
    </Popover>
  );
}

export function PageActions({
  content,
  markdownPath,
  title,
  url,
}: {
  content: string;
  markdownPath: string;
  title: string;
  url: string;
}) {
  const { copy, status } = useCopyFeedback();
  // Keep provider URLs short even for long API reference pages.
  const prompt = `Read the Bklit UI documentation for "${title}" at ${SITE_URL}${markdownPath}. Help me apply it to my project. Use the documented APIs and adapt examples to my existing components, data and theme. Ask for any missing context before making changes.`;

  async function copyPage(format: "prompt" | "markdown") {
    const text = format === "prompt" ? `${prompt}\n\n${content}` : content;
    if (await copy(text)) {
      trackEvent("docs_copy_page", {
        url: getAnalyticsUrl(),
        page_path: url,
        title,
        format,
      });
    }
  }

  return (
    <>
      {url !== "/docs/skills" && !url.startsWith("/docs/skills/") && (
        <InstallSkills />
      )}
      <div className="inline-flex">
        <CopyAction
          className="rounded-e-none before:rounded-e-none focus-visible:ring-inset focus-visible:ring-offset-0"
          onClick={() => copyPage("prompt")}
          size="compact"
          status={status}
        />
        <Menu>
          <MenuTrigger
            render={
              <Button
                aria-label="More page actions"
                className="-ms-px w-8 rounded-s-none before:rounded-s-none focus-visible:ring-inset focus-visible:ring-offset-0"
                size="compact"
                variant="outline"
              />
            }
          >
            <Icon name="IconChevronDownSmall" />
          </MenuTrigger>
          <MenuPopup align="end" className="min-w-52" sideOffset={6}>
            <MenuGroup>
              <MenuItem onClick={() => copyPage("markdown")}>
                <Icon name="IconClipboard2" />
                Copy Markdown
              </MenuItem>
              <MenuLinkItem href={markdownPath} rel="noopener" target="_blank">
                <Icon name="IconArrowUpRight" />
                View as Markdown
              </MenuLinkItem>
            </MenuGroup>
            <MenuSeparator />
            <MenuGroup aria-label="Open prompt in">
              {providers.map(({ name, mark, href }) => (
                <MenuLinkItem
                  href={`${href}${encodeURIComponent(prompt)}`}
                  key={mark}
                  onClick={() =>
                    trackEvent("docs_copy_page_llm", {
                      provider: name.toLowerCase(),
                      url: getAnalyticsUrl(),
                      page_path: url,
                      title,
                    })
                  }
                  rel="noreferrer"
                  target="_blank"
                >
                  <svg aria-hidden fill="currentColor" viewBox="0 0 24 24">
                    <use href={`/img/agent-marks.svg#${mark}`} />
                  </svg>
                  <span className="flex-1">Open in {name}</span>
                  <Icon name="IconArrowUpRight" />
                </MenuLinkItem>
              ))}
            </MenuGroup>
          </MenuPopup>
        </Menu>
      </div>
    </>
  );
}
