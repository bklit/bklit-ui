/**
 * Homepage FAQ — rendered by `HomeFaqSection` and emitted as `FAQPage`
 * JSON-LD from the same strings, so the visible answers and the structured
 * data never drift.
 *
 * Answers support two inline forms: `[text](/href)` links and `` `code` ``.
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
      "Bklit UI is an open-source library of React chart components for data visualization. It gives you area, bar, line, pie and 20+ other charts that install straight into your codebase with the shadcn/ui CLI, so you own the code and can change anything.",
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
      "Set up shadcn/ui, then add any chart with one command, for example `npx shadcn@latest add @bklit/area-chart`. The CLI copies the chart source into your project and installs its dependencies. The [installation guide](/docs/installation) walks through it step by step.",
  },
  {
    id: "chart-types",
    question: "Which chart types are included?",
    answer:
      "[Area](/docs/components/area-chart), [bar](/docs/components/bar-chart), [line](/docs/components/line-chart), [pie and donut](/docs/components/pie-chart), [candlestick](/docs/components/candlestick-chart), [composed](/docs/components/composed-chart), [radar](/docs/components/radar-chart), [ring](/docs/components/ring-chart) and [scatter](/docs/components/scatter-chart) charts, plus funnel, Gantt, gauge, heatmap, live line, radial, sankey, sparkline, sunburst and choropleth map charts, plus building blocks such as tooltips, legends, brushes, markers and trend lines. Browse them all in [Components](/docs/components).",
  },
  {
    id: "react-native",
    question: "Does Bklit UI support React Native and Expo?",
    answer:
      "Yes. [React Native charts](/docs/react-native) use the same composable API as the web charts, drawn with React Native Skia and animated on the UI thread with Reanimated. Line and area charts are ready today, work in Expo Go, and more chart types are on the way.",
  },
  {
    id: "vs-other-libraries",
    question: "How is Bklit UI different from Recharts or Chart.js?",
    answer:
      "Instead of a package you configure through props, you get composable React components whose source lives in your project. Charts are built on d3 scales and SVG, themed with CSS variables, animated with Motion, and designed to match shadcn/ui out of the box. Already on visx? Follow the [visx migration guide](/docs/upgrading-from-visx).",
  },
  {
    id: "frameworks",
    question: "Does it work with Next.js, Vite and Tailwind CSS?",
    answer:
      "Yes. The charts work in any React project set up for shadcn/ui and Tailwind CSS, including Next.js, Vite, React Router and TanStack Start. They are client components, so in the Next.js App Router you can render them from any page.",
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

const inlinePattern = /\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`/g;

export type FaqSegment =
  | { type: "text"; value: string }
  | { type: "link"; value: string; href: string }
  | { type: "code"; value: string };

/** Split an answer into text, link and code segments. */
export function parseFaqAnswer(answer: string): FaqSegment[] {
  const segments: FaqSegment[] = [];
  let last = 0;
  for (const match of answer.matchAll(inlinePattern)) {
    const index = match.index ?? 0;
    if (index > last) {
      segments.push({ type: "text", value: answer.slice(last, index) });
    }
    if (match[3] === undefined) {
      segments.push({
        type: "link",
        value: match[1] ?? "",
        href: match[2] ?? "",
      });
    } else {
      segments.push({ type: "code", value: match[3] });
    }
    last = index + match[0].length;
  }
  if (last < answer.length) {
    segments.push({ type: "text", value: answer.slice(last) });
  }
  return segments;
}

/** Plain-text answer for structured data. */
export function faqAnswerText(answer: string): string {
  return parseFaqAnswer(answer)
    .map((segment) => segment.value)
    .join("");
}

export function homeFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homeFaq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faqAnswerText(item.answer),
      },
    })),
  };
}
