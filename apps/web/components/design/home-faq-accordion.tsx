"use client";

import { Accordion } from "@base-ui/react/accordion";
import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { type HomeFaqItem, parseFaqAnswer } from "@/lib/home-faq";
import { cn } from "@/lib/utils";

const externalPattern = /^https?:\/\//;

function FaqAnswer({ answer }: { answer: string }) {
  return (
    <p className="text-pretty text-muted-foreground leading-relaxed">
      {parseFaqAnswer(answer).map((segment, index) => {
        const key = `${segment.type}-${index}`;
        if (segment.type === "code") {
          return (
            <code
              className="rounded-md border border-border/64 bg-muted/64 px-1.5 py-0.5 font-mono text-[0.8125rem] text-foreground"
              key={key}
            >
              {segment.value}
            </code>
          );
        }
        if (segment.type === "link") {
          const className =
            "font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground";
          return externalPattern.test(segment.href) ? (
            <a
              className={className}
              href={segment.href}
              key={key}
              rel="noreferrer"
              target="_blank"
            >
              {segment.value}
            </a>
          ) : (
            <Link className={className} href={segment.href} key={key}>
              {segment.value}
            </Link>
          );
        }
        return <span key={key}>{segment.value}</span>;
      })}
    </p>
  );
}

/**
 * Panels stay mounted (`keepMounted` + `hiddenUntilFound`) so every answer is
 * in the server HTML for crawlers and reachable by find-in-page.
 */
export function HomeFaqAccordion({ items }: { items: HomeFaqItem[] }) {
  return (
    <Accordion.Root
      className="flex flex-col overflow-hidden rounded-2xl border border-border/64 bg-card/48 shadow-xs/5"
      defaultValue={[items[0]?.id]}
      hiddenUntilFound
      keepMounted
      multiple
    >
      {items.map((item, index) => (
        <Accordion.Item
          className={cn(
            "group/faq transition-colors data-open:bg-card",
            index > 0 && "border-border/64 border-t"
          )}
          key={item.id}
          value={item.id}
        >
          <Accordion.Header className="m-0">
            <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between gap-6 px-5 py-5 text-left outline-none transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 sm:px-6">
              <span className="text-balance font-heading font-semibold text-base text-foreground sm:text-lg">
                {item.question}
              </span>
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border/64 bg-background text-muted-foreground transition-[rotate,color,background-color] duration-200 ease-out group-data-open/faq:rotate-45 group-data-open/faq:bg-foreground group-data-open/faq:text-background"
              >
                <Icon className="size-4" name="IconPlusSmall" />
              </span>
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none">
            <div className="px-5 pb-6 sm:px-6 sm:pr-16">
              <FaqAnswer answer={item.answer} />
            </div>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
