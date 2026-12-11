import { pastSponsors } from "@/lib/sponsors";

export function HomePastSponsors() {
  if (pastSponsors.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-3 pt-8 pb-2">
      <p className="text-muted-foreground text-sm">Past sponsors</p>
      <ul
        aria-label="Past sponsors"
        className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
      >
        {pastSponsors.map((sponsor) => (
          <li
            className="font-medium text-muted-foreground text-sm"
            key={sponsor.id}
          >
            {sponsor.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
