import { Icon } from "@bklitui/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  SiteDivider,
  SitePageHeader,
  SiteSectionHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { DocsHighlightedCodeBlock } from "@/components/docs/docs-highlighted-code-block";
import { InlineMarkdown } from "@/components/inline-markdown";
import { Button } from "@/components/ui/button";
import {
  bklitLineChartCode,
  COMPARE_CHECKED_ON,
  type CompareLibrary,
  compareLibraries,
} from "@/lib/compare";
import { cn } from "@/lib/utils";

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(siteContainerClassName, "pt-12 md:pt-16")}
    >
      <SiteSectionHeader description={description} title={title} titleId={id} />
      {children}
    </section>
  );
}

function ChooseCard({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border/64 bg-card/48 p-6">
      <h3 className="m-0 font-heading font-semibold text-foreground text-lg">
        {title}
      </h3>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {items.map((item) => (
          <li className="flex gap-2.5 text-muted-foreground" key={item}>
            <Icon
              className="mt-1 size-4 shrink-0 text-foreground"
              name="IconChevronRight"
            />
            <span className="text-pretty">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CodeCard({ label, code }: { label: string; code: string }) {
  return (
    <figure className="m-0 flex min-w-0 flex-col overflow-hidden rounded-xl border border-border/64 bg-card/48">
      <figcaption className="border-border/64 border-b px-4 py-2.5 font-medium text-foreground text-sm">
        {label}
      </figcaption>
      <div className="overflow-x-auto py-3">
        <DocsHighlightedCodeBlock code={code} />
      </div>
    </figure>
  );
}

const textLinkClassName =
  "font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground";

const checkedOnLabel = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(COMPARE_CHECKED_ON));

/** Visible trail matching the page's `BreadcrumbList` JSON-LD. */
function CompareBreadcrumbs({ library }: { library: CompareLibrary }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0 text-muted-foreground text-sm">
        <li>
          <Link className="hover:text-foreground" href="/">
            Home
          </Link>
        </li>
        <li aria-hidden>/</li>
        <li>
          <Link className="hover:text-foreground" href="/compare">
            Compare
          </Link>
        </li>
        <li aria-hidden>/</li>
        <li aria-current="page" className="text-foreground">
          {library.name}
        </li>
      </ol>
    </nav>
  );
}

/** `/compare/[library]`: Bklit UI vs another React chart library. */
export function CompareView({ library }: { library: CompareLibrary }) {
  return (
    <main className="flex flex-1 flex-col pb-16 md:pb-24">
      <SitePageHeader
        actions={
          <div className="flex flex-wrap gap-2">
            <Button render={<Link href="/docs/installation" />}>
              Get started
            </Button>
            {library.migrationHref ? (
              <Button
                render={<Link href={library.migrationHref} />}
                variant="outline"
              >
                Migrate from {library.name}
              </Button>
            ) : null}
          </div>
        }
        description={library.intro}
        eyebrow={<CompareBreadcrumbs library={library} />}
        title={library.heading}
      />
      <SiteDivider />

      <Section
        description={`How Bklit UI and ${library.name} differ, feature by feature.`}
        id="at-a-glance"
        title="At a glance"
      >
        <div className="overflow-x-auto rounded-xl border border-border/64 bg-card/48">
          <table className="w-full min-w-xl border-collapse text-left text-sm">
            <thead>
              <tr className="border-border/64 border-b">
                <th
                  className="w-1/4 px-4 py-3 font-medium text-muted-foreground"
                  scope="col"
                >
                  <span className="sr-only">Feature</span>
                </th>
                <th
                  className="px-4 py-3 font-semibold text-foreground"
                  scope="col"
                >
                  Bklit UI
                </th>
                <th
                  className="px-4 py-3 font-semibold text-foreground"
                  scope="col"
                >
                  {library.name}
                </th>
              </tr>
            </thead>
            <tbody>
              {library.rows.map((row) => (
                <tr
                  className="border-border/64 border-b last:border-b-0"
                  key={row.feature}
                >
                  <th
                    className="px-4 py-3 align-top font-medium text-foreground"
                    scope="row"
                  >
                    {row.feature}
                  </th>
                  <td className="px-4 py-3 align-top text-muted-foreground">
                    <InlineMarkdown source={row.bklit} />
                  </td>
                  <td className="px-4 py-3 align-top text-muted-foreground">
                    <InlineMarkdown source={row.other} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-pretty text-muted-foreground text-sm">
          Facts about {library.name} were checked against its own docs on{" "}
          {checkedOnLabel} (sources below).
          {library.benchmarked ? (
            <>
              {" "}
              For mount, update and hover timings, DOM size and bundle size, run
              the{" "}
              <Link className={textLinkClassName} href="/benchmarks">
                live benchmark
              </Link>{" "}
              in your own browser.
            </>
          ) : null}
        </p>
      </Section>

      <Section
        description="Both are good libraries. Pick the one that fits how you build."
        id="which-to-choose"
        title="Which should you choose?"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <ChooseCard items={library.chooseBklit} title="Choose Bklit UI if" />
          <ChooseCard
            items={library.chooseOther}
            title={`Choose ${library.name} if`}
          />
        </div>
      </Section>

      <Section
        description="A two-series line chart with a grid, an x axis and a tooltip."
        id="same-chart"
        title="The same chart in both"
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <CodeCard code={bklitLineChartCode} label="Bklit UI" />
          <CodeCard
            code={library.otherCode.code}
            label={library.otherCode.label}
          />
        </div>
      </Section>

      <Section id="faq" title="Questions">
        <dl className="m-0 flex flex-col divide-y divide-border/64 overflow-hidden rounded-xl border border-border/64 bg-card/48">
          {library.faq.map((item) => (
            <div
              className="flex flex-col gap-2 px-5 py-5 sm:px-6"
              key={item.question}
            >
              <dt className="font-heading font-semibold text-base text-foreground">
                {item.question}
              </dt>
              <dd className="m-0 text-pretty text-muted-foreground leading-relaxed">
                <InlineMarkdown source={item.answer} />
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section
        description={`Every comparison uses the same chart and the same rules: facts from each library's own docs, numbers only from our own benchmark.`}
        id="also-compare"
        title="Also compare"
      >
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {compareLibraries
            .filter((other) => other.slug !== library.slug)
            .map((other) => (
              <li key={other.slug}>
                <Link
                  className="inline-flex rounded-full border border-border/64 bg-card/48 px-3 py-1.5 text-foreground text-sm transition-colors hover:border-border hover:bg-card"
                  href={`/compare/${other.slug}`}
                >
                  Bklit UI vs {other.name}
                </Link>
              </li>
            ))}
          <li>
            <Link
              className="inline-flex rounded-full border border-border/64 px-3 py-1.5 font-medium text-foreground text-sm transition-colors hover:border-border hover:bg-card"
              href="/compare#feature-matrix"
            >
              All libraries side by side
            </Link>
          </li>
        </ul>
        {library.related.length > 0 ? (
          <p className="mt-6 mb-0 text-pretty text-muted-foreground text-sm">
            Moving from {library.name}?{" "}
            {library.related.map((link, index) => (
              <span key={link.href}>
                {index > 0 ? " · " : null}
                <Link className={textLinkClassName} href={link.href}>
                  {link.label}
                </Link>
              </span>
            ))}
          </p>
        ) : null}
      </Section>

      <Section id="sources" title="Sources">
        <p className="mt-0 mb-4 text-pretty text-muted-foreground text-sm">
          What we read to write this page, checked on {checkedOnLabel}. Spot
          something out of date?{" "}
          <a
            className={textLinkClassName}
            href="https://github.com/bklit/bklit-ui/issues"
            rel="noreferrer"
            target="_blank"
          >
            Open an issue
          </a>
          .
        </p>
        <ul className="m-0 flex flex-col gap-1.5 pl-5 text-muted-foreground text-sm">
          {library.sources.map((source) => (
            <li key={source.href}>
              <a
                className={textLinkClassName}
                href={source.href}
                rel="noreferrer"
                target="_blank"
              >
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </Section>

      <section className={cn(siteContainerClassName, "pt-12 md:pt-16")}>
        <div className="flex flex-col items-start gap-4 rounded-xl border border-border/64 bg-card/48 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <p className="m-0 font-heading font-semibold text-foreground text-lg">
              Try Bklit UI in your app
            </p>
            <p className="m-0 text-muted-foreground text-sm">
              Add a chart with one command:{" "}
              <code className="rounded-md border border-border/64 bg-muted/64 px-1.5 py-0.5 font-mono text-[0.8125rem] text-foreground">
                npx shadcn@latest add @bklit/line-chart
              </code>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button render={<Link href="/charts" />} variant="outline">
              Browse examples
            </Button>
            <Button render={<Link href="/compare" />} variant="ghost">
              Other comparisons
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
