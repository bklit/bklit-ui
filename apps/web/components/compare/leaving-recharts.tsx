import {
  SiteSectionHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { InlineMarkdown } from "@/components/inline-markdown";
import { Frame, FramePanel } from "@/components/ui/frame";
import { leavingRecharts } from "@/lib/compare";
import { cn } from "@/lib/utils";

/** `/compare`: which library to move to from Recharts, one need per row. */
export function LeavingRecharts() {
  return (
    <section
      aria-labelledby="leaving-recharts"
      className={cn(siteContainerClassName, "pt-12 md:pt-16")}
    >
      <SiteSectionHeader
        description="The best replacement depends on why you're moving, and it isn't always ours."
        title="Leaving Recharts? Pick by need"
        titleId="leaving-recharts"
      />
      <Frame>
        <FramePanel className="p-0">
          <dl className="m-0 divide-y divide-border/64 text-sm">
            {leavingRecharts.map((item) => (
              <div
                className="grid gap-x-8 gap-y-1 px-4 py-3 sm:px-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
                key={item.need}
              >
                <dt className="text-pretty font-medium text-foreground">
                  {item.need}
                </dt>
                <dd className="m-0 text-pretty text-muted-foreground">
                  <InlineMarkdown source={item.pick} />
                </dd>
              </div>
            ))}
          </dl>
        </FramePanel>
      </Frame>
    </section>
  );
}
