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
import { bklitLineChartCode, type CompareLibrary } from "@/lib/compare";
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
        {library.benchmarked ? (
          <p className="mt-4 text-pretty text-muted-foreground text-sm">
            Bundle sizes are measured at build time for a minimal line chart
            (minified, React external). For mount, update and hover timings, run
            the{" "}
            <Link
              className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              href="/benchmarks"
            >
              live benchmark
            </Link>{" "}
            in your own browser.
          </p>
        ) : null}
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
