"use client";

import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@/components/ui/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { Spinner } from "@/components/ui/spinner";
import {
  parseGithubRepo,
  SNAP_GITHUB_METRIC_LABEL,
  SNAP_GITHUB_METRICS,
  type SnapGithubError,
  type SnapGithubImport,
  type SnapGithubMetric,
} from "@/lib/snap/github";
import { cn } from "@/lib/utils";

const SHORT_LABEL: Record<SnapGithubMetric, string> = {
  ...SNAP_GITHUB_METRIC_LABEL,
  prs: "PRs",
};

/**
 * "github.com/owner/repo" → stars, commits, PRs or contributors over time,
 * with a title and source line to match.
 */
export function SnapGithubImportForm({
  onImport,
}: {
  onImport: (result: SnapGithubImport) => void;
}) {
  const [repo, setRepo] = useState("");
  const [metric, setMetric] = useState<SnapGithubMetric>("stars");
  const [status, setStatus] = useState<
    { kind: "idle" } | { kind: "busy" } | { kind: "error"; message: string }
  >({ kind: "idle" });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const name = parseGithubRepo(repo);
    if (!name) {
      setStatus({
        kind: "error",
        message: "Enter a repo like owner/repo or its GitHub URL.",
      });
      return;
    }
    setStatus({ kind: "busy" });
    try {
      const res = await fetch(
        `/api/share/github?repo=${encodeURIComponent(name)}&metric=${metric}`
      );
      const body = (await res.json().catch(() => ({}))) as Partial<
        SnapGithubImport & SnapGithubError
      >;
      if (res.status === 429) {
        // Rate limited: the server's message already says when to retry.
        const wait = Number(res.headers.get("Retry-After")) || 60;
        const message =
          body.error ??
          `Too many imports. Try again in ${Math.ceil(wait / 60)} min.`;
        toast.error(message);
        throw new Error(message);
      }
      if (!res.ok || body.error || !body.dataset) {
        throw new Error(body.error ?? "Couldn't reach GitHub.");
      }
      onImport(body as SnapGithubImport);
      setStatus({ kind: "idle" });
    } catch (error) {
      setStatus({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Couldn't reach GitHub.",
      });
    }
  };

  const busy = status.kind === "busy";

  return (
    <form className="flex flex-col gap-2.5" onSubmit={submit}>
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-xs">From GitHub</h3>
        {status.kind === "error" ? null : (
          <span className="text-[11px] text-muted-foreground">
            Public repos
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <Input
          aria-label="GitHub repository"
          autoCapitalize="off"
          autoComplete="off"
          className="flex-1"
          nativeInput
          onChange={(event) => setRepo(event.target.value)}
          placeholder="owner/repo or URL"
          size="sm"
          spellCheck={false}
          value={repo}
        />
        <Button disabled={busy} size="sm" type="submit" variant="outline">
          {busy ? <Spinner className="size-3.5" /> : null}
          Import
        </Button>
      </div>
      <SegmentedControl
        aria-label="GitHub metric"
        className="w-full"
        render={
          <RadioGroupPrimitive
            onValueChange={(value) => setMetric(value as SnapGithubMetric)}
            value={metric}
          />
        }
        size="sm"
      >
        {SNAP_GITHUB_METRICS.map((key) => (
          <SegmentedControlItem
            className="flex-1 px-2 text-xs"
            key={key}
            render={<RadioPrimitive.Root value={key} />}
          >
            {SHORT_LABEL[key]}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <p
        aria-live="polite"
        className={cn(
          "text-[11px] leading-4",
          status.kind === "error"
            ? "text-destructive-foreground"
            : "text-muted-foreground/80"
        )}
      >
        {status.kind === "error"
          ? status.message
          : "Stars and PRs as running totals, commits per week (last year), contributors by first commit."}
      </p>
    </form>
  );
}
