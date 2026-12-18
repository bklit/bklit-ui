"use client";

import { Accordion } from "@base-ui/react/accordion";
import { Icon } from "@bklitui/icons";
import { drawReleases } from "@/components/design/plotter/fields";
import { Plotter } from "@/components/design/plotter/plotter";
import { InlineMarkdown } from "@/components/inline-markdown";
import { homeFaq } from "@/lib/home-faq";
import { cn } from "@/lib/utils";
import { action, label, rail } from "./styles";

const inset = "px-5 sm:px-8 lg:px-12";

export function HomeFaqSection() {
  return (
    <section
      aria-labelledby="faq-heading"
      className={cn(rail, "grid lg:grid-cols-[1fr_2fr]")}
    >
      <div className="border-border/64 border-b lg:border-e lg:border-b-0">
        <div
          className={cn(
            inset,
            "flex flex-col gap-4 py-9 lg:sticky lg:top-(--site-header-height) lg:py-12"
          )}
        >
          <h2 className={label} id="faq-heading">
            Frequently asked questions
          </h2>
          <div className="flex flex-wrap gap-x-5">
            <a
              className={action}
              href="https://discord.gg/75s4frfE8X"
              rel="noreferrer"
              target="_blank"
            >
              Join Discord <Icon name="IconArrowUpRight" size={16} />
            </a>
            <a
              className={action}
              href="https://github.com/bklit/bklit-ui/discussions"
              rel="noreferrer"
              target="_blank"
            >
              GitHub discussions <Icon name="IconArrowUpRight" size={16} />
            </a>
          </div>
          <Plotter draw={drawReleases} size="compact" />
        </div>
      </div>
      {/* Keep every answer in the server HTML and reachable by find-in-page. */}
      <Accordion.Root
        className="min-w-0 divide-y divide-border/64"
        defaultValue={[homeFaq[0]?.id]}
        hiddenUntilFound
        keepMounted
        multiple
      >
        {homeFaq.map(({ id, question, answer }, i) => (
          <Accordion.Item className="group/faq" key={id} value={id}>
            <Accordion.Header>
              <Accordion.Trigger
                className={cn(
                  inset,
                  "flex w-full cursor-pointer items-center gap-4 py-5 text-left font-medium transition-colors hover:bg-background focus-visible:outline-2 sm:text-lg lg:gap-6"
                )}
              >
                <span
                  aria-hidden
                  className="font-mono text-muted-foreground text-xs tabular-nums"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex-1 text-pretty">{question}</span>
                <Icon
                  className="text-muted-foreground group-data-open/faq:rotate-45 motion-safe:transition-transform"
                  name="IconPlusSmall"
                  size={22}
                />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel className={cn(inset, "pb-6")}>
              <p className="ms-[31px] max-w-prose text-pretty text-muted-foreground leading-relaxed [overflow-wrap:anywhere] lg:ms-[39px]">
                <InlineMarkdown source={answer} />
              </p>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </section>
  );
}
