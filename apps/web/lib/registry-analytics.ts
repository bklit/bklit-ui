import { createHash } from "node:crypto";
import { OpenPanel } from "@openpanel/nextjs";

import {
  getOpenPanelClientId,
  getOpenPanelClientSecret,
  isOpenPanelConfigured,
} from "./openpanel-env";

const REGISTRY_ITEM_PATH = /^\/r\/([\w-]+)\.json$/;
const EXAMPLE_NAME = /-example$/;
const BLOCK_NAME = /-\d{2}$/;
const CHART_NAME = /-chart$|^(particle-line|profit-loss-line|sparkline)$/;
const SHADCN_USER_AGENT = /^shadcn\b/i;
const BOT_USER_AGENT = /bot|crawl|spider|slurp|preview|headless/i;

// Preview deploys and local servers would add our own test installs.
const op =
  process.env.VERCEL_ENV === "production" && isOpenPanelConfigured()
    ? new OpenPanel({
        clientId: getOpenPanelClientId(),
        clientSecret: getOpenPanelClientSecret(),
      })
    : null;

export function registryItemName(pathname: string) {
  return REGISTRY_ITEM_PATH.exec(pathname)?.[1] ?? null;
}

export function registryItemKind(name: string) {
  if (EXAMPLE_NAME.test(name)) {
    return "example";
  }
  if (BLOCK_NAME.test(name)) {
    return "block";
  }
  return CHART_NAME.test(name) ? "chart" : "part";
}

export function classifyClient(userAgent: string) {
  if (SHADCN_USER_AGENT.test(userAgent)) {
    return "shadcn";
  }
  if (BOT_USER_AGENT.test(userAgent)) {
    return "bot";
  }
  return userAgent.includes("Mozilla/") ? "browser" : "other";
}

/**
 * Anonymous visitor id that changes daily, so raw IPs never leave the server.
 * It ignores the user agent: `@bklit/add` runs shadcn, and both should count as
 * the same visitor.
 */
function anonymousVisitorId(headers: Headers) {
  const ip =
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "";
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256")
    .update(`${getOpenPanelClientSecret()}|${day}|${ip}`)
    .digest("hex")
    .slice(0, 32);
}

/**
 * A registry file was requested. One `shadcn add` fetches a chart and about a
 * dozen parts it depends on, so parts are skipped: they say nothing about what
 * was asked for.
 */
export async function trackRegistryFetch(headers: Headers, item: string) {
  const kind = registryItemKind(item);
  const userAgent = headers.get("user-agent") ?? "";
  const client = classifyClient(userAgent);
  if (!op || kind === "part" || client === "bot") {
    return;
  }

  await op.track("registry_fetch", {
    profileId: anonymousVisitorId(headers),
    item,
    kind,
    client,
    userAgent,
    country: headers.get("x-vercel-ip-country") ?? "",
  });
}

/** `@bklit/add` finished adding these items, one event for each. */
export async function trackCliAdd(
  headers: Headers,
  items: string[],
  version: string
) {
  if (!op) {
    return;
  }

  const profileId = anonymousVisitorId(headers);
  const country = headers.get("x-vercel-ip-country") ?? "";
  await Promise.all(
    items.map((item) =>
      op.track("bklit_add", {
        profileId,
        item,
        kind: registryItemKind(item),
        version,
        country,
      })
    )
  );
}
