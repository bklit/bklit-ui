import { usedByLogos } from "@/components/brands/used-by-logos";
import { siteContainerClassName } from "@/components/design/site-chrome";
import { cn } from "@/lib/utils";

export function UsedBySection({ className }: { className?: string }) {
  return (
    <section
      aria-label="Trusted by people at"
      className={cn(
        siteContainerClassName,
        "flex flex-col gap-4 py-6 lg:flex-row lg:items-center lg:gap-10 lg:py-8",
        className
      )}
    >
      <p className="shrink-0 font-mono text-[11px] text-muted-foreground uppercase leading-relaxed tracking-wider lg:w-20">
        Trusted by people at
      </p>
      <ul className="grid min-w-0 flex-1 snap-x grid-cols-[repeat(8,minmax(5.25rem,1fr))] gap-x-6 gap-y-2 overflow-x-auto md:grid-cols-8 lg:gap-x-8 lg:gap-y-4">
        {usedByLogos.map(({ id, name, href, Logo }) => (
          <li className="snap-start" key={id}>
            <a
              aria-label={name}
              className="flex h-9 items-center justify-center text-muted-foreground opacity-70 hover:text-foreground hover:opacity-100 focus-visible:opacity-100"
              href={href}
              rel="noopener noreferrer"
              target="_blank"
            >
              <Logo className="h-auto max-h-4 w-full max-w-24 sm:max-h-5" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
