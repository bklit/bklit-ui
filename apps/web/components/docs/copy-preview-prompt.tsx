"use client";

import { usePathname } from "next/navigation";
import { CopyAction, useCopyFeedback } from "@/components/copy-button";
import { useCustomizeCodeRef } from "@/components/docs/customize/customize-context";
import { getAnalyticsUrl, trackEvent } from "@/lib/analytics/track-client";
import { SITE_URL } from "@/lib/site-url";

export function CopyPreviewPrompt({
  name,
  example,
}: {
  name: string;
  example?: { title: string; anchorId?: string; code: string };
}) {
  const pathname = usePathname();
  const codeRef = useCustomizeCodeRef();
  const { copy, status } = useCopyFeedback();

  async function copyPrompt() {
    const code = example?.code ?? codeRef?.current?.();
    const docsPath = example ? `/docs/components/${name}` : pathname;
    const anchor = example?.anchorId ? `#${example.anchorId}` : "";
    const prompt = [
      `Implement the Bklit UI "${example?.title ?? name}" example in my project: ${SITE_URL}${pathname}${anchor}`,
      `Follow ${SITE_URL}${docsPath}.md and use the bklit-ui skill if available.`,
      "Match the preview's styling and interactions. Adapt the data keys to my data, use my theme tokens and import from the installed chart files, not @bklitui/ui.",
      code && `Reference:\n\`\`\`tsx\n${code.trim()}\n\`\`\``,
    ]
      .filter(Boolean)
      .join("\n\n");
    if (await copy(prompt)) {
      trackEvent(example ? "charts_copy_prompt" : "docs_copy_prompt", {
        chart: name,
        title: example?.title,
        url: getAnalyticsUrl(),
      });
    }
  }

  return (
    <CopyAction
      aria-label={`Copy prompt for ${example?.title ?? name} preview`}
      onClick={copyPrompt}
      size="compact"
      status={status}
      variant={example ? "outline" : "default"}
    />
  );
}
