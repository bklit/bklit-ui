import type { ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";
import { Frame, FramePanel } from "@/components/ui/frame";

export function SkillPrompt({
  text,
  children,
}: {
  text: string;
  children?: ReactNode;
}) {
  const split = text.indexOf(" ");
  return (
    <Frame className="not-prose @container my-3 text-foreground">
      <div className="flex items-start justify-between gap-3 py-1 pr-1 pl-3">
        <code className="py-1.5 text-[0.8125rem] leading-5">
          <span className="text-[color-mix(in_oklab,var(--chart-1)_65%,var(--foreground))]">
            {text.slice(0, split)}
          </span>
          {text.slice(split)}
        </code>
        <CopyButton aria-label={`Copy prompt: ${text}`} text={text} />
      </div>
      {children && <FramePanel className="p-0">{children}</FramePanel>}
    </Frame>
  );
}
