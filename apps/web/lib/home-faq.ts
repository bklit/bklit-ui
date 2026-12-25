import { inlineMarkdownText } from "@/lib/inline-markdown";

/**
 * Homepage FAQ — rendered by `HomeFaqSection` and emitted as `FAQPage`
 * JSON-LD from the same strings, so the visible answers and the structured
 * data never drift.
 *
 * Answers use inline markdown (`lib/inline-markdown.ts`): `[text](/href)`
 * links and `` `code` ``.
 */
export interface HomeFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const homeFaq: HomeFaqItem[] = [
  {
    id: "what-is-bklit-ui",
    question: "What is Bklit UI?",
    answer:
      "Bklit UI is an open-source library of animated chart components for React and React Native. It gives you 25 chart types, from area, bar, line and pie to sankey, candlestick and globe, that install straight into your codebase with the shadcn/ui CLI, so you own the code and can change anything. The same chart API also runs in Expo apps on iOS and Android (beta).",
  },
  {
    id: "is-it-free",
    question: "Are the React charts free to use?",
    answer:
      "Yes. Every chart component is MIT licensed, free for personal and commercial projects, with no paid tier or watermark. The source is on [GitHub](https://github.com/bklit/bklit-ui).",
  },
  {
    id: "how-to-install",
    question: "How do I add charts to my React app?",
    answer:
      "Run one command, for example `npx shadcn@latest add @bklit/area-chart`, or `npx @bklit/add area-chart` if your project doesn't use shadcn/ui. It copies the chart source into your project and installs its dependencies. Without Tailwind CSS, install the [npm package](/docs/npm-package) with `npm install @bklit/ui@beta`. The [installation guide](/docs/installation) walks through it step by step.",
  },
  {
    id: "chart-types",
    question: "Which chart types are included?",
    answer:
      "[Area](/docs/components/area-chart), [bar](/docs/components/bar-chart), [line](/docs/components/line-chart), [pie and donut](/docs/components/pie-chart), [candlestick](/docs/components/candlestick-chart), [composed](/docs/components/composed-chart), [radar](/docs/components/radar-chart), [ring](/docs/components/ring-chart) and [scatter](/docs/components/scatter-chart) charts, plus funnel, Gantt, gauge, heatmap, live line, radial, sankey, sparkline, sunburst, treemap, violin, waterfall, box plot, profit/loss, choropleth map and globe charts. There are also building blocks such as tooltips, legends, brushes, markers and trend lines. See examples of every type in the [charts gallery](/charts).",
  },
  {
    id: "vs-shadcn-charts",
    question: "How is Bklit UI different from the charts in shadcn/ui?",
    answer:
      "The charts in shadcn/ui are built on Recharts and cover six chart types. Bklit UI draws its own SVG charts with d3 and Motion, covers 25 types and installs with the same shadcn CLI, so you can use both in one project. [Compare shadcn chart sources](/compare/shadcn-charts) to see where each one fits.",
  },
  {
    id: "dashboards",
    question: "Can I build a dashboard with Bklit UI?",
    answer:
      "Yes. [Blocks](/blocks) has installable dashboard sections, including SaaS analytics and finance dashboards with sample data, and every chart can be added on its own.",
  },
  {
    id: "accessibility",
    question: "Are the charts accessible to screen readers and AI agents?",
    answer:
      "Yes, by default. Every React chart comes with a name, a summary, keyboard steps and its data as a real HTML table, so screen readers can read it aloud and AI agents can use the numbers without looking at a picture. The [accessible charts guide](/docs/accessibility) explains what is included and how to change it.",
  },
  {
    id: "react-native",
    question: "Does Bklit UI support React Native and Expo?",
    answer:
      "Yes. [React Native charts](/docs/react-native) use the same composable API as the web charts, drawn with React Native Skia and animated on the UI thread with Reanimated. Line, area, bar, candlestick, composed, scatter, live line, gauge, heatmap, radar, radial and ring charts are available today, and they work in Expo Go.",
  },
  {
    id: "react-only",
    question: "Is Bklit UI only for React on the web?",
    answer:
      "No. The web charts are React components for shadcn/ui, and the [React Native charts](/docs/react-native) (beta) bring 12 of the chart types to Expo and React Native on iOS and Android with the same components and props. Both install with the shadcn CLI.",
  },
  {
    id: "vs-other-libraries",
    question: "How is Bklit UI different from Recharts or Chart.js?",
    answer:
      "Instead of a package you configure through props, you get composable React components whose source lives in your project. Charts are built on d3 scales and SVG, themed with CSS variables, animated with Motion, and designed to match shadcn/ui out of the box. See how it [compares with Recharts, Chart.js, ECharts, Nivo, TanStack Charts and more](/compare), or run the [live benchmark](/benchmarks).",
  },
  {
    id: "frameworks",
    question: "Does it work with Next.js, Vite and Tailwind CSS?",
    answer:
      "Yes. The charts work in any React project, including Next.js, Vite, React Router and TanStack Start. With Tailwind CSS you can copy in the source, with or without shadcn/ui. Without it, the [`@bklit/ui` package](/docs/npm-package) (beta) brings its own CSS. They are client components, so in the Next.js App Router you can render them from any page.",
  },
  {
    id: "customise",
    question: "Can I customise the colours and styles?",
    answer:
      "Every chart reads its colours from CSS custom properties, so it follows your light and dark theme. [Theming](/docs/theming) covers palettes and trend colours, [Recipes](/recipes) has ready-made styles, and [Studio](/studio) lets you design a chart visually and copy the code.",
  },
  {
    id: "ai-agents",
    question: "Can AI coding agents build charts with Bklit UI?",
    answer:
      "Yes. Install the [Bklit UI agent skills](/docs/skills) to give Claude Code, Cursor and other agents the component APIs and design rules, or point them at [llms.txt](/llms.txt).",
  },
];

export function homeFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homeFaq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: inlineMarkdownText(item.answer),
      },
    })),
  };
}
