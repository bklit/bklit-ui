import {
  SiteSectionHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { InlineMarkdown } from "@/components/inline-markdown";
import {
  Frame,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/ui/frame";
import { whyBklit } from "@/lib/compare";
import { cn } from "@/lib/utils";

/** "Why Bklit UI" on `/compare`: one small Frame per reason. */
export function WhyBklit({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="why-bklit"
      className={cn(siteContainerClassName, "pt-10 md:pt-12", className)}
    >
      <SiteSectionHeader
        className="sr-only"
        description="Bklit UI is an open-source chart library for React and React Native (beta). Here is what it leads with."
        title="Why Bklit UI"
        titleId="why-bklit"
      />
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {whyBklit.map((item) => (
          <li className="flex" key={item.title}>
            <Frame className="w-full">
              <FrameHeader className="px-4 py-3">
                <FrameTitle>
                  <h3 className="m-0 font-semibold text-foreground text-sm">
                    {item.title}
                  </h3>
                </FrameTitle>
              </FrameHeader>
              <FramePanel className="flex-1 p-4">
                <p className="m-0 text-pretty text-muted-foreground text-sm leading-relaxed">
                  <InlineMarkdown source={item.body} />
                </p>
              </FramePanel>
            </Frame>
          </li>
        ))}
      </ul>
    </section>
  );
}
