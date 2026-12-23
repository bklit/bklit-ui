import type { CompareFaq, CompareLink } from "@/lib/compare";

/**
 * `/compare/shadcn-charts`: where to get charts for a shadcn/ui app. The page,
 * its JSON-LD and its Markdown version all read this file.
 *
 * Same rules as `lib/compare.ts`: every claim comes from the project's own
 * site, repo or registry (`sources`), and anything we can't find there is
 * "Not stated". When you re-check them, bump `SHADCN_CHARTS_CHECKED_ON`.
 *
 * How the less obvious cells were read:
 * - Chart types: chart families with their own page or category in the
 *   project's gallery, docs or registry. Tooltip pages, style variants and
 *   non-chart widgets (progress bars, trackers) don't count.
 * - Last updated: the latest commit to the free chart source on the default
 *   branch, or the npm release when the charts come from a package.
 * - Install check: shadcn CLI 4.24.1 in an empty Vite + Tailwind 4 project with
 *   package scripts off, then `tsc --noEmit`. No downloaded code was run.
 */
export const SHADCN_CHARTS_CHECKED_ON = "2026-12-23";

export const SHADCN_CHARTS_PATH = "/compare/shadcn-charts";

const NOT_STATED = "Not stated";

/** Table columns, split in two so each table fits without sideways scrolling. */
export const shadcnChartsTables = [
  {
    id: "what-you-get",
    title: "What you get",
    columns: [
      { key: "engine", label: "Rendering engine" },
      { key: "chartTypes", label: "Chart types" },
      { key: "animation", label: "Animation" },
      { key: "darkMode", label: "Dark mode" },
      { key: "native", label: "React Native" },
    ],
  },
  {
    id: "how-you-get-it",
    title: "How you get it",
    columns: [
      { key: "license", label: "Licence" },
      { key: "access", label: "Account or payment for code" },
      { key: "install", label: "Install" },
      { key: "updated", label: "Last updated" },
    ],
  },
] as const;

export type ShadcnChartsFact =
  (typeof shadcnChartsTables)[number]["columns"][number]["key"];

export interface ShadcnChartsSource {
  id: string;
  name: string;
  homepage: string;
  /** Our own project: disclosed wherever it is listed. */
  ours?: boolean;
  /** Inline markdown. */
  facts: Record<ShadcnChartsFact, string>;
  /** "Choose X when …". Inline markdown. */
  chooseWhen: string;
  /** Our page that goes deeper, when there is one. */
  more?: CompareLink;
  sources: CompareLink[];
}

/** shadcn/ui first (the default), then alphabetical. */
export const shadcnChartsSources: ShadcnChartsSource[] = [
  {
    id: "shadcn-ui",
    name: "shadcn/ui charts",
    homepage: "https://ui.shadcn.com/charts",
    facts: {
      engine: "Recharts v3 (SVG)",
      chartTypes: "6: area, bar, line, pie, radar, radial",
      animation: "Recharts' built-in entrance, on by default",
      darkMode: "Yes, shadcn/ui theme tokens",
      native: NOT_STATED,
      license: "MIT",
      access: "None",
      install: "`npx shadcn@latest add chart`",
      updated: "4 September 2026 (chart component)",
    },
    chooseWhen:
      "the six basic types cover you, or you want the default with the fewest moving parts. It is a thin layer over Recharts, so Recharts docs and examples apply directly, and installing it adds only two files.",
    more: { label: "Bklit UI vs Recharts", href: "/compare/recharts" },
    sources: [
      {
        label: "shadcn/ui chart docs",
        href: "https://ui.shadcn.com/docs/components/chart",
      },
      {
        label: "shadcn/ui charts gallery",
        href: "https://ui.shadcn.com/charts/area",
      },
      {
        label: "shadcn/ui on GitHub",
        href: "https://github.com/shadcn-ui/ui",
      },
      {
        label: "Recharts: `isAnimationActive` on Line",
        href: "https://recharts.github.io/en-US/api/Line/",
      },
    ],
  },
  {
    id: "bklit",
    name: "Bklit UI",
    homepage: "https://bklit.com/charts",
    ours: true,
    facts: {
      engine: "SVG with d3 scales and shapes, no Recharts",
      chartTypes:
        "23, including candlestick, sankey, Gantt, heatmap, funnel, box plot and maps",
      animation: "On by default, with Motion",
      darkMode: "Yes, CSS variables",
      native: "Beta: 12 chart types",
      license: "MIT (the Studio editor is proprietary)",
      access: "None",
      install: "`npx shadcn@latest add @bklit/line-chart`",
      updated: "18 December 2026",
    },
    chooseWhen:
      "you want chart types beyond the basics without Recharts, motion that is already tuned, or the same charts in a React Native app. The trade-off is more code in your repo: the line chart and its shared parts came to 100 files in our install check.",
    more: { label: "Browse the charts", href: "/charts" },
    sources: [
      {
        label: "Bklit UI chart gallery",
        href: "https://bklit.com/charts",
      },
      {
        label: "Bklit UI on GitHub",
        href: "https://github.com/bklit/bklit-ui",
      },
    ],
  },
  {
    id: "evilcharts",
    name: "EvilCharts",
    homepage: "https://evilcharts.com/",
    facts: {
      engine:
        "Your pick per chart: Recharts (SVG) or Apache ECharts (canvas, SVG optional)",
      chartTypes:
        "9: area, bar, composed, heatmap, line, pie, radar, radial, sankey",
      animation: "Entrance reveal on by default, with Motion",
      darkMode: "Yes, light and dark colours per series",
      native: NOT_STATED,
      license: "MIT",
      access: "None",
      install: "`npx shadcn@latest add @evilcharts/recharts-line-chart`",
      updated: "29 October 2026",
    },
    chooseWhen:
      "you like its glowing, patterned look, or you want to stay on Recharts. Its ECharts versions draw to canvas by default, which suits dense or fast-updating data better than SVG does.",
    sources: [
      {
        label: "EvilCharts introduction (engines and renderers)",
        href: "https://evilcharts.com/docs",
      },
      {
        label: "EvilCharts registry index",
        href: "https://evilcharts.com/r/registry.json",
      },
      {
        label: "EvilCharts on GitHub",
        href: "https://github.com/legions-developer/evilcharts",
      },
    ],
  },
  {
    id: "reui",
    name: "ReUI",
    homepage: "https://reui.io/components/chart",
    facts: {
      engine: "Recharts v3 (SVG)",
      chartTypes:
        "6 in the free examples: area, bar, line, pie, radar, radial. Pro blocks add more, such as sankey and slope",
      animation: "Recharts' built-in entrance; 1 of 25 examples uses Motion",
      darkMode: "Yes, shadcn/ui theme tokens",
      native: NOT_STATED,
      license: "MIT for free examples; commercial licence for Pro blocks",
      access:
        "None for the 25 free examples; a paid licence for the 54 Pro chart blocks",
      install: "`npx shadcn@latest add @reui/c-chart-1`",
      updated: "11 October 2026 (free examples)",
    },
    chooseWhen:
      "you want finished chart cards on top of the standard shadcn/ui chart component, from a kit that also has data grids, forms and full dashboard blocks. Budget for a licence if you want the Pro blocks.",
    sources: [
      {
        label: "ReUI chart examples",
        href: "https://reui.io/components/chart",
      },
      { label: "ReUI Pro chart blocks", href: "https://reui.io/blocks/chart" },
      { label: "ReUI pricing", href: "https://reui.io/pricing" },
      { label: "ReUI licence", href: "https://reui.io/legal/license" },
      { label: "ReUI on GitHub", href: "https://github.com/keenthemes/reui" },
    ],
  },
  {
    id: "shadcn-io",
    name: "shadcn.io charts",
    homepage: "https://www.shadcn.io/charts",
    facts: {
      engine: "TanStack Charts (SVG)",
      chartTypes:
        "44, including treemap, network, violin, ridgeline, globe and sankey",
      animation: "Entrance on by default",
      darkMode: "Yes, shadcn/ui theme tokens",
      native: NOT_STATED,
      license:
        "Free for personal and commercial projects; licence name not stated for its versions",
      access: "Free account to see the code and install; no payment",
      install:
        "`npx shadcn@latest add` with a URL tied to your account, shown after sign-in",
      updated: NOT_STATED,
    },
    chooseWhen:
      "you need the widest choice of chart types here, or the same charts in Vue, Svelte, Solid, Angular or Web Components, and signing in to get the code is fine. It is an independent project, not part of shadcn/ui.",
    sources: [
      {
        label: "shadcn.io charts and FAQ",
        href: "https://www.shadcn.io/charts",
      },
      {
        label: "shadcn.io line chart docs",
        href: "https://www.shadcn.io/charts/line",
      },
      {
        label: "shadcn.io llms.txt (what is free)",
        href: "https://www.shadcn.io/llms.txt",
      },
    ],
  },
  {
    id: "tanstack-charts",
    name: "TanStack Charts shadcn catalog",
    homepage: "https://tanstack.com/charts/catalog/collections/shadcn",
    facts: {
      engine: "TanStack Charts (SVG, canvas opt-in)",
      chartTypes:
        "6 in the shadcn collection: area, bar, line, pie, radar, radial. The full catalog covers many more",
      animation: "Opt-in",
      darkMode: "Yes, shadcn/ui theme tokens",
      native: "Experimental adapter in the library",
      license: "MIT",
      access: "None",
      install: "`npm install @tanstack/charts`, then copy an example's source",
      updated: "22 December 2026 (1.6.1)",
    },
    chooseWhen:
      "you want the official shadcn/ui examples without Recharts, a chart grammar you can build your own types with, or one library across several frameworks. You assemble more yourself, and the engine stays an npm dependency.",
    more: {
      label: "Bklit UI vs TanStack Charts",
      href: "/compare/tanstack-charts",
    },
    sources: [
      {
        label: "TanStack Charts: shadcn/ui collection",
        href: "https://tanstack.com/charts/catalog/collections/shadcn",
      },
      {
        label: "TanStack Charts installation (React Native, canvas)",
        href: "https://github.com/TanStack/charts/blob/main/docs/installation.md",
      },
      {
        label: "TanStack Charts releases",
        href: "https://github.com/TanStack/charts/releases",
      },
    ],
  },
  {
    id: "tremor",
    name: "Tremor",
    homepage: "https://tremor.so/",
    facts: {
      engine: "Recharts (SVG)",
      chartTypes: "6: area, bar, combo, donut, line, spark",
      animation: "Series animation is off in the source",
      darkMode: "Yes, Tailwind `dark:` classes",
      native: NOT_STATED,
      license: "Apache-2.0",
      access: "None",
      install: "Copy and paste from the docs",
      updated: "12 April 2025 (chart components)",
    },
    chooseWhen:
      "you want plain dashboard charts with simple props, plus matching tables, inputs and filters, and copy and paste is fine. It is Tailwind-based rather than a shadcn registry, and its charts have not changed since April 2025.",
    more: { label: "Bklit UI vs Tremor", href: "/compare/tremor" },
    sources: [
      {
        label: "Tremor line chart docs",
        href: "https://tremor.so/docs/visualizations/line-chart",
      },
      {
        label: "Tremor on GitHub",
        href: "https://github.com/tremorlabs/tremor",
      },
    ],
  },
];

export const shadcnChartsPage = {
  /** The root template appends `| Bklit UI`; keep the total under 60. */
  title: "Best shadcn Charts: 7 Sources Compared (2026)",
  heading: "Best shadcn charts, compared",
  description:
    "Where to get shadcn charts: shadcn/ui, Bklit UI, EvilCharts, shadcn.io, ReUI, TanStack Charts and Tremor compared on engine, chart types, licence and install.",
  /** The quotable answer. Plain text: also the page's JSON-LD abstract. */
  answer:
    "For basic charts in a shadcn/ui app, start with shadcn/ui's own: six chart types on Recharts, MIT licensed. For more types without Recharts, Bklit UI has 23 with motion built in and no account needed, and shadcn.io has 44 but asks for a free account to get the code. EvilCharts is the pick for a bolder look on Recharts or ECharts.",
  disclosure:
    "We make Bklit UI, so read this with that in mind. Facts about the other six come from their own sites, repos and registries, and each entry says when to pick it over ours.",
} as const;

/** How the tables were filled in, shown under them. */
export const shadcnChartsMethod = [
  "Chart types are chart families with their own page or category in the project's gallery, docs or registry. Tooltip pages, style variants, progress bars and trackers are not counted.",
  "Last updated is the latest commit to the free chart source, or the npm release where the charts come from a package. “Not stated” means we could not find it in the project's own pages.",
  "We installed one chart each from shadcn/ui, Bklit UI, ReUI and both EvilCharts engines with shadcn CLI 4.24.1 in an empty Vite and Tailwind 4 project. All five installed without an account and passed a TypeScript check; EvilCharts' Recharts version needed the `cn` helper that `shadcn init` normally adds. We did not run the charts.",
  "A ReUI Pro block returned “Authentication required” without a licence key. For TanStack Charts we only installed the npm package. We did not install shadcn.io's charts, which need an account, or Tremor's, which are copied by hand.",
];

/** Visible FAQ and `FAQPage` JSON-LD. Inline markdown. */
export const shadcnChartsFaq: CompareFaq[] = [
  {
    question: "What are the best shadcn charts?",
    answer:
      "It depends on what you need. shadcn/ui's own charts are the simplest start for area, bar, line, pie, radar and radial charts. Bklit UI (ours) adds more types, built-in motion and a React Native beta. EvilCharts suits a bolder look or canvas rendering, shadcn.io has the most chart types, and ReUI has ready-made chart cards.",
  },
  {
    question: "Can I use shadcn charts without Recharts?",
    answer:
      "Yes. Bklit UI draws SVG with d3, shadcn.io and the TanStack Charts catalog use TanStack Charts, and EvilCharts has an Apache ECharts version of each chart. shadcn/ui's own charts, ReUI's free examples and Tremor are built on Recharts. If you are moving existing charts, see the [Recharts migration guide](/docs/migrating-from-recharts).",
  },
  {
    question: "What is a good EvilCharts alternative?",
    answer:
      "For animated charts that install the same way, Bklit UI covers 23 chart types to EvilCharts' 9 and doesn't use Recharts or ECharts. If you want to stay on Recharts with a plainer style, use shadcn/ui's own charts or ReUI. EvilCharts is still the better choice if you want canvas rendering or its glow and pattern styles.",
  },
  {
    question:
      "Which shadcn chart registries can I install from without an account?",
    answer:
      "shadcn/ui, Bklit UI (`@bklit`), EvilCharts (`@evilcharts`) and ReUI's free examples (`@reui`) all installed with the shadcn CLI and no sign-in when we checked. shadcn.io needs a free account, and ReUI's Pro blocks need a paid licence. The [shadcn registry directory](https://ui.shadcn.com/docs/directory) lists others we have not compared.",
  },
  {
    question: "How do shadcn.io's charts relate to Bklit UI and shadcn/ui?",
    answer:
      "shadcn.io is an independent project, separate from shadcn/ui and from us. [Its charts page](https://www.shadcn.io/charts) says: “They're bklit's charts (bklit-ui, MIT), rebuilt on TanStack Charts and drawn in shadcn/ui's tokens”. The two differ in rendering engine, number of chart types, supported frameworks and how you get the code.",
  },
  {
    question: "Do any shadcn charts work in React Native?",
    answer:
      "Bklit UI has [React Native charts](/docs/react-native) in beta, with 12 chart types for Expo and React Native. TanStack Charts has an experimental React Native adapter, though its shadcn examples are written for the web. The other sources here don't state React Native support.",
  },
];
