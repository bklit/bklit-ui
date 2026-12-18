"use client";

import { Icon } from "@bklitui/icons";
import { getAnalyticsUrl, trackEvent } from "@/lib/analytics/track-client";
import {
  pastSponsors,
  premiumSponsorSlots,
  silverSponsorSlots,
  sponsorLink,
  sponsorTierLabels,
} from "@/lib/sponsors";
import { cn } from "@/lib/utils";
import { action, header, label, rail } from "./styles";

function trackSponsorClick(location: "button" | "card", sponsorUrl: string) {
  trackEvent("homepage_sponsor_click", {
    location,
    url: getAnalyticsUrl(),
    sponsor_url: sponsorUrl,
  });
}

export function HomeSponsorsSection() {
  return (
    <section aria-labelledby="sponsors-heading" className={rail}>
      <div className={header}>
        <h2 className={label} id="sponsors-heading">
          Our sponsors
        </h2>
        <a
          className={action}
          href={sponsorLink}
          onClick={() => trackSponsorClick("button", sponsorLink)}
          rel="noreferrer"
          target="_blank"
        >
          Become a sponsor <Icon name="IconArrowUpRight" size={16} />
        </a>
      </div>
      <div className="grid grid-cols-2 gap-px bg-border/64 py-px lg:grid-cols-4">
        {(["premium", "silver"] as const).map((tier) => {
          const premium = tier === "premium";
          const slots = premium ? premiumSponsorSlots : silverSponsorSlots;
          return slots.map((sponsor) => {
            if (sponsor === "placeholder") {
              return null;
            }
            const { id, name, Logo, href } = sponsor;
            const tierLabel = sponsorTierLabels[tier];
            return (
              <a
                aria-label={`${name}, ${tierLabel}`}
                className="grid min-h-32 place-items-center bg-sidebar px-6 transition-colors hover:bg-background focus-visible:outline-2 focus-visible:-outline-offset-2 lg:min-h-44"
                href={href}
                key={id}
                onClick={() => trackSponsorClick("card", href)}
                rel="noreferrer"
                target="_blank"
                title={`${name} · ${tierLabel}`}
              >
                <Logo
                  className={cn(
                    "h-auto w-full",
                    premium ? "max-h-8 max-w-44" : "max-h-5 max-w-24"
                  )}
                />
              </a>
            );
          });
        })}
      </div>
      {pastSponsors.length > 0 && (
        <p className="px-4 py-5 text-muted-foreground text-sm sm:px-6 lg:px-4 xl:px-7">
          Past sponsors: {pastSponsors.map(({ name }) => name).join(" and ")}
        </p>
      )}
    </section>
  );
}
