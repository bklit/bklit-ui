const REGISTRY_URL = "https://bklit.com/r/registry.json";
const TIMEOUT_MS = 10_000;
const SCOPE = /^@bklit\//;
const CHART_SUFFIX = /-chart$/;

/** Charts whose registry name doesn't end in `-chart`. */
const OTHER_CHARTS = new Set([
  "particle-line",
  "profit-loss-line",
  "sparkline",
]);

const INSTALLABLE_TYPES = new Set(["registry:component", "registry:block"]);

/** Every item people can add, from the live registry. */
export async function fetchItems() {
  const response = await fetch(REGISTRY_URL, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${REGISTRY_URL} returned ${response.status}`);
  }
  const { items } = await response.json();
  return items.filter((item) => INSTALLABLE_TYPES.has(item.type));
}

/** Group items for `bklit list`. */
export function groupItems(items) {
  const groups = { charts: [], blocks: [], parts: [] };
  for (const item of items) {
    if (item.type === "registry:block") {
      groups.blocks.push(item);
    } else if (item.name.endsWith("-chart") || OTHER_CHARTS.has(item.name)) {
      groups.charts.push(item);
    } else {
      groups.parts.push(item);
    }
  }
  for (const group of Object.values(groups)) {
    group.sort((a, b) => a.name.localeCompare(b.name));
  }
  return groups;
}

function editDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[b.length];
}

/**
 * Match what someone typed to a registry name: `area-chart`, `@bklit/area-chart`
 * or just `area`. Returns the closest name as `suggestion` when nothing matches.
 */
export function resolveName(input, names) {
  const wanted = input.toLowerCase().replace(SCOPE, "");
  for (const candidate of [wanted, `${wanted}-chart`]) {
    if (names.includes(candidate)) {
      return { name: candidate };
    }
  }

  let suggestion;
  let best = 4;
  for (const name of names) {
    const distance = Math.min(
      editDistance(wanted, name),
      editDistance(wanted, name.replace(CHART_SUFFIX, ""))
    );
    if (distance < best && distance < wanted.length) {
      best = distance;
      suggestion = name;
    }
  }
  return { suggestion };
}
