"use client";

import { Icon } from "@bklitui/icons";
import Image from "next/image";
import { useState } from "react";
import { VerifiedIcon } from "@/components/icons/verified";
import { XIcon } from "@/components/icons/x";
import {
  type Testimonial,
  testimonialCollapsedCount,
  testimonials,
} from "@/lib/testimonials";
import { cn } from "@/lib/utils";
import { action, header, label, rail } from "./styles";

function Byline({
  post,
  compact = false,
}: {
  post: Testimonial;
  compact?: boolean;
}) {
  const { author } = post;
  const size = compact ? 32 : 40;
  const badgeSize = compact ? 14 : 16;
  return (
    <figcaption
      className={cn("flex min-w-0 items-center", compact ? "gap-2" : "gap-3")}
    >
      <Image
        alt=""
        className="shrink-0 rounded-full outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10"
        height={size}
        src={author.avatar}
        unoptimized
        width={size}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span
          className={cn(
            "flex flex-wrap items-center gap-1 font-medium leading-snug",
            compact ? "text-sm lg:max-xl:text-[13px]" : "text-[15px]"
          )}
        >
          {author.name}
          {author.verified && (
            <VerifiedIcon
              className={cn("text-[#1d9bf0]", compact ? "size-3.5" : "size-4")}
            />
          )}
          <Image
            alt={author.company}
            className="rounded-[3px] bg-white outline-1 outline-black/10 -outline-offset-1 dark:outline-white/15"
            height={badgeSize}
            src={author.badge}
            title={author.company}
            unoptimized
            width={badgeSize}
          />
        </span>
        <span
          className={cn(
            "text-muted-foreground",
            compact ? "text-[13px]" : "text-sm"
          )}
        >
          {author.handle}
        </span>
      </div>
      <a
        aria-label={`Read ${author.name}’s post on X`}
        className="-me-3 grid size-11 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2"
        href={post.url}
        rel="noreferrer"
        target="_blank"
      >
        <XIcon aria-hidden className="size-3.5" />
      </a>
    </figcaption>
  );
}

export function HomeTestimonialsSection() {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded
    ? testimonials
    : testimonials.slice(0, testimonialCollapsedCount);
  return (
    <section aria-labelledby="testimonials-heading" className={rail}>
      <div className={header}>
        <h2 className={label} id="testimonials-heading">
          From the community
        </h2>
        <button
          aria-controls="posts"
          aria-expanded={expanded}
          className={cn(action, "cursor-pointer")}
          onClick={() => setExpanded(!expanded)}
          type="button"
        >
          {expanded
            ? "Show fewer posts"
            : `Show all ${testimonials.length} posts`}
          <Icon
            name={expanded ? "IconMinusSmall" : "IconPlusSmall"}
            size={18}
          />
        </button>
      </div>
      <div
        className="grid gap-px bg-border/64 pt-px sm:grid-cols-2 lg:grid-cols-4"
        id="posts"
      >
        {visible.map((post, index) => {
          const featured = index === 0;
          return (
            <figure
              className={cn(
                "flex min-w-0 flex-col gap-3 bg-sidebar px-4 pt-4 pb-6 transition-colors hover:bg-background sm:px-6 lg:px-4 xl:px-7 xl:pt-5",
                featured && "sm:col-span-2"
              )}
              key={post.id}
            >
              <Byline compact={!featured} post={post} />
              <blockquote
                cite={post.url}
                className={cn(
                  "whitespace-pre-line text-pretty text-sm leading-relaxed",
                  featured &&
                    "font-medium text-2xl leading-tight tracking-tight xl:text-3xl"
                )}
              >
                {post.content}
              </blockquote>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
