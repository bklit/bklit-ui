"use client";

import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { type ReactNode, useRef } from "react";
import { siteContainerClassName } from "@/components/design/site-chrome";
import {
  formatChangelogDateShort,
  formatChangelogDay,
} from "@/lib/changelog-format";
import { cn } from "@/lib/utils";
import "./changelog.css";
import { ChangelogTags } from "./changelog-controls";
import { ChangelogCover } from "./changelog-cover";
import type { ChangelogPost } from "./changelog-scene";
import { ChangelogSpine } from "./changelog-spine";

/** A post on its own page, read down the thread that runs through them all. */
export function ChangelogPostView({
  posts,
  slug,
  backHref,
  children,
}: {
  /** The whole changelog, newest first. */
  posts: ChangelogPost[];
  slug: string;
  backHref: string;
  /** The article body. */
  children: ReactNode;
}) {
  const article = useRef<HTMLElement>(null);
  const prose = useRef<HTMLDivElement>(null);
  const index = posts.findIndex((item) => item.slug === slug);
  const post = posts[index];
  if (!post) {
    return null;
  }

  return (
    <main className="changelog-rails flex-1">
      <div className={siteContainerClassName}>
        <div className="mx-(--bleed-out) grid grid-cols-[2.75rem_minmax(0,1fr)] md:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className="border-r">
            <ChangelogSpine
              article={article}
              index={index}
              posts={posts}
              prose={prose}
            />
          </aside>
          <div className="min-w-0">
            <article
              className="grid xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
              ref={article}
            >
              <div className="px-4 pt-8 pb-16 md:px-10 lg:pt-12 lg:pb-24">
                <Link
                  className="inline-flex min-h-11 items-center gap-1.5 text-muted-foreground text-sm transition-colors hover:text-foreground"
                  href={backHref}
                >
                  <Icon className="size-4" name="IconChevronLeft" />
                  Changelog
                </Link>
                <header className="mt-4 flex max-w-2xl flex-col items-start">
                  <time
                    className="font-mono text-muted-foreground text-xs"
                    dateTime={post.date}
                  >
                    {formatChangelogDateShort(post.date)}
                  </time>
                  <h1 className="mt-3 text-balance font-semibold text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.06] tracking-tight">
                    {post.title}
                  </h1>
                  <p className="mt-4 text-pretty text-lg text-muted-foreground leading-normal lg:text-xl">
                    {post.description}
                  </p>
                  <div className="mt-5">
                    <ChangelogTags max={6} tags={post.tags} />
                  </div>
                </header>
                <ChangelogCover
                  className="mt-8 border-y py-2 xl:hidden"
                  labelled
                  post={post}
                  scroll="screen"
                  wide
                />
                <div
                  className="docs-prose changelog-prose prose prose-neutral dark:prose-invert mt-10 max-w-2xl"
                  ref={prose}
                >
                  {children}
                </div>
              </div>
              <div className="group border-l max-xl:hidden">
                <div className="sticky top-(--site-header-height) flex h-[calc(100dvh-var(--site-header-height))] max-h-[56rem] items-center px-8">
                  <ChangelogCover
                    className="w-full"
                    labelled
                    post={post}
                    scroll="article"
                  />
                </div>
              </div>
            </article>
            <nav
              aria-label="More posts"
              className="grid border-t sm:grid-cols-2"
            >
              <Neighbour label="Older" post={posts[index + 1]} rel="prev" />
              <Neighbour
                className="max-sm:border-t sm:border-l"
                label="Newer"
                post={posts[index - 1]}
                rel="next"
              />
            </nav>
          </div>
        </div>
      </div>
    </main>
  );
}

function Neighbour({
  post,
  label,
  rel,
  className,
}: {
  post?: ChangelogPost;
  label: string;
  rel: "prev" | "next";
  className?: string;
}) {
  if (!post) {
    return <span className={cn("max-sm:hidden", className)} />;
  }
  return (
    <Link
      className={cn(
        "group flex flex-col gap-4 px-4 py-6 transition-colors hover:bg-background focus-visible:outline-2 focus-visible:-outline-offset-2 md:px-10",
        className
      )}
      href={post.url}
      rel={rel}
    >
      <span className="flex justify-between font-mono text-muted-foreground text-xs">
        <span>{label}</span>
        <time dateTime={post.date}>{formatChangelogDay(post.date)}</time>
      </span>
      <ChangelogCover className="mx-auto w-full max-w-64" post={post} />
      <span className="text-balance font-medium text-2xl leading-tight tracking-tight">
        {post.title}
      </span>
      <span className="max-w-sm text-pretty text-muted-foreground text-sm leading-relaxed">
        {post.description}
      </span>
    </Link>
  );
}
