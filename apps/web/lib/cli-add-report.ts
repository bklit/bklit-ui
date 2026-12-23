import registry from "../public/r/registry.json";

const VERSION = /^\d+\.\d+\.\d+[\w.-]{0,20}$/;
const known = new Set(registry.items.map((item) => item.name));

/** The registry items and version in an `@bklit/add` report, or null if invalid. */
export function parseCliAddReport(body: unknown) {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { items, version } = body as Record<string, unknown>;
  if (
    !Array.isArray(items) ||
    typeof version !== "string" ||
    !VERSION.test(version)
  ) {
    return null;
  }
  const names = [...new Set(items)].filter((item) => known.has(item));
  return names.length > 0 ? { items: names as string[], version } : null;
}
