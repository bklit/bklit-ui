import Link from "next/link";
import type { ReactNode } from "react";
import {
  SiteDivider,
  SitePageHeader,
  SiteSectionHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { InlineMarkdown } from "@/components/inline-markdown";
import { Button } from "@/components/ui/button";
import {
  Frame,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/ui/frame";
import {
  SHADCN_CHARTS_CHECKED_ON,
  shadcnChartsFaq,
  shadcnChartsMethod,
  shadcnChartsPage,
  shadcnChartsSources,
  shadcnChartsTables,
} from "@/lib/shadcn-charts-compare";
import { cn } from "@/lib/utils";
import { compareLinkClassName } from "./compare-marks";

const checkedOnLabel = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(SHADCN_CHARTS_CHECKED_ON));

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

/** Visible trail matching the page's `BreadcrumbList` JSON-LD. */
function Breadcrumbs() {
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
          shadcn charts
        </li>
      </ol>
    </nav>
  );
}

function OursNote() {
  return (
    <span className="ml-1.5 font-normal text-muted-foreground text-xs">
      (ours)
    </span>
  );
}

/** One row per source; rows restyle as stacked cards below `lg`. */
function FactsTable({ table }: { table: (typeof shadcnChartsTables)[number] }) {
  return (
    <Frame>
      <FrameHeader className="px-4 py-3">
        <FrameTitle>
          <h3 className="m-0 font-medium text-muted-foreground text-sm">
            {table.title}
          </h3>
        </FrameTitle>
      </FrameHeader>
      <FramePanel className="overflow-clip p-0">
        <table
          className="w-full border-collapse text-left text-sm max-lg:block lg:table-fixed"
          // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
          role="table"
        >
          <caption className="sr-only">
            {table.title}: {shadcnChartsSources.length} sources of shadcn charts
          </caption>
          <thead className="max-lg:sr-only">
            <tr
              className="border-border/64 border-b"
              // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
              role="row"
            >
              {["Source", ...table.columns.map((column) => column.label)].map(
                (label) => (
                  <th
                    className="px-4 py-2.5 align-bottom font-normal text-muted-foreground text-xs"
                    key={label}
                    // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
                    role="columnheader"
                    scope="col"
                  >
                    {label}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/64 max-lg:block">
            {shadcnChartsSources.map((source) => (
              <tr
                className="max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-4 max-lg:gap-y-3 max-lg:p-4"
                key={source.id}
                // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
                role="row"
              >
                <th
                  className="align-top font-medium text-foreground max-lg:col-span-full lg:px-4 lg:py-3"
                  // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
                  role="rowheader"
                  scope="row"
                >
                  {source.name}
                  {source.ours ? <OursNote /> : null}
                </th>
                {table.columns.map((column) => (
                  <td
                    className={cn(
                      "wrap-break-word min-w-0 text-pretty align-top text-muted-foreground lg:px-4 lg:py-3",
                      column.key === "install" && "max-sm:col-span-full"
                    )}
                    key={column.key}
                    // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
                    role="cell"
                  >
                    <span
                      aria-hidden
                      className="mb-0.5 block text-muted-foreground/80 text-xs lg:hidden"
                    >
                      {column.label}
                    </span>
                    <InlineMarkdown source={source.facts[column.key]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </FramePanel>
    </Frame>
  );
}

/** `/compare/shadcn-charts`: places to get charts for a shadcn/ui app. */
export function ShadcnChartsView() {
  return (
    <main className="flex flex-1 flex-col pb-16 md:pb-24">
      <SitePageHeader
        actions={
          <>
            <Button render={<Link href="#side-by-side" />}>
              See the comparison
            </Button>
            <Button render={<Link href="/charts" />} variant="outline">
              Browse Bklit charts
            </Button>
          </>
        }
        description={shadcnChartsPage.answer}
        eyebrow={<Breadcrumbs />}
        title={shadcnChartsPage.heading}
      />
      <SiteDivider />

      <Section
        description={`${shadcnChartsPage.disclosure} Checked on ${checkedOnLabel}.`}
        id="side-by-side"
        title="Side by side"
      >
        <div className="flex flex-col gap-4">
          {shadcnChartsTables.map((table) => (
            <FactsTable key={table.id} table={table} />
          ))}
        </div>
        <ul className="mt-5 mb-0 grid gap-x-10 gap-y-2 pl-5 text-muted-foreground text-xs leading-relaxed md:grid-cols-2">
          {shadcnChartsMethod.map((note) => (
            <li className="text-pretty" key={note}>
              <InlineMarkdown source={note} />
            </li>
          ))}
        </ul>
      </Section>

      <Section
        description="Each of these is the right answer for someone."
        id="which-to-choose"
        title="Which should you choose?"
      >
        <Frame>
          <FramePanel className="p-0">
            <ul className="m-0 list-none divide-y divide-border/64 p-0">
              {shadcnChartsSources.map((source) => (
                <li
                  className="grid gap-x-8 gap-y-1.5 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]"
                  key={source.id}
                >
                  <h3 className="m-0 font-medium text-foreground text-sm">
                    Choose {source.name} when
                    {source.ours ? <OursNote /> : null}
                  </h3>
                  <div className="flex flex-col gap-1.5 text-muted-foreground text-sm leading-relaxed">
                    <p className="m-0 text-pretty">
                      <InlineMarkdown source={source.chooseWhen} />
                    </p>
                    <p className="m-0 flex flex-wrap gap-x-4 gap-y-1">
                      <a
                        className={compareLinkClassName}
                        href={source.homepage}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {source.name}
                      </a>
                      {source.more ? (
                        <Link
                          className={compareLinkClassName}
                          href={source.more.href}
                        >
                          {source.more.label}
                        </Link>
                      ) : null}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </FramePanel>
        </Frame>
      </Section>

      <Section id="faq" title="Questions">
        <Frame>
          <FramePanel className="p-0">
            <dl className="m-0 divide-y divide-border/64">
              {shadcnChartsFaq.map((item) => (
                <div
                  className="flex flex-col gap-2 px-4 py-5 sm:px-5"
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
          </FramePanel>
        </Frame>
      </Section>

      <Section id="sources" title="Sources">
        <p className="mt-0 mb-4 text-pretty text-muted-foreground text-sm">
          What we read to write this page, checked on {checkedOnLabel}. Spot
          something out of date?{" "}
          <a
            className={compareLinkClassName}
            href="https://github.com/bklit/bklit-ui/issues"
            rel="noreferrer"
            target="_blank"
          >
            Open an issue
          </a>
          , or see how the{" "}
          <Link className={compareLinkClassName} href="/compare">
            chart libraries compare
          </Link>
          .
        </p>
        <ul className="m-0 grid gap-x-10 gap-y-1.5 pl-5 text-muted-foreground text-sm md:grid-cols-2">
          {shadcnChartsSources
            .flatMap((source) => source.sources)
            .map((link) => (
              <li key={link.href}>
                <a
                  className={compareLinkClassName}
                  href={link.href}
                  rel="noreferrer"
                  target="_blank"
                >
                  <span>
                    <InlineMarkdown source={link.label} />
                  </span>
                </a>
              </li>
            ))}
        </ul>
      </Section>
    </main>
  );
}
