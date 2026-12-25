import type { SortedResult } from "fumadocs-core/search";
import type { SearchLink } from "fumadocs-ui/contexts/search";
import { chartLabels } from "@/components/charts/chart-slugs";
import { siteHeaderNavLinks } from "@/lib/site-nav-links";

const pages: SearchLink[] = [
  ["Home", "/"],
  ...siteHeaderNavLinks.map(
    ({ text, url }): SearchLink => [
      url === "/skills" ? "Agent Skills" : text,
      url,
    ]
  ),
  ["React Native", "/docs/react-native"],
  ["Theming", "/docs/theming"],
  ["Accessible Charts", "/docs/accessibility"],
  ["Chart Studio", "/studio"],
];

function page(content: string, url: string): SortedResult {
  return { id: url, type: "page", content, url };
}

const charts = Object.entries({
  ...chartLabels,
  "particle-line": "Particle Line",
}).map(([slug, name]) =>
  page(
    slug.endsWith("-chart") && !name.endsWith("Chart") ? `${name} Chart` : name,
    `/docs/components/${slug}`
  )
);

function normalize(value: string) {
  return value.toLowerCase().replace(/[\s/-]/g, "") || value;
}

export function searchGroups(
  search: string,
  links: SearchLink[],
  results: SortedResult[]
) {
  const term = normalize(search);
  const destinations = (links.length ? links : pages).map(([name, url]) =>
    page(name, url)
  );
  const matches = (item: SortedResult) =>
    normalize(item.content).includes(term);
  const pageGroup = { label: "Pages", items: destinations.filter(matches) };
  const chartGroup = {
    label: "Charts",
    items: charts
      .filter(matches)
      .sort(
        (a, b) =>
          normalize(a.content).indexOf(term) -
          normalize(b.content).indexOf(term)
      ),
  };
  if (!search) {
    return [pageGroup, chartGroup];
  }

  // A page and several snippets can all navigate to the same anchor.
  const direct = [...chartGroup.items, ...pageGroup.items];
  const seen = new Set(direct.map((item) => item.url));
  const sections: SortedResult[] = [];
  const docs: SortedResult[] = [];
  const first = direct[0];
  for (const result of results) {
    if (seen.has(result.url)) {
      continue;
    }
    seen.add(result.url);
    if (first && result.url.startsWith(`${first.url}#`)) {
      sections.push(result);
    } else {
      docs.push(result);
    }
  }
  return [
    chartGroup,
    pageGroup,
    { label: `In ${first?.content}`, items: sections },
    { label: "Documentation", items: docs },
  ];
}
