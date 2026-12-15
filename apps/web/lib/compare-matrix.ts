import type { BenchLibraryId } from "@/components/benchmarks/types";
import {
  formatReferenceDate,
  formatReferenceValue,
  getReferenceResult,
  REFERENCE_MAIN_SIZE,
  REFERENCE_RUN,
} from "@/lib/benchmark-reference";
import { compareBenchmarkId } from "@/lib/compare-benchmarks";
import { type CompareSlug, compareIndex } from "@/lib/compare-index";

/**
 * Cross-library feature matrix on `/compare`. Same rules as `lib/compare.ts`:
 * every cell about another library must be checkable against that library's
 * own docs (sources are listed on each `/compare/[library]` page), and
 * partial answers carry a footnote. Checked on 2026-12-15.
 */
export type CompareSupport = "yes" | "partial" | "no";

export interface CompareMatrixCell {
  support?: CompareSupport;
  text?: string;
  /** Footnote, numbered in order of first appearance. */
  note?: string;
}

export type CompareMatrixColumnId = "bklit" | CompareSlug;

export interface CompareMatrixRow {
  id: string;
  feature: string;
  cells: Record<CompareMatrixColumnId, CompareMatrixCell>;
}

export const compareMatrixColumns: {
  id: CompareMatrixColumnId;
  name: string;
  href?: string;
}[] = [
  { id: "bklit", name: "Bklit UI" },
  ...compareIndex.map((library) => ({
    id: library.slug,
    name: library.name,
    href: `/compare/${library.slug}`,
  })),
];

const notes = {
  echartsWrapper:
    "ECharts and Chart.js are framework-agnostic; their React wrappers (echarts-for-react, react-chartjs-2) are community projects.",
  tremorInstall:
    "Tremor's current components are copied from its docs; the older @tremor/react npm package last shipped in January 2025.",
  apexCanvas:
    "ApexCharts can paint dense series to canvas (opt-in), keeping axes and tooltips in SVG.",
  tanstackMotion:
    "TanStack Charts animates when you opt in with svgAnimation or the motion() renderer; the default renderer doesn't animate.",
  visxMotion: "visx animates through its Animated* components (react-spring).",
  plotlyMotion:
    "Plotly animates with Plotly.animate; only scatter traces transition smoothly.",
  tremorMotion: "Tremor's chart animation is off by default.",
  echartsNative:
    "React Native: a third-party port, @wuba/react-native-echarts, exists; it isn't part of Apache ECharts.",
  tanstackNative:
    "TanStack Charts' React Native adapter is marked experimental and renders through react-native-svg.",
  highchartsNative:
    "Highsoft stopped maintaining highcharts-react-native on 1 January 2021.",
  bklitNative:
    "Bklit's React Native charts are in beta: 12 chart types, tested on iOS, expected to work on Android.",
  recharts:
    "Recharts takes colours as props; CSS variables work as values (shadcn/ui charts do this).",
  highchartsCss:
    "Highcharts' styled mode uses CSS and --highcharts-color-* variables; the default mode uses JavaScript options.",
  mui: "MUI X Charts follows the Material UI theme rather than Tailwind or plain CSS variables.",
  manualDark:
    "No built-in dark theme found in the library's docs; set dark colours yourself.",
  apexLicense:
    "ApexCharts: free Community licence for organisations under $2M annual revenue or funding; paid licence above that.",
  muiLicense:
    "MUI X Charts: the @mui/x-charts package is MIT; Pro and Premium are paid plans with a licence key.",
  highchartsLicense:
    "Highcharts: commercial licence for business use; the free EULA covers personal and educational use.",
  bklitFrameworks:
    "Bklit UI runs on React (web) and React Native, not on Vue, Svelte or Angular.",
  highchartsEditor:
    "Highcharts offers a WYSIWYG Highcharts Editor that produces Highcharts configurations, not React components.",
  noEditor: "No first-party visual chart editor found in the library's docs.",
  llmsPartial:
    "llms.txt only: MUI X publishes one for its docs; Plotly publishes a company-wide one.",
  noAgent:
    "No llms.txt at the docs site root and no published agent skills found when checked.",
  benchmark: `Median of ${REFERENCE_RUN.config.iterations} runs in Bklit's reference run (${formatReferenceDate()}, headless Chromium); lower is faster. Mount, update, hover, DOM and bundle size for every library are at /benchmarks.`,
} as const;

/** Headline mount time from the dated reference run. */
function mountCell(id: BenchLibraryId): CompareMatrixCell {
  const ms = getReferenceResult(id, "line", REFERENCE_MAIN_SIZE.line)?.mountMs;
  return text(
    ms == null ? "Not measured" : formatReferenceValue(ms, "ms"),
    notes.benchmark
  );
}

const yes = (text?: string, note?: string): CompareMatrixCell => ({
  support: "yes",
  text,
  note,
});
const partial = (text?: string, note?: string): CompareMatrixCell => ({
  support: "partial",
  text,
  note,
});
const no = (text?: string, note?: string): CompareMatrixCell => ({
  support: "no",
  text,
  note,
});
const text = (value: string, note?: string): CompareMatrixCell => ({
  text: value,
  note,
});

export const compareMatrix: CompareMatrixRow[] = [
  {
    id: "install",
    feature: "Install model",
    cells: {
      bklit: text("Source copied in by the shadcn CLI"),
      recharts: text("npm"),
      chartjs: text("npm + React wrapper", notes.echartsWrapper),
      echarts: text("npm + React wrapper", notes.echartsWrapper),
      "tanstack-charts": text("npm, one package with framework subpaths"),
      nivo: text("npm, a package per chart"),
      visx: text("npm, modular packages"),
      apexcharts: text("npm + official React wrapper"),
      "mui-x-charts": text("npm (needs Material UI)"),
      highcharts: text("npm + official React wrapper"),
      plotly: text("npm + official React wrapper"),
      tremor: text("Copy and paste, or npm", notes.tremorInstall),
    },
  },
  {
    id: "renderer",
    feature: "Renderer",
    cells: {
      bklit: text("SVG"),
      recharts: text("SVG"),
      chartjs: text("Canvas"),
      echarts: text("Canvas or SVG; WebGL via echarts-gl"),
      "tanstack-charts": text("SVG; opt-in Canvas"),
      nivo: text("SVG, Canvas or HTML"),
      visx: text("SVG"),
      apexcharts: text("SVG; opt-in canvas series", notes.apexCanvas),
      "mui-x-charts": text("SVG; WebGL in Premium"),
      highcharts: text("SVG; WebGL Boost module"),
      plotly: text("SVG; WebGL for gl traces"),
      tremor: text("SVG (Recharts)"),
    },
  },
  {
    id: "motion",
    feature: "Animation on by default",
    cells: {
      bklit: yes("Draw-in, morphs, springy tooltips (Motion)"),
      recharts: yes(),
      chartjs: yes(),
      echarts: yes(),
      "tanstack-charts": partial("Opt-in", notes.tanstackMotion),
      nivo: yes("react-spring"),
      visx: partial("Opt-in", notes.visxMotion),
      apexcharts: yes(),
      "mui-x-charts": yes(),
      highcharts: yes(),
      plotly: partial("Opt-in", notes.plotlyMotion),
      tremor: partial("Opt-in", notes.tremorMotion),
    },
  },
  {
    id: "react-native",
    feature: "React Native",
    cells: {
      bklit: yes("Expo, iOS and Android (beta)", notes.bklitNative),
      recharts: no(),
      chartjs: no(),
      echarts: partial("Third-party port", notes.echartsNative),
      "tanstack-charts": partial("Experimental", notes.tanstackNative),
      nivo: no(),
      visx: no(),
      apexcharts: no(),
      "mui-x-charts": no(),
      highcharts: no("Wrapper unmaintained", notes.highchartsNative),
      plotly: no(),
      tremor: no(),
    },
  },
  {
    id: "typescript",
    feature: "TypeScript types",
    cells: {
      bklit: yes(),
      recharts: yes(),
      chartjs: yes(),
      echarts: yes(),
      "tanstack-charts": yes(),
      nivo: yes(),
      visx: yes(),
      apexcharts: yes(),
      "mui-x-charts": yes(),
      highcharts: yes(),
      plotly: yes(),
      tremor: yes(),
    },
  },
  {
    id: "css-theming",
    feature: "Tailwind / CSS-variable theming",
    cells: {
      bklit: yes("Tailwind + CSS variables"),
      recharts: partial("Colour props", notes.recharts),
      chartjs: no("JS options"),
      echarts: no("JS theme objects"),
      "tanstack-charts": yes("CSS variable palette"),
      nivo: no("JS theme object"),
      visx: no("JS themes"),
      apexcharts: yes("--apx-* variables"),
      "mui-x-charts": partial("MUI theme", notes.mui),
      highcharts: partial("Styled mode", notes.highchartsCss),
      plotly: no("JS layout and templates"),
      tremor: yes("Tailwind"),
    },
  },
  {
    id: "dark-mode",
    feature: "Dark mode",
    cells: {
      bklit: yes("Follows your theme"),
      recharts: partial("Manual", notes.manualDark),
      chartjs: partial("Manual", notes.manualDark),
      echarts: yes("Built-in dark theme"),
      "tanstack-charts": yes("Inherits page colours"),
      nivo: partial("Manual", notes.manualDark),
      visx: yes("darkTheme preset"),
      apexcharts: yes("Can follow the OS"),
      "mui-x-charts": yes("Follows MUI theme"),
      highcharts: yes("prefers-color-scheme"),
      plotly: partial("Manual", notes.manualDark),
      tremor: yes("dark: variants"),
    },
  },
  {
    id: "license",
    feature: "Free for commercial use",
    cells: {
      bklit: yes("MIT"),
      recharts: yes("MIT"),
      chartjs: yes("MIT"),
      echarts: yes("Apache-2.0"),
      "tanstack-charts": yes("MIT"),
      nivo: yes("MIT"),
      visx: yes("MIT"),
      apexcharts: partial("Under $2M revenue", notes.apexLicense),
      "mui-x-charts": partial("MIT core; paid Pro/Premium", notes.muiLicense),
      highcharts: no("Commercial", notes.highchartsLicense),
      plotly: yes("MIT"),
      tremor: yes("Apache-2.0"),
    },
  },
  {
    id: "framework-agnostic",
    feature: "Framework-agnostic",
    cells: {
      bklit: partial("React + React Native", notes.bklitFrameworks),
      recharts: no("React"),
      chartjs: yes(),
      echarts: yes(),
      "tanstack-charts": yes("9 framework adapters"),
      nivo: no("React"),
      visx: no("React"),
      apexcharts: yes(),
      "mui-x-charts": no("React"),
      highcharts: yes(),
      plotly: yes(),
      tremor: no("React"),
    },
  },
  {
    id: "visual-editor",
    feature: "Visual editor",
    cells: {
      bklit: yes("Studio: design, copy the code"),
      recharts: no(undefined, notes.noEditor),
      chartjs: no(undefined, notes.noEditor),
      echarts: no(undefined, notes.noEditor),
      "tanstack-charts": no(undefined, notes.noEditor),
      nivo: no(undefined, notes.noEditor),
      visx: no(undefined, notes.noEditor),
      apexcharts: no(undefined, notes.noEditor),
      "mui-x-charts": no(undefined, notes.noEditor),
      highcharts: partial("Highcharts Editor", notes.highchartsEditor),
      plotly: no(undefined, notes.noEditor),
      tremor: no(undefined, notes.noEditor),
    },
  },
  {
    id: "agents",
    feature: "Agent skills / llms.txt",
    cells: {
      bklit: yes("Skills, llms.txt, Markdown pages"),
      recharts: no(undefined, notes.noAgent),
      chartjs: no(undefined, notes.noAgent),
      echarts: no(undefined, notes.noAgent),
      "tanstack-charts": yes("Skills + llms.txt"),
      nivo: no(undefined, notes.noAgent),
      visx: no(undefined, notes.noAgent),
      apexcharts: yes("Skill, MCP, llms.txt"),
      "mui-x-charts": partial("llms.txt", notes.llmsPartial),
      highcharts: no(undefined, notes.noAgent),
      plotly: partial("llms.txt", notes.llmsPartial),
      tremor: no(undefined, notes.noAgent),
    },
  },
  {
    id: "benchmark",
    feature: "Mount, 1,000-point line chart (reference run)",
    cells: {
      bklit: mountCell("bklit"),
      ...Object.fromEntries(
        compareIndex.map((library) => {
          const id = compareBenchmarkId(library.slug);
          return [
            library.slug,
            id ? mountCell(id) : text("Not benchmarked (built on Recharts)"),
          ];
        })
      ),
    } as Record<CompareMatrixColumnId, CompareMatrixCell>,
  },
];

/** Unique footnotes in order of first appearance (row by row). */
export function compareMatrixFootnotes(): string[] {
  const seen: string[] = [];
  for (const row of compareMatrix) {
    for (const column of compareMatrixColumns) {
      const note = row.cells[column.id].note;
      if (note && !seen.includes(note)) {
        seen.push(note);
      }
    }
  }
  return seen;
}

const SUPPORT_WORD: Record<CompareSupport, string> = {
  yes: "Yes",
  partial: "Partly",
  no: "No",
};

/** Plain-text cell, for Markdown and structured data. */
export function compareMatrixCellText(cell: CompareMatrixCell): string {
  const parts = [
    cell.support ? SUPPORT_WORD[cell.support] : undefined,
    cell.text,
  ].filter(Boolean);
  return parts.join(": ");
}
