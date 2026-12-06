import { HomeFaqAccordion } from "@/components/design/home-faq-accordion";
import {
  SiteSectionHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { homeFaq, homeFaqJsonLd } from "@/lib/home-faq";

export function HomeFaqSection() {
  return (
    <section
      aria-labelledby="faq-heading"
      className="relative w-full pt-16 pb-16 md:pt-24 md:pb-24"
    >
      <JsonLd data={homeFaqJsonLd()} />
      <div
        className={`${siteContainerClassName} grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16`}
      >
        <div className="flex flex-col gap-6 lg:sticky lg:top-[calc(var(--site-header-height)+3rem)] lg:self-start">
          <SiteSectionHeader
            className="pb-0 md:pb-0"
            description="Everything you need to know about building React charts and React Native charts with Bklit UI."
            title="Frequently asked questions"
            titleId="faq-heading"
          />
          <div className="flex flex-col gap-3 rounded-xl border border-border/64 bg-card/48 p-5">
            <p className="font-medium text-foreground text-sm">
              Still have a question?
            </p>
            <p className="text-pretty text-muted-foreground text-sm">
              Ask in the community Discord or start a discussion on GitHub.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                render={
                  <a
                    href="https://discord.gg/75s4frfE8X"
                    rel="noreferrer"
                    target="_blank"
                  />
                }
                size="sm"
                variant="outline"
              >
                Join Discord
              </Button>
              <Button
                render={
                  <a
                    href="https://github.com/bklit/bklit-ui/discussions"
                    rel="noreferrer"
                    target="_blank"
                  />
                }
                size="sm"
                variant="ghost"
              >
                GitHub discussions
              </Button>
            </div>
          </div>
        </div>
        <HomeFaqAccordion items={homeFaq} />
      </div>
    </section>
  );
}
