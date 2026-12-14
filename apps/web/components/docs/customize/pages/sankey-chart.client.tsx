"use client";

import {
  SankeyChart,
  type SankeyData,
  SankeyLink,
  SankeyNode,
  SankeyTooltip,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const analyticsData: SankeyData = {
  nodes: [
    { name: "Organic Search", category: "source" },
    { name: "Paid Search", category: "source" },
    { name: "Paid Social", category: "source" },
    { name: "Email", category: "source" },
    { name: "Referral", category: "source" },
    { name: "Direct", category: "source" },
    { name: "Blog", category: "landing" },
    { name: "Pricing", category: "landing" },
    { name: "Product", category: "landing" },
    { name: "Docs", category: "landing" },
    { name: "Homepage", category: "landing" },
    { name: "Converted", category: "outcome" },
    { name: "Engaged", category: "outcome" },
    { name: "Bounced", category: "outcome" },
  ],
  links: [
    { source: 0, target: 6, value: 4200 },
    { source: 0, target: 9, value: 2800 },
    { source: 0, target: 7, value: 1500 },
    { source: 1, target: 7, value: 3100 },
    { source: 1, target: 8, value: 2200 },
    { source: 1, target: 6, value: 800 },
    { source: 2, target: 6, value: 2800 },
    { source: 2, target: 10, value: 1900 },
    { source: 2, target: 8, value: 600 },
    { source: 3, target: 7, value: 2100 },
    { source: 3, target: 8, value: 1400 },
    { source: 3, target: 6, value: 900 },
    { source: 4, target: 6, value: 1800 },
    { source: 4, target: 9, value: 1200 },
    { source: 4, target: 7, value: 700 },
    { source: 5, target: 10, value: 3500 },
    { source: 5, target: 7, value: 1800 },
    { source: 5, target: 8, value: 1100 },
    { source: 6, target: 11, value: 2100 },
    { source: 6, target: 12, value: 4800 },
    { source: 6, target: 13, value: 3600 },
    { source: 7, target: 11, value: 4500 },
    { source: 7, target: 12, value: 3200 },
    { source: 7, target: 13, value: 1500 },
    { source: 8, target: 11, value: 2800 },
    { source: 8, target: 12, value: 1900 },
    { source: 8, target: 13, value: 600 },
    { source: 9, target: 11, value: 800 },
    { source: 9, target: 12, value: 2400 },
    { source: 9, target: 13, value: 800 },
    { source: 10, target: 11, value: 1200 },
    { source: 10, target: 12, value: 1800 },
    { source: 10, target: 13, value: 2400 },
  ],
};

const DEFAULTS = {
  sankeyNodeWidth: 16,
  sankeyNodePadding: 24,
  sankeyNodeCornerRadius: 4,
  sankeyNodeShowLabels: true,
  sankeyNodeShowValueLabels: true,
  sankeyNodeLabelOrientation: "vertical",
  linkOpacity: 0.5,
  sankeyLinkUseGradient: true,
  sankeyNodeFadedOpacity: 0.4,
  sankeyLinkFadedOpacity: 0.1,
  showTooltip: true,
  aspectRatio: "16 / 9",
  animationDuration: 1100,
};

type Values = typeof DEFAULTS;

export function SankeyChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <SankeyChart
        animationDuration={values.animationDuration}
        aspectRatio={values.aspectRatio}
        data={analyticsData}
        key={replay}
        nodePadding={values.sankeyNodePadding}
        nodeWidth={values.sankeyNodeWidth}
      >
        <SankeyLink
          fadedOpacity={values.sankeyLinkFadedOpacity}
          strokeOpacity={values.linkOpacity}
          useGradient={values.sankeyLinkUseGradient}
        />
        <SankeyNode
          fadedOpacity={values.sankeyNodeFadedOpacity}
          labelOrientation={
            values.sankeyNodeLabelOrientation as "horizontal" | "vertical"
          }
          lineCap={values.sankeyNodeCornerRadius}
          showLabels={values.sankeyNodeShowLabels}
          showValueLabels={values.sankeyNodeShowValueLabels}
        />
        {values.showTooltip ? <SankeyTooltip /> : null}
      </SankeyChart>
    </div>
  );
}

function sankeySnippet(values: Values) {
  return snippet(
    [
      "SankeyChart",
      "SankeyLink",
      "SankeyNode",
      values.showTooltip && "SankeyTooltip",
    ],
    jsx(
      "SankeyChart",
      [
        "data={data}",
        prop("aspectRatio", values.aspectRatio, "2 / 1"),
        prop("nodeWidth", values.sankeyNodeWidth, 16),
        prop("nodePadding", values.sankeyNodePadding, 24),
        prop("animationDuration", values.animationDuration, 1100),
      ],
      [
        jsx("SankeyLink", [
          prop("strokeOpacity", values.linkOpacity, 0.5),
          prop("fadedOpacity", values.sankeyLinkFadedOpacity, 0.1),
          prop("useGradient", values.sankeyLinkUseGradient, true),
        ]),
        jsx("SankeyNode", [
          prop("lineCap", values.sankeyNodeCornerRadius, 4),
          prop("fadedOpacity", values.sankeyNodeFadedOpacity, 0.4),
          prop("showLabels", values.sankeyNodeShowLabels, true),
          prop("showValueLabels", values.sankeyNodeShowValueLabels, true),
          prop(
            "labelOrientation",
            values.sankeyNodeLabelOrientation,
            "horizontal"
          ),
        ]),
        values.showTooltip && "<SankeyTooltip />",
      ]
    )
  );
}

export function SankeyChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={sankeySnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}
