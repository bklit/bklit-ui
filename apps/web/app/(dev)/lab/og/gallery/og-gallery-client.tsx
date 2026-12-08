"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CHART_OG_SIZES, type ChartOgFormat } from "@/lib/chart-og";
import { ChoiceControl } from "../../regression/lab-controls";

type Sources = Partial<Record<ChartOgFormat, string>> & { wide: string };

export interface GalleryItem {
  id: string;
  label: string;
  /** Where the card is used, shown under the label. */
  usedOn: string;
  /** Internal render page, for cards captured from HTML. */
  live?: Sources;
  /** The og:image URL itself (capture route, `ImageResponse` or file). */
  image: Sources;
}

export interface GalleryGroup {
  title: string;
  items: GalleryItem[];
}

type Source = "live" | "image";

const FORMATS = [
  { value: "wide", label: "Wide 1200×630" },
  { value: "square", label: "Square 1200×1200" },
] as const;

const SOURCES = [
  { value: "live", label: "Live render" },
  { value: "image", label: "og:image" },
] as const;

/** Each live card boots every chart on its page; load a few at a time. */
const MAX_CONCURRENT = 3;
let active = 0;
const waiting: (() => void)[] = [];

function acquireSlot(): Promise<void> {
  if (active < MAX_CONCURRENT) {
    active++;
    return Promise.resolve();
  }
  return new Promise((resolve) =>
    waiting.push(() => {
      active++;
      resolve();
    })
  );
}

function releaseSlot() {
  active--;
  waiting.shift()?.();
}

/** `true` once the node has come within a screen of the viewport. */
function useNearViewport(ref: React.RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || near) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, near]);
  return near;
}

/** The render page at its real size, scaled to the card's width. */
function LiveFrame({ src, format }: { src: string; format: ChartOgFormat }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const near = useNearViewport(boxRef);
  const [scale, setScale] = useState(0);
  const [slot, setSlot] = useState(false);
  const holding = useRef(false);
  const { width, height } = CHART_OG_SIZES[format];

  useEffect(() => {
    const node = boxRef.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setScale(entry.contentRect.width / width);
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [width]);

  useEffect(() => {
    if (!near) {
      return;
    }
    let cancelled = false;
    acquireSlot().then(() => {
      if (cancelled) {
        releaseSlot();
        return;
      }
      holding.current = true;
      setSlot(true);
    });
    return () => {
      cancelled = true;
      if (holding.current) {
        holding.current = false;
        releaseSlot();
      }
    };
  }, [near]);

  // The slot frees once the page loads (a listener, as biome rejects
  // handlers on the non-interactive iframe).
  const frameRef = useCallback((frame: HTMLIFrameElement | null) => {
    frame?.addEventListener(
      "load",
      () => {
        if (holding.current) {
          holding.current = false;
          releaseSlot();
        }
      },
      { once: true }
    );
  }, []);

  return (
    <div
      className="relative overflow-hidden rounded-lg bg-muted"
      ref={boxRef}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {slot && scale > 0 ? (
        <iframe
          className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
          height={height}
          ref={frameRef}
          src={src}
          style={{ transform: `scale(${scale})` }}
          tabIndex={-1}
          title={src}
          width={width}
        />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground text-xs">
          Waiting…
        </div>
      )}
    </div>
  );
}

function ImageFrame({ src, format }: { src: string; format: ChartOgFormat }) {
  const { width, height } = CHART_OG_SIZES[format];
  return (
    <div
      className="relative overflow-hidden rounded-lg bg-muted"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {/* biome-ignore lint/performance/noImgElement: dev lab, raw og:image output */}
      <img
        alt=""
        className="size-full object-cover"
        height={height}
        loading="lazy"
        src={src}
        width={width}
      />
    </div>
  );
}

function GalleryCard({
  item,
  format,
  source,
  nonce,
}: {
  item: GalleryItem;
  format: ChartOgFormat;
  source: Source;
  nonce: number;
}) {
  // Cards without a square variant fall back to their wide image.
  const cardFormat: ChartOgFormat = item.image[format] ? format : "wide";
  const live = source === "live" ? item.live?.[cardFormat] : undefined;
  const image = item.image[cardFormat] as string;
  const bust = (url: string) =>
    nonce > 0 ? `${url}${url.includes("?") ? "&" : "?"}r=${nonce}` : url;

  return (
    <div className="flex flex-col gap-2 rounded-xl border p-2">
      {live ? (
        <LiveFrame format={cardFormat} key={`${live}#${nonce}`} src={live} />
      ) : (
        <ImageFrame
          format={cardFormat}
          key={`${image}#${nonce}`}
          src={bust(image)}
        />
      )}
      <div className="flex items-start justify-between gap-2 px-1">
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium text-sm">{item.label}</span>
          <span className="truncate text-[11px] text-muted-foreground">
            {item.usedOn}
          </span>
        </div>
        <div className="flex shrink-0 gap-2 font-mono text-[11px] text-muted-foreground">
          {item.live?.[cardFormat] ? (
            <a
              className="hover:text-foreground"
              href={item.live[cardFormat]}
              rel="noopener"
              target="_blank"
            >
              render
            </a>
          ) : null}
          <a
            className="hover:text-foreground"
            href={image}
            rel="noopener"
            target="_blank"
          >
            png
          </a>
          {cardFormat === format ? null : (
            <span className="text-amber-500">wide only</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function OgGalleryClient({ groups }: { groups: GalleryGroup[] }) {
  const [format, setFormat] = useState<ChartOgFormat>("wide");
  const [source, setSource] = useState<Source>("live");
  const [nonce, setNonce] = useState(0);
  const total = groups.reduce((n, group) => n + group.items.length, 0);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading font-semibold text-2xl">OG gallery</h1>
          <p className="max-w-2xl text-muted-foreground text-sm">
            Every Open Graph card the site ships ({total}). Live render loads
            each product shot&apos;s render page, so code changes show on
            reload; og:image loads the cached capture a crawler sees.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <ChoiceControl
            label="Format"
            onChange={setFormat}
            options={FORMATS}
            value={format}
          />
          <ChoiceControl
            label="Source"
            onChange={setSource}
            options={SOURCES}
            value={source}
          />
          <Button
            onClick={() => setNonce((n) => n + 1)}
            size="sm"
            variant="outline"
          >
            Reload all
          </Button>
        </div>
      </header>
      {groups.map((group) => (
        <section className="flex flex-col gap-3" key={group.title}>
          <h2 className="font-medium text-muted-foreground text-sm">
            {group.title}{" "}
            <span className="text-muted-foreground/60">
              ({group.items.length})
            </span>
          </h2>
          <div
            className={
              format === "square"
                ? "grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4"
                : "grid grid-cols-[repeat(auto-fill,minmax(380px,1fr))] gap-4"
            }
          >
            {group.items.map((item) => (
              <GalleryCard
                format={format}
                item={item}
                key={item.id}
                nonce={nonce}
                source={source}
              />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
