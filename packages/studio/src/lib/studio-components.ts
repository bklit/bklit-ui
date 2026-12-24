import { buildArcs } from "@bklitui/ui/charts";
import {
  isBarLollipopVariant,
  isBarShapeVariant,
} from "@/lib/bar-shape-variant";
import {
  clampStudioSeriesCount,
  funnelData,
  getRadarData,
  pieData,
  ringData,
  STUDIO_SERIES_KEYS,
  sunburstData,
} from "@/lib/demo-data";
import {
  isAreaChartLoadingMode,
  isBarChartLoadingMode,
  isProfitLossLineMode,
} from "@/lib/line-chart-mode";
import type { LineYAxisId } from "@/lib/line-series-y-axis";
import { pullRequestSeries } from "@/lib/radial-demo-data";
import {
  COMPOSED_SERIES_TYPES,
  type ComposedSeriesType,
  type StudioUrlState,
} from "@/lib/studio-parsers";
import {
  chartCssVarForSeriesIndex,
  getDesignSeriesLabel,
  getEffectiveSeriesColor,
} from "@/lib/studio-series-design";
import type {
  StudioChartConfig,
  StudioComponentDefinition,
  StudioComponentKind,
  StudioComponentTreeIcon,
  StudioControlGroup,
} from "@/lib/types";
import {
  boxPlotBoxControlGroups,
  boxPlotChartControlGroups,
  boxPlotMedianControlGroups,
  boxPlotWhiskerControlGroups,
} from "./box-plot-studio";
import { getStudioControlGroups } from "./control-groups";
import {
  backgroundControlGroups,
  barTrackControlGroups,
} from "./pattern-control-groups";
import {
  areaChartControlGroups,
  areaDitherControlGroup,
  areaSeriesLineControlGroups,
  bandControlGroups,
  barChartControlGroups,
  barChartTooltipControlGroups,
  barDitherControlGroup,
  barXAxisControlGroups,
  barYAxisControlGroups,
  calloutControlGroups,
  candlestickChartControlGroups,
  candlestickChartTooltipControlGroups,
  choroplethChartControlGroups,
  choroplethDotGridControlGroups,
  choroplethFeatureControlGroups,
  choroplethGraticuleControlGroups,
  choroplethMarkerControlGroups,
  composedChartControlGroups,
  composedOverlayLineControlGroups,
  deadlineControlGroups,
  funnelChartControlGroups,
  funnelGridControlGroups,
  gaugeControlGroups,
  getLineChartControlGroups,
  gridControlGroups,
  heatmapCellsControlGroups,
  heatmapChartControlGroups,
  heatmapLegendControlGroups,
  heatmapSeparatorControlGroups,
  heatmapTooltipControlGroups,
  heatmapYAxisControlGroups,
  liveLineChartControlGroups,
  pieCenterControlGroup,
  pieChartControlGroups,
  projectionControlGroup,
  radarAreaControlGroup,
  radarAxisControlGroups,
  radarChartControlGroups,
  radarGridControlGroups,
  radarLabelsControlGroups,
  radialAxisControlGroups,
  radialChartControlGroups,
  radialDotBarControlGroups,
  radialLegendControlGroups,
  radialScrubberControlGroups,
  referenceAreaControlGroups,
  ringCenterControlGroup,
  ringChartControlGroups,
  ringGridControlGroups,
  ringLayerControlGroup,
  sankeyChartControlGroups,
  sankeyLinkControlGroups,
  sankeyNodeControlGroups,
  scatterInteractionControlGroup,
  scatterJitterChartTooltipControlGroups,
  scatterJitterControlGroup,
  scatterPointsControlGroup,
  sparklineControlGroups,
  standardBrushControlGroups,
  standardBrushStripControlGroups,
  standardChartTooltipControlGroups,
  standardLegendControlGroups,
  sunburstChartControlGroups,
  sunburstLabelsControlGroups,
  tooltipAppearanceControlGroup,
  trendLineControlGroups,
  weekendsControlGroups,
  xAxisControlGroups,
} from "./registry-control-groups";
import {
  barCollapsibleGroup,
  controlGroup,
  expandFirstCollapsible,
} from "./sidebar-control-templates";
import { firstConfigurableStudioComponentId } from "./studio-component-visibility";
import {
  getProjectionCount,
  getProjectionSeriesIndex,
  getProjectionStroke,
  PER_PROJECTION_CONTROL_KEYS,
  PROJECTION_PRESET_LABELS,
} from "./studio-projection-props";
import {
  getComposedSeriesType,
  isPerSeriesLineControlKey,
} from "./studio-series-line-props";
import { trendLineSeriesOptions } from "./studio-trend-line-props";
import {
  treemapBreadcrumbControlGroups,
  treemapCellsControlGroups,
  treemapChartControlGroups,
  treemapContoursControlGroups,
  treemapGroupsControlGroups,
  treemapLabelsControlGroups,
  treemapStudioGroups,
  treemapStudioLegendItems,
} from "./treemap-studio";
import {
  violinBoxControlGroups,
  violinChartControlGroups,
  violinPointsControlGroups,
  violinShapeControlGroups,
  violinTooltipControlGroups,
} from "./violin-studio";
import {
  waterfallBarsControlGroups,
  waterfallChartControlGroups,
} from "./waterfall-studio";

const DESIGN_SERIES_LABEL_PREFIX = /^Series \d+ · /;

function seriesScopedControlGroups(
  groups: StudioControlGroup[],
  seriesIndex: number
): StudioControlGroup[] {
  return groups.map((group) => ({
    ...group,
    controls: group.controls.map((control) => {
      if ("key" in control && isPerSeriesLineControlKey(control.key)) {
        // Opacity swatches preview the series' own chart color.
        return control.type === "opacity"
          ? {
              ...control,
              seriesIndex,
              color: `var(${chartCssVarForSeriesIndex(seriesIndex)})`,
            }
          : { ...control, seriesIndex };
      }
      return control;
    }),
  }));
}

function projectionScopedControlGroups(
  groups: StudioControlGroup[],
  projectionIndex: number
): StudioControlGroup[] {
  return groups.map((group) => ({
    ...group,
    controls: group.controls.map((control) => {
      if ("key" in control && PER_PROJECTION_CONTROL_KEYS.has(control.key)) {
        return { ...control, projectionIndex };
      }
      return control;
    }),
  }));
}

/** Pick a chart control group by title — positional destructuring drifts when groups are added. */
function groupByTitle(
  groups: StudioControlGroup[],
  title: string
): StudioControlGroup | undefined {
  return groups.find((group) => group.title === title);
}

function rootPaletteDesign(
  supportsPattern = false
): StudioComponentDefinition["design"] {
  return { seriesIndex: 0, supportsPattern };
}

function legendNode(chartPrefix: string): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.legend`,
    label: "ChartLegend",
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups: standardLegendControlGroups,
  };
}

function brushNode(
  chartPrefix: string,
  controlGroups: StudioControlGroup[] = standardBrushControlGroups
): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.brush`,
    label: "ChartBrush",
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups,
  };
}

function chartTooltipNode(
  chartPrefix: string,
  controlGroups: StudioControlGroup[] = standardChartTooltipControlGroups
): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.tooltip`,
    label: "ChartTooltip",
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups,
  };
}

function passiveNode(
  chartPrefix: string,
  idSuffix: string,
  label: string
): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.${idSuffix}`,
    label,
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups: [],
  };
}

function xAxisNode(
  chartPrefix: string,
  controlGroups: StudioControlGroup[] = xAxisControlGroups,
  label = "XAxis"
): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.xaxis`,
    label,
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups,
  };
}

function gridNode(
  chartPrefix: string,
  extraControlGroups: StudioControlGroup[] = []
): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.grid`,
    label: "Grid",
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups: [...gridControlGroups, ...extraControlGroups],
  };
}

/** Vertical bar charts draw no grid columns (category x scale) — omit column controls. */
const GRID_COLUMN_CONTROL_KEYS = new Set<string>([
  "gridVertical",
  "gridNumTicksColumns",
  "gridFadeVertical",
  "gridHideVerticalEdgeLines",
]);

function verticalBarGridNode(chartPrefix = "bar"): StudioComponentDefinition {
  const node = gridNode(chartPrefix);
  return {
    ...node,
    controlGroups: node.controlGroups.map((group) => ({
      ...group,
      controls: group.controls.filter(
        (control) => !GRID_COLUMN_CONTROL_KEYS.has(String(control.key))
      ),
    })),
  };
}

function backgroundNode(chartPrefix: string): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.background`,
    label: "Background",
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups: backgroundControlGroups,
  };
}

function referenceAreaNode(chartPrefix: string): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.reference-area`,
    label: "Reference area",
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups: referenceAreaControlGroups,
  };
}

function weekendsNode(chartPrefix: string): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.weekends`,
    label: "Weekends",
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups: weekendsControlGroups,
  };
}

function deadlineNode(chartPrefix: string): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.deadline`,
    label: "Deadline",
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups: deadlineControlGroups,
  };
}

function calloutNode(chartPrefix: string): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.callout`,
    label: "Callout",
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups: calloutControlGroups,
  };
}

function bandNode(chartPrefix: string): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.band`,
    label: "Band",
    parentId: `${chartPrefix}.chart`,
    kind: "geometry",
    controlGroups: bandControlGroups,
  };
}

function trendLineNode(
  chartPrefix: string,
  state: StudioUrlState
): StudioComponentDefinition {
  return {
    id: `${chartPrefix}.trend-line`,
    label: "Trend line",
    parentId: `${chartPrefix}.chart`,
    kind: "line",
    controlGroups: trendLineControlGroups(
      trendLineSeriesOptions(state, chartPrefix)
    ),
  };
}

function chartYAxisNode(
  chartPrefix: string,
  axis: LineYAxisId,
  label: string,
  collapsible = false
): StudioComponentDefinition {
  const tickControls = [
    {
      type: "lineYAxisNumTicks" as const,
      key: "lineYAxisNumTicks" as const,
      label: "Approx. tick count",
      axis,
    },
    {
      type: "lineYAxisFormatLarge" as const,
      key: "lineYAxisFormatLarge" as const,
      label: "Format large numbers (1k)",
      axis,
    },
  ];
  return {
    id: `${chartPrefix}.yaxis.${axis}`,
    label,
    parentId: `${chartPrefix}.chart`,
    kind: "chart",
    controlGroups: [
      collapsible
        ? barCollapsibleGroup("Ticks", tickControls)
        : controlGroup("Ticks", tickControls),
    ],
  };
}

function seriesYAxisControlGroup(
  seriesIndex: number,
  collapsible = false
): StudioControlGroup {
  const controls = [
    {
      type: "lineSeriesYAxis" as const,
      key: "lineSeriesYAxes" as const,
      label: "Y axis",
      seriesIndex,
    },
  ];
  return collapsible
    ? barCollapsibleGroup("Axis", controls)
    : controlGroup("Axis", controls);
}

function slugifyComponentId(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function groupsToComponents(
  groups: StudioControlGroup[],
  options?: { supportsPatterns?: boolean }
): StudioComponentDefinition[] {
  return groups
    .filter((group) => group.title !== "Data")
    .map((group) => {
      const id = slugifyComponentId(group.title);
      const isDesign = group.title.toLowerCase() === "design";
      let kind: StudioComponentKind = "chart";
      if (isDesign) {
        kind = "series";
      } else if (group.title === "Data") {
        kind = "data";
      }
      return {
        id,
        label: group.title,
        kind,
        controlGroups: [group],
        design: isDesign
          ? {
              seriesIndex: 0,
              supportsPattern: options?.supportsPatterns,
            }
          : undefined,
      };
    });
}

export function resolveGaugeComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const [settings, fillDesign, trackControls, center, notches, arc] =
    gaugeControlGroups;
  const isLinear = state.gaugeLinear;

  const components: StudioComponentDefinition[] = [
    {
      id: "gauge.chart",
      label: "Gauge",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: settings ? [settings] : [],
      design: rootPaletteDesign(true),
    },
    {
      id: "gauge.track",
      label: "Track",
      parentId: "gauge.chart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: trackControls ? [trackControls] : [],
      design: {
        accentKey: "progressBarTrackFill",
        colorLabel: "Track",
        supportsPattern: false,
      },
    },
    {
      id: "gauge.arc-fill",
      label: isLinear ? "Bar fill" : "Arc fill",
      parentId: "gauge.chart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: fillDesign ? [fillDesign] : [],
      design: { seriesIndex: 0, supportsPattern: true },
    },
    {
      id: "gauge.notches",
      label: "Notches",
      parentId: "gauge.chart",
      kind: "geometry",
      controlGroups: notches ? [notches] : [],
    },
  ];

  if (!isLinear) {
    components.push({
      id: "gauge.arc",
      label: "Arc",
      parentId: "gauge.chart",
      kind: "geometry",
      controlGroups: arc ? [arc] : [],
    });
  }

  components.push({
    id: "gauge.center",
    label: isLinear ? "Label" : "PieCenterShell",
    parentId: "gauge.chart",
    kind: "text",
    controlGroups: center ? [center] : [],
  });

  return components;
}

const SPARKLINE_SERIES_LABELS = {
  line: "LineSparkline",
  area: "AreaSparkline",
  bar: "BarSparkline",
} as const;

export function resolveSparklineComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const [, settings, series, crosshair, dot] = sparklineControlGroups;
  const chartId = "sparkline.chart";
  return [
    {
      id: chartId,
      label: "Sparkline",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: settings ? [settings] : [],
    },
    {
      id: "sparkline.series",
      label: SPARKLINE_SERIES_LABELS[state.sparklineVariant],
      parentId: chartId,
      kind: "series",
      treeIcon: state.sparklineVariant === "bar" ? undefined : "line-chart",
      controlGroups: series ? [series] : [],
      design: { seriesIndex: 0, supportsPattern: false },
    },
    {
      id: "sparkline.crosshair",
      label: "Crosshair",
      parentId: chartId,
      kind: "line",
      controlGroups: crosshair ? [crosshair] : [],
    },
    {
      id: "sparkline.dot",
      label: "Dot",
      parentId: chartId,
      kind: "geometry",
      controlGroups: dot ? [dot] : [],
    },
  ];
}

export function isStudioDataComponent(
  component: StudioComponentDefinition
): boolean {
  return (
    component.kind === "data" ||
    component.id === "chart.data" ||
    component.id === "data"
  );
}

export function getStudioDataControlGroups(
  config: StudioChartConfig,
  state: StudioUrlState
): StudioControlGroup[] {
  const groups = getStudioControlGroups(config, state);
  const result: StudioControlGroup[] = [];
  const dataGroupConfig = groups.find((group) => group.title === "Data");
  if (dataGroupConfig) {
    result.push(dataGroupConfig);
  }
  return result;
}

function loadingGridControlGroups(state: StudioUrlState): StudioControlGroup[] {
  const showGridShimmer =
    state.loadingStyle !== "sweep" && state.lineLoadingGridShimmer;

  return [
    ...gridControlGroups,
    controlGroup("Loading", [
      {
        type: "color",
        key: "lineLoadingGridStroke",
        label: "Grid",
      },
      {
        type: "boolean",
        key: "lineLoadingGridShimmer",
        label: "Shimmer",
        visibleWhen: { key: "loadingStyle", not: "sweep" },
      },
      ...(showGridShimmer
        ? [
            {
              type: "color" as const,
              key: "lineLoadingGridShimmerStroke" as const,
              label: "Shimmer",
            },
            {
              type: "number" as const,
              key: "lineLoadingGridShimmerLength" as const,
              label: "Length",
              min: 40,
              max: 280,
              step: 10,
              unit: "px",
            },
          ]
        : []),
    ]),
    ...(showGridShimmer
      ? [
          controlGroup("Animation", [
            {
              type: "boolean" as const,
              key: "lineLoadingGridShimmerSync" as const,
              label: "Sync with line",
            },
            {
              type: "number" as const,
              key: "lineLoadingGridShimmerSpeed" as const,
              label: "Speed",
              min: 0.5,
              max: 3,
              step: 0.1,
              unit: "×",
              disabledWhen: "lineLoadingGridShimmerSync" as const,
            },
          ]),
        ]
      : []),
  ];
}

function resolveCartesianLoadingStudioComponents(options: {
  chartId: string;
  chartLabel: string;
  treeIcon: StudioComponentTreeIcon;
  gridId: string;
  labelId: string;
  lineId: string;
  lineKind: StudioComponentKind;
  lineLabel: string;
  state: StudioUrlState;
  settingsControlGroups: StudioControlGroup[];
}): StudioComponentDefinition[] {
  const {
    chartId,
    chartLabel,
    gridId,
    labelId,
    lineId,
    lineKind,
    lineLabel,
    settingsControlGroups,
    state,
    treeIcon,
  } = options;

  return [
    {
      id: chartId,
      label: chartLabel,
      kind: "chart",
      treeIcon,
      controlGroups: settingsControlGroups,
    },
    {
      id: gridId,
      label: "Grid",
      parentId: chartId,
      kind: "chart",
      controlGroups: loadingGridControlGroups(state),
    },
    {
      id: labelId,
      label: "Label",
      parentId: chartId,
      kind: "chart",
      controlGroups: [
        controlGroup("Label", [
          {
            type: "text",
            key: "lineLoadingLabel",
            label: "Text",
          },
        ]),
      ],
    },
    {
      id: lineId,
      label: lineLabel,
      parentId: chartId,
      kind: lineKind,
      controlGroups: [
        controlGroup("Line", [
          {
            type: "opacity",
            key: "lineLoadingStrokeOpacity",
            label: "Opacity",
            min: 0.1,
            max: 1,
            step: 0.05,
            color: "var(--foreground)",
          },
        ]),
      ],
      design: {
        accentKey: "lineLoadingStroke",
        colorLabel: "Line",

        supportsPattern: false,
      },
    },
  ];
}

export function resolveAreaComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const chartId = "area.chart";

  if (isAreaChartLoadingMode(state)) {
    const settings = areaChartControlGroups.find(
      (group) => group.title === "Settings"
    );
    return resolveCartesianLoadingStudioComponents({
      chartId,
      chartLabel: "AreaChart",
      gridId: "area.grid",
      labelId: "area.loading-label",
      lineId: "area.loading-line",
      lineKind: "series",
      lineLabel: "Area",
      settingsControlGroups: settings ? [settings] : [],
      state,
      treeIcon: "area-chart",
    });
  }

  const seriesCount = clampStudioSeriesCount(state.dataSeries);
  const settings = areaChartControlGroups.find(
    (group) => group.title === "Settings"
  );
  const design = areaChartControlGroups.find(
    (group) => group.title === "Design"
  );

  const components: StudioComponentDefinition[] = [
    {
      id: chartId,
      label: "AreaChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: settings ? [settings] : [],
      design: rootPaletteDesign(true),
    },
    gridNode("area"),
    backgroundNode("area"),
    referenceAreaNode("area"),
    weekendsNode("area"),
    deadlineNode("area"),
    calloutNode("area"),
    trendLineNode("area", state),
  ];

  for (let index = 0; index < seriesCount; index += 1) {
    const controlGroups: StudioControlGroup[] = [];
    if (design) {
      controlGroups.push(...seriesScopedControlGroups([design], index));
    }
    controlGroups.push(
      ...seriesScopedControlGroups([areaDitherControlGroup], index),
      seriesYAxisControlGroup(index),
      ...seriesScopedControlGroups(areaSeriesLineControlGroups, index)
    );

    components.push({
      id: `area.series.${index}`,
      label: `Area · ${getDesignSeriesLabel(index).replace(DESIGN_SERIES_LABEL_PREFIX, "")}`,
      parentId: chartId,
      kind: "series",
      listMarker: "color-dot",
      swatchColor: getEffectiveSeriesColor(state, index),
      controlGroups,
      design: {
        seriesIndex: index,
        supportsPattern: true,
      },
    });
  }

  components.push(
    chartYAxisNode("area", "left", "YAxis · left"),
    chartYAxisNode("area", "right", "YAxis · right"),
    xAxisNode("area"),
    chartTooltipNode("area"),
    legendNode("area"),
    brushNode("area")
  );

  return components;
}

// biome-ignore lint: squares variant adds track layer and control wiring.
export function resolveBarComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const settings = barChartControlGroups.find(
    (group) => group.title === "Settings"
  );
  const valueLabels = barChartControlGroups.find(
    (group) => group.title === "Value labels"
  );
  const seriesSettings = barChartControlGroups.find(
    (group) => group.title === "Series"
  );
  const designSettings = barChartControlGroups.find(
    (group) => group.title === "Design"
  );
  const chartId = "bar.chart";
  const isShapeVariant =
    isBarShapeVariant(state) && state.barOrientation === "vertical";

  if (isBarChartLoadingMode(state)) {
    return [
      {
        id: chartId,
        label: "BarChart",
        kind: "chart",
        treeIcon: "layers",
        controlGroups: expandFirstCollapsible(
          [settings, valueLabels].filter((group) => group !== undefined)
        ),
      },
      {
        id: "bar.grid",
        label: "Grid",
        parentId: chartId,
        kind: "chart",
        controlGroups: loadingGridControlGroups(state),
      },
    ];
  }

  const seriesCount = clampStudioSeriesCount(state.dataSeries);
  const horizontal = state.barOrientation === "horizontal";

  const components: StudioComponentDefinition[] = [
    {
      id: chartId,
      label: "BarChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: expandFirstCollapsible(
        [settings, valueLabels].filter((group) => group !== undefined)
      ),
      design: rootPaletteDesign(true),
      designPlacement: "after",
    },
    horizontal ? gridNode("bar") : verticalBarGridNode(),
    backgroundNode("bar"),
    referenceAreaNode("bar"),
    trendLineNode("bar", state),
  ];

  if (isShapeVariant) {
    components.push({
      id: "bar.track",
      label: "Column track",
      parentId: chartId,
      kind: "chart",
      controlGroups: expandFirstCollapsible(barTrackControlGroups),
    });
  }

  for (let index = 0; index < seriesCount; index += 1) {
    const controlGroups: StudioControlGroup[] = [];
    if (index === 0 && seriesSettings && !isShapeVariant) {
      controlGroups.push(seriesSettings);
    }
    if (index === 0 && designSettings) {
      controlGroups.push(designSettings);
    }
    // Dither applies to plain `<Bar>` series (not lollipop / squares layouts).
    const lollipopActive =
      isBarLollipopVariant(state) &&
      !horizontal &&
      !(seriesCount > 1 && state.barSeriesMode === "stacked");
    if (!(isShapeVariant || lollipopActive)) {
      controlGroups.push(
        ...seriesScopedControlGroups(
          [{ ...barDitherControlGroup, collapsible: true }],
          index
        )
      );
    }
    if (!horizontal) {
      controlGroups.push(seriesYAxisControlGroup(index, true));
    }

    const seriesKind = isShapeVariant ? "BarSquares" : "SeriesBar";
    const seriesLabel =
      seriesCount > 1
        ? `${seriesKind} · ${STUDIO_SERIES_KEYS[index] ?? `Series ${index + 1}`}`
        : seriesKind;

    components.push({
      id: `bar.series.${index}`,
      label: seriesLabel,
      parentId: chartId,
      kind: "series",
      listMarker: "color-dot",
      swatchColor: getEffectiveSeriesColor(state, index),
      controlGroups: expandFirstCollapsible(controlGroups),
      design: {
        seriesIndex: index,
        supportsPattern: true,
      },
    });
  }

  if (horizontal) {
    components.push({
      id: "bar.baryaxis",
      label: "BarYAxis",
      parentId: chartId,
      kind: "chart",
      controlGroups: expandFirstCollapsible(barYAxisControlGroups),
    });
  } else {
    for (const [axis, label] of [
      ["left", "YAxis · left"],
      ["right", "YAxis · right"],
    ] as const) {
      const yAxisNode = chartYAxisNode("bar", axis, label, true);
      components.push({
        ...yAxisNode,
        controlGroups: expandFirstCollapsible(yAxisNode.controlGroups),
      });
    }
  }

  components.push(
    xAxisNode("bar", expandFirstCollapsible(barXAxisControlGroups), "BarXAxis"),
    chartTooltipNode(
      "bar",
      expandFirstCollapsible(barChartTooltipControlGroups)
    ),
    legendNode("bar")
  );

  return components;
}

/** Waterfall: one `<Bar>` range series on a `BarChart`. */
export function resolveWaterfallComponents(): StudioComponentDefinition[] {
  const chartId = "waterfall.chart";
  const yAxisNode = chartYAxisNode("waterfall", "left", "YAxis", true);
  return [
    {
      id: chartId,
      label: "BarChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: waterfallChartControlGroups,
    },
    verticalBarGridNode("waterfall"),
    {
      id: "waterfall.bars",
      label: "Bar",
      parentId: chartId,
      kind: "series",
      controlGroups: waterfallBarsControlGroups,
    },
    {
      ...yAxisNode,
      controlGroups: expandFirstCollapsible(yAxisNode.controlGroups),
    },
    xAxisNode(
      "waterfall",
      expandFirstCollapsible(barXAxisControlGroups),
      "BarXAxis"
    ),
    chartTooltipNode(
      "waterfall",
      expandFirstCollapsible(barChartTooltipControlGroups)
    ),
  ];
}

/** Box plot: whiskers, a Q1–Q3 range `<Bar>` and a median tick on a `BarChart`. */
export function resolveBoxPlotComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const chartId = "box-plot.chart";
  const horizontal = state.barOrientation === "horizontal";
  const yAxisNode = chartYAxisNode("box-plot", "left", "YAxis", true);
  const layer = (
    id: string,
    label: string,
    controlGroups: StudioControlGroup[]
  ): StudioComponentDefinition => ({
    id: `box-plot.${id}`,
    label,
    parentId: chartId,
    kind: "series",
    controlGroups,
  });
  return [
    {
      id: chartId,
      label: "BarChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: boxPlotChartControlGroups,
    },
    horizontal ? gridNode("box-plot") : verticalBarGridNode("box-plot"),
    layer("whiskers", "BarWhisker", boxPlotWhiskerControlGroups),
    layer("box", "Bar", boxPlotBoxControlGroups),
    layer("median", "BarTick", boxPlotMedianControlGroups),
    horizontal
      ? {
          id: "box-plot.baryaxis",
          label: "BarYAxis",
          parentId: chartId,
          kind: "chart",
          controlGroups: expandFirstCollapsible(barYAxisControlGroups),
        }
      : {
          ...yAxisNode,
          controlGroups: expandFirstCollapsible(yAxisNode.controlGroups),
        },
    xAxisNode(
      "box-plot",
      expandFirstCollapsible(barXAxisControlGroups),
      "BarXAxis"
    ),
    chartTooltipNode(
      "box-plot",
      expandFirstCollapsible(barChartTooltipControlGroups)
    ),
  ];
}

/** Treemap: a layer per top-level group, then the parts drawn over them. */
export function resolveTreemapComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const chartId = "treemap.chart";
  const layer = (
    id: string,
    label: string,
    controlGroups: StudioControlGroup[] = []
  ): StudioComponentDefinition => ({
    id: `treemap.${id}`,
    label,
    parentId: chartId,
    kind: "chart",
    controlGroups,
  });
  const colors = new Map(
    treemapStudioLegendItems(state).map(({ label, color }) => [label, color])
  );
  return [
    {
      id: chartId,
      label: "TreemapChart",
      kind: "chart",
      treeIcon: "layers",
      // "Data" has its own section on the left.
      controlGroups: treemapChartControlGroups.filter(
        ({ title }) => title !== "Data"
      ),
    },
    ...treemapStudioGroups(state).map(
      ({ name }, seriesIndex): StudioComponentDefinition => ({
        id: `treemap.group.${seriesIndex}`,
        label: name,
        parentId: chartId,
        kind: "series",
        listMarker: "color-dot",
        swatchColor:
          colors.get(name) ?? getEffectiveSeriesColor(state, seriesIndex),
        controlGroups: [],
        design: {
          seriesIndex,
          supportsPattern: state.treemapFill === "pattern",
        },
      })
    ),
    layer("groups", "TreemapGroups", treemapGroupsControlGroups),
    layer("cells", "TreemapCells", treemapCellsControlGroups),
    layer("contours", "TreemapContours", treemapContoursControlGroups),
    layer("labels", "TreemapLabels", treemapLabelsControlGroups),
    layer("breadcrumb", "TreemapBreadcrumb", treemapBreadcrumbControlGroups),
    layer("tooltip", "TreemapTooltip"),
    legendNode("treemap"),
  ];
}

/** Violin: `violinData` samples drawn by `<Violin>` and its companions. */
export function resolveViolinComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const chartId = "violin.chart";
  const horizontal = state.barOrientation === "horizontal";
  const yAxisNode = chartYAxisNode("violin", "left", "YAxis", true);
  const layer = (
    id: string,
    label: string,
    controlGroups: StudioControlGroup[],
    kind: StudioComponentDefinition["kind"] = "series"
  ): StudioComponentDefinition => ({
    id: `violin.${id}`,
    label,
    parentId: chartId,
    kind,
    controlGroups,
  });
  return [
    {
      id: chartId,
      label: "BarChart",
      kind: "chart",
      treeIcon: "layers",
      // The data group sits in the left pane.
      controlGroups: violinChartControlGroups.filter(
        ({ title }) => title !== "Data"
      ),
    },
    horizontal ? gridNode("violin") : verticalBarGridNode("violin"),
    layer("shape", "Violin", violinShapeControlGroups),
    layer("violin-points", "ViolinPoints", violinPointsControlGroups),
    layer("box", "ViolinBox", violinBoxControlGroups),
    horizontal
      ? layer(
          "baryaxis",
          "BarYAxis",
          expandFirstCollapsible(barYAxisControlGroups),
          "chart"
        )
      : {
          ...yAxisNode,
          // Values use the samples' own unit.
          controlGroups: expandFirstCollapsible(yAxisNode.controlGroups).map(
            (group) => ({
              ...group,
              controls: group.controls.filter(
                ({ type }) => type !== "lineYAxisFormatLarge"
              ),
            })
          ),
        },
    xAxisNode(
      "violin",
      horizontal ? [] : expandFirstCollapsible(barXAxisControlGroups),
      "BarXAxis"
    ),
    layer("tooltip", "ViolinTooltip", violinTooltipControlGroups, "chart"),
  ];
}

const COMPOSED_SERIES_TYPE_LABELS: Record<ComposedSeriesType, string> = {
  bar: "SeriesBar",
  line: "Line",
  area: "Area",
  areaLine: "Area + Line",
  scatter: "Scatter",
};

const composedSeriesTypeControlGroup = controlGroup("Series", [
  {
    type: "select",
    key: "composedSeriesType",
    label: "Type",
    options: COMPOSED_SERIES_TYPES.map((value) => ({
      value,
      label: COMPOSED_SERIES_TYPE_LABELS[value],
    })),
  },
]);

const composedBarsLayoutControlGroup = controlGroup("Bars", [
  { type: "boolean", key: "composedStacked", label: "Stacked" },
  {
    type: "number",
    key: "composedBarGap",
    label: "Gap",
    min: 0,
    max: 16,
    unit: "px",
  },
]);

const composedAreaControlGroup = controlGroup("Area", [
  {
    type: "opacity",
    key: "fillOpacity",
    label: "Opacity",
    min: 0,
    max: 1,
    step: 0.05,
    color: "var(--chart-4)",
  },
]);

const composedScatterControlGroup = controlGroup("Points", [
  {
    type: "number",
    key: "scatterRadius",
    label: "Radius",
    min: 2,
    max: 14,
    step: 0.5,
  },
]);

/** Property groups for one composed series, by how it renders. */
function composedSeriesControlGroups(
  seriesType: ComposedSeriesType,
  seriesIndex: number,
  barDesign: StudioControlGroup | undefined
): StudioControlGroup[] {
  switch (seriesType) {
    case "bar":
      return barDesign ? [barDesign] : [];
    case "scatter":
      return seriesScopedControlGroups(
        [composedScatterControlGroup],
        seriesIndex
      );
    case "line":
      return seriesScopedControlGroups(
        composedOverlayLineControlGroups,
        seriesIndex
      );
    case "area":
      return seriesScopedControlGroups(
        [
          composedAreaControlGroup,
          ...composedOverlayLineControlGroups.slice(0, 1),
        ],
        seriesIndex
      );
    default:
      return seriesScopedControlGroups(
        [composedAreaControlGroup, ...composedOverlayLineControlGroups],
        seriesIndex
      );
  }
}

export function resolveComposedComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const seriesCount = clampStudioSeriesCount(state.dataSeries);
  const designGroup = groupByTitle(composedChartControlGroups, "Design");
  // Area opacity has its own group on each area series below.
  const design = designGroup && {
    ...designGroup,
    controls: designGroup.controls.filter(
      (control) => control.key !== "fillOpacity"
    ),
  };
  const chartId = "composed.chart";

  const components: StudioComponentDefinition[] = [
    {
      id: chartId,
      label: "ComposedChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: [composedBarsLayoutControlGroup],
      design: rootPaletteDesign(true),
    },
    gridNode("composed"),
    backgroundNode("composed"),
    referenceAreaNode("composed"),
    weekendsNode("composed"),
    deadlineNode("composed"),
    calloutNode("composed"),
    trendLineNode("composed", state),
  ];

  for (let index = 0; index < seriesCount; index += 1) {
    const seriesType = getComposedSeriesType(state, index);
    const seriesKey = STUDIO_SERIES_KEYS[index] ?? `Series ${index + 1}`;
    const controlGroups: StudioControlGroup[] = [
      ...seriesScopedControlGroups([composedSeriesTypeControlGroup], index),
      ...composedSeriesControlGroups(seriesType, index, design),
      seriesYAxisControlGroup(index),
    ];

    components.push({
      id: `composed.series.${index}`,
      label: `${COMPOSED_SERIES_TYPE_LABELS[seriesType]} · ${seriesKey}`,
      parentId: chartId,
      kind: "series",
      listMarker: "color-dot",
      swatchColor: getEffectiveSeriesColor(state, index),
      controlGroups,
      design: {
        seriesIndex: index,
        // Only bars read Studio pattern fills; other series stay solid.
        supportsPattern: seriesType === "bar",
      },
    });
  }

  components.push(
    chartYAxisNode("composed", "left", "YAxis · left"),
    chartYAxisNode("composed", "right", "YAxis · right"),
    xAxisNode("composed"),
    chartTooltipNode("composed"),
    legendNode("composed")
  );

  return components;
}

export function resolveFunnelComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const [layout, labels] = funnelChartControlGroups;
  const chartId = "funnel.chart";

  return [
    {
      id: chartId,
      label: "Funnel",
      kind: "chart",
      treeIcon: "funnel",
      controlGroups: [...(layout ? [layout] : []), ...(labels ? [labels] : [])],
      // FunnelChart stages take solid colors only (no Studio pattern defs).
      design: { seriesIndex: 0, supportsPattern: false },
    },
    {
      id: "funnel.funnel-grid",
      label: "Grid",
      parentId: chartId,
      kind: "chart",
      controlGroups: funnelGridControlGroups,
    },
    ...funnelData.map((stage, index) => ({
      id: `funnel.stage.${index}`,
      label: stage.label,
      parentId: chartId,
      kind: "series" as StudioComponentKind,
      listMarker: "color-dot" as const,
      swatchColor: getEffectiveSeriesColor(state, index),
      controlGroups: [] as StudioControlGroup[],
      design: {
        seriesIndex: index,
        supportsPattern: false,
      },
    })),
    legendNode("funnel"),
  ];
}

export function resolvePieComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const [chartProps] = pieChartControlGroups;

  return [
    {
      id: "pie.chart",
      label: "Pie",
      kind: "chart",
      treeIcon: "pie-chart",
      controlGroups: chartProps ? [chartProps] : [],
      design: { seriesIndex: 0, supportsPattern: false },
    },
    ...pieData.map((slice, index) => ({
      id: `pie.slice.${index}`,
      label: slice.label,
      parentId: "pie.chart",
      kind: "series" as StudioComponentKind,
      listMarker: "color-dot" as const,
      swatchColor: getEffectiveSeriesColor(state, index),
      controlGroups: [] as StudioControlGroup[],
      design: {
        seriesIndex: index,
        supportsPattern: true,
      },
    })),
    ...(state.innerRadius > 0
      ? [
          {
            id: "pie.center",
            label: "PieCenter",
            parentId: "pie.chart",
            kind: "text" as StudioComponentKind,
            controlGroups: [pieCenterControlGroup],
          },
        ]
      : []),
    legendNode("pie"),
  ];
}

export function resolveSunburstComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const [chartProps] = sunburstChartControlGroups;
  const [labelProps] = sunburstLabelsControlGroups;
  const chartId = "sunburst.chart";
  const { arcs, rootId } = buildArcs(sunburstData);

  const arcIndexByNodeId = new Map<string, number>();
  for (const arc of arcs) {
    arcIndexByNodeId.set(arc.id, arc.arcIndex);
  }

  const segmentParentId = (arc: (typeof arcs)[number]) => {
    if (!arc.parentId || arc.parentId === rootId) {
      return chartId;
    }
    const parentArcIndex = arcIndexByNodeId.get(arc.parentId);
    return parentArcIndex == null
      ? chartId
      : `sunburst.segment.${parentArcIndex}`;
  };

  return [
    {
      id: chartId,
      label: "Sunburst",
      kind: "chart",
      treeIcon: "pie-chart",
      controlGroups: chartProps ? [chartProps] : [],
      design: { seriesIndex: 0, supportsPattern: false },
    },
    ...arcs.map((arc) => ({
      id: `sunburst.segment.${arc.arcIndex}`,
      label: arc.name,
      parentId: segmentParentId(arc),
      kind: "series" as StudioComponentKind,
      listMarker: "color-dot" as const,
      swatchColor: getEffectiveSeriesColor(state, arc.categoryIndex),
      controlGroups: [] as StudioControlGroup[],
      design: {
        seriesIndex: arc.arcIndex,
        supportsPattern: true,
      },
    })),
    {
      id: "sunburst.labels",
      label: "Labels",
      parentId: chartId,
      kind: "text" as StudioComponentKind,
      controlGroups: labelProps ? [labelProps] : [],
    },
    legendNode("sunburst"),
  ];
}

export function resolveLiveLineComponents(): StudioComponentDefinition[] {
  const stream = groupByTitle(liveLineChartControlGroups, "Stream");
  const line = groupByTitle(liveLineChartControlGroups, "Line");
  const chartId = "live-line.chart";

  return [
    {
      id: chartId,
      label: "LiveLineChart",
      kind: "chart",
      treeIcon: "line-chart",
      // Stream timing is chart-level state, not a visual layer.
      controlGroups: stream ? [stream] : [],
      design: rootPaletteDesign(true),
    },
    gridNode("live-line"),
    backgroundNode("live-line"),
    referenceAreaNode("live-line"),
    {
      id: "live-line.line",
      label: "LiveLine",
      parentId: chartId,
      kind: "line",
      controlGroups: line ? [line] : [],
    },
    {
      id: "live-line.xaxis",
      label: "LiveXAxis",
      parentId: chartId,
      kind: "chart",
      controlGroups: [],
    },
    {
      id: "live-line.yaxis",
      label: "LiveYAxis",
      parentId: chartId,
      kind: "chart",
      controlGroups: [],
    },
  ];
}

function resolveProfitLossLineComponents(): StudioComponentDefinition[] {
  const groups = getLineChartControlGroups({ lineChartMode: "profitLoss" });
  const chartId = "line.chart";
  const settings = groups.find((group) => group.title === "Settings");
  const lineControls = groups.find((group) => group.title === "Line");
  const zeroLine = groups.find((group) => group.title === "Zero line");
  const tooltip = groups.find((group) => group.title === "Tooltip");
  const crosshair = groups.find((group) => group.title === "Crosshair");
  const legend = groups.find((group) => group.title === "Legend");

  return [
    {
      id: chartId,
      label: "LineChart",
      kind: "chart",
      treeIcon: "line-chart",
      controlGroups: settings ? [settings] : [],
      design: rootPaletteDesign(false),
    },
    gridNode("line", zeroLine ? [zeroLine] : []),
    backgroundNode("line"),
    referenceAreaNode("line"),
    {
      id: "line.profit-loss",
      label: "ProfitLossLine",
      parentId: chartId,
      kind: "line",
      controlGroups: lineControls ? [lineControls] : [],
    },
    chartYAxisNode("line", "left", "YAxis · left"),
    chartYAxisNode("line", "right", "YAxis · right"),
    chartYAxisNode("line", "left", "YAxis · left"),
    chartYAxisNode("line", "right", "YAxis · right"),
    xAxisNode("line"),
    chartTooltipNode("line", [
      ...(tooltip ? [tooltip] : []),
      ...(crosshair ? [crosshair] : []),
      tooltipAppearanceControlGroup,
    ]),
    {
      id: "line.legend",
      label: "ProfitLossLegend",
      parentId: chartId,
      kind: "chart",
      controlGroups: legend ? [legend] : standardLegendControlGroups,
    },
  ];
}

function appendLineSeriesComponents(
  components: StudioComponentDefinition[],
  state: StudioUrlState,
  chartId: string,
  seriesCount: number,
  projectionCount: number,
  lineControls: StudioControlGroup | undefined,
  markers: StudioControlGroup | undefined,
  terminalMarker: StudioControlGroup | undefined,
  dashTail: StudioControlGroup | undefined
) {
  for (let index = 0; index < seriesCount; index += 1) {
    const seriesId = `line.series.${index}`;
    components.push({
      id: seriesId,
      label: `Line · ${STUDIO_SERIES_KEYS[index] ?? `Series ${index + 1}`}`,
      parentId: chartId,
      kind: "line",
      listMarker: "color-dot",
      swatchColor: getEffectiveSeriesColor(state, index),
      controlGroups: [
        seriesYAxisControlGroup(index),
        ...seriesScopedControlGroups(
          [
            ...(lineControls ? [lineControls] : []),
            ...(markers ? [markers] : []),
            ...(terminalMarker ? [terminalMarker] : []),
            ...(dashTail ? [dashTail] : []),
          ],
          index
        ),
      ],
      design: {
        seriesIndex: index,
        supportsPattern: false,
      },
    });

    for (
      let projectionIndex = 0;
      projectionIndex < projectionCount;
      projectionIndex += 1
    ) {
      if (getProjectionSeriesIndex(state, projectionIndex) !== index) {
        continue;
      }
      components.push({
        id: `line.projection.${projectionIndex}`,
        label: `Projection · ${PROJECTION_PRESET_LABELS[projectionIndex] ?? `Projection ${projectionIndex + 1}`}`,
        parentId: seriesId,
        kind: "line",
        listMarker: "color-dot",
        swatchColor: getProjectionStroke(state, projectionIndex),
        controlGroups: projectionScopedControlGroups(
          [projectionControlGroup],
          projectionIndex
        ),
      });
    }
  }
}

export function resolveLineComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  if (isProfitLossLineMode(state)) {
    return resolveProfitLossLineComponents();
  }

  const chartId = "line.chart";
  const isLoading = state.lineChartState === "loading";
  const groups = getLineChartControlGroups({ lineChartMode: "standard" });
  const settings = groups.find((group) => group.title === "Settings");

  if (isLoading) {
    return resolveCartesianLoadingStudioComponents({
      chartId,
      chartLabel: "LineChart",
      gridId: "line.grid",
      labelId: "line.loading-label",
      lineId: "line.loading-line",
      lineKind: "line",
      lineLabel: "Line",
      settingsControlGroups: settings ? [settings] : [],
      state,
      treeIcon: "line-chart",
    });
  }

  const seriesCount = clampStudioSeriesCount(state.dataSeries);
  const projectionCount = getProjectionCount(state);
  const lineControls = groups.find((group) => group.title === "Line");
  const markers = groups.find((group) => group.title === "Markers");
  const terminalMarker =
    projectionCount > 0
      ? groups.find((group) => group.title === "Terminal marker")
      : undefined;
  const dashTail = groups.find((group) => group.title === "Dash tail");

  const components: StudioComponentDefinition[] = [
    {
      id: chartId,
      label: "LineChart",
      kind: "chart",
      treeIcon: "line-chart",
      controlGroups: settings ? [settings] : [],
      design: rootPaletteDesign(false),
    },
    gridNode("line"),
    backgroundNode("line"),
    referenceAreaNode("line"),
    weekendsNode("line"),
    deadlineNode("line"),
    calloutNode("line"),
    bandNode("line"),
    trendLineNode("line", state),
  ];

  appendLineSeriesComponents(
    components,
    state,
    chartId,
    seriesCount,
    projectionCount,
    lineControls,
    markers,
    terminalMarker,
    dashTail
  );

  components.push(
    chartYAxisNode("line", "left", "YAxis · left"),
    chartYAxisNode("line", "right", "YAxis · right"),
    xAxisNode("line"),
    chartTooltipNode("line"),
    legendNode("line")
  );

  if (projectionCount === 0) {
    components.push(brushNode("line", standardBrushStripControlGroups));
  }

  return components;
}

export function resolveRingComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const [design] = ringChartControlGroups;
  const chartId = "ring.chart";

  return [
    {
      id: chartId,
      label: "RingChart",
      kind: "chart",
      treeIcon: "pie-chart",
      controlGroups: design ? [design] : [],
      design: rootPaletteDesign(false),
    },
    {
      id: "ring.ring-grid",
      label: "RingGrid",
      parentId: chartId,
      kind: "chart",
      controlGroups: ringGridControlGroups,
    },
    ...ringData.map((ring, index) => ({
      id: `ring.layer.${index}`,
      label: ring.label,
      parentId: chartId,
      kind: "series" as StudioComponentKind,
      listMarker: "color-dot" as const,
      swatchColor: getEffectiveSeriesColor(state, index),
      controlGroups: seriesScopedControlGroups([ringLayerControlGroup], index),
      design: {
        seriesIndex: index,
        supportsPattern: false,
      },
    })),
    {
      id: "ring.center",
      label: "RingCenter",
      parentId: chartId,
      kind: "text",
      controlGroups: [ringCenterControlGroup],
    },
    legendNode("ring"),
  ];
}

export function resolveRadarComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const [layout] = radarChartControlGroups;
  const chartId = "radar.chart";
  const radarSeries = getRadarData(0);
  const radarLayer = (
    idSuffix: string,
    label: string,
    controlGroups: StudioControlGroup[]
  ): StudioComponentDefinition => ({
    id: `radar.${idSuffix}`,
    label,
    parentId: chartId,
    kind: "chart",
    controlGroups,
  });

  return [
    {
      id: chartId,
      label: "RadarChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: layout ? [layout] : [],
      design: rootPaletteDesign(false),
    },
    radarLayer("grid", "RadarGrid", radarGridControlGroups),
    radarLayer("axis", "RadarAxis", radarAxisControlGroups),
    radarLayer("labels", "RadarLabels", radarLabelsControlGroups),
    ...radarSeries.map((series, index) => ({
      id: `radar.area.${index}`,
      label: series.label,
      parentId: chartId,
      kind: "series" as StudioComponentKind,
      listMarker: "color-dot" as const,
      swatchColor: getEffectiveSeriesColor(state, index),
      controlGroups: seriesScopedControlGroups([radarAreaControlGroup], index),
      design: {
        seriesIndex: index,
        supportsPattern: false,
      },
    })),
    legendNode("radar"),
  ];
}

export function resolveRadialComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const chartId = "radial.chart";
  const layer = (
    idSuffix: string,
    label: string,
    controlGroups: StudioControlGroup[] = []
  ): StudioComponentDefinition => ({
    id: `radial.${idSuffix}`,
    label,
    parentId: chartId,
    kind: "chart",
    controlGroups,
  });

  return [
    {
      id: chartId,
      label: "RadialChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: radialChartControlGroups,
      design: rootPaletteDesign(true),
    },
    layer("axis", "RadialAxis", radialAxisControlGroups),
    layer("dotBar", "RadialDotBar", radialDotBarControlGroups),
    ...pullRequestSeries.map((series, index) => ({
      id: `radial.series.${index}`,
      label: series.label ?? series.dataKey,
      parentId: chartId,
      kind: "series" as StudioComponentKind,
      listMarker: "color-dot" as const,
      swatchColor: getEffectiveSeriesColor(state, index),
      controlGroups: [] as StudioControlGroup[],
      design: { seriesIndex: index, supportsPattern: true },
    })),
    layer("scrubber", "RadialScrubber", radialScrubberControlGroups),
    layer("center", "RadialCenter"),
    layer("legend", "RadialLegend", radialLegendControlGroups),
  ];
}

export function resolveScatterComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const chartId = "scatter.chart";

  const components: StudioComponentDefinition[] = [
    {
      id: chartId,
      label: "ScatterChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: [scatterJitterControlGroup],
      design: rootPaletteDesign(false),
    },
    gridNode("scatter"),
    backgroundNode("scatter"),
    referenceAreaNode("scatter"),
    {
      id: "scatter.desktop",
      label: state.scatterJitter ? "Scatter · fastlane" : "Scatter · desktop",
      parentId: chartId,
      kind: "series",
      listMarker: "color-dot",
      swatchColor: getEffectiveSeriesColor(state, 0),
      controlGroups: [
        seriesYAxisControlGroup(0),
        ...seriesScopedControlGroups([scatterPointsControlGroup], 0),
        scatterInteractionControlGroup,
      ],
      design: { seriesIndex: 0, supportsPattern: false },
    },
  ];

  if (state.scatterSecondSeries) {
    components.push({
      id: "scatter.mobile",
      label: state.scatterJitter ? "Scatter · human" : "Scatter · mobile",
      parentId: chartId,
      kind: "series",
      listMarker: "color-dot",
      swatchColor: getEffectiveSeriesColor(state, 1),
      controlGroups: [
        seriesYAxisControlGroup(1),
        ...seriesScopedControlGroups([scatterPointsControlGroup], 1),
      ],
      design: { seriesIndex: 1, supportsPattern: false },
    });
  }

  components.push(
    chartYAxisNode("scatter", "left", "YAxis · left"),
    chartYAxisNode("scatter", "right", "YAxis · right"),
    xAxisNode(
      "scatter",
      // Jittered scatter pins 12 monthly ticks.
      state.scatterJitter ? [] : xAxisControlGroups
    ),
    chartTooltipNode(
      "scatter",
      state.scatterJitter ? scatterJitterChartTooltipControlGroups : undefined
    ),
    legendNode("scatter")
  );

  return components;
}

export function resolveCandlestickComponents(
  _state: StudioUrlState
): StudioComponentDefinition[] {
  const design = groupByTitle(candlestickChartControlGroups, "Design");
  const candles = groupByTitle(candlestickChartControlGroups, "Candles");
  const chartId = "candlestick.chart";

  return [
    {
      id: chartId,
      label: "CandlestickChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: design ? [design] : [],
      // Bullish bodies use series 0 (`--chart-1`); bearish use series 2 (`--chart-3`).
      design: { seriesIndex: 0, supportsPattern: true, colorLabel: "Bullish" },
    },
    gridNode("candlestick"),
    backgroundNode("candlestick"),
    referenceAreaNode("candlestick"),
    {
      id: "candlestick.candles",
      label: "Candlestick",
      parentId: chartId,
      kind: "series",
      controlGroups: candles ? [candles] : [],
      design: { seriesIndex: 2, supportsPattern: false, colorLabel: "Bearish" },
    },
    chartTooltipNode("candlestick", candlestickChartTooltipControlGroups),
    chartYAxisNode("candlestick", "left", "YAxis · left"),
    chartYAxisNode("candlestick", "right", "YAxis · right"),
    xAxisNode("candlestick"),
    legendNode("candlestick"),
  ];
}

export function resolveChoroplethComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const chartId = "choropleth.chart";

  return [
    {
      id: chartId,
      label: "ChoroplethChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: choroplethChartControlGroups,
      // Background / foreground patterns live in the Design group above.
      design: { seriesIndex: 0, supportsPattern: false },
    },
    ...(state.choroplethBackground
      ? [
          {
            // Not ".background": that suffix is coupled to a sibling ".grid" layer.
            id: "choropleth.backdrop",
            label: "ChoroplethBackground",
            parentId: chartId,
            kind: "chart" as StudioComponentKind,
            controlGroups: backgroundControlGroups,
          },
        ]
      : []),
    ...(state.showGraticule
      ? [
          {
            id: "choropleth.graticule",
            label: "ChoroplethGraticule",
            parentId: chartId,
            kind: "geometry" as StudioComponentKind,
            controlGroups: choroplethGraticuleControlGroups,
          },
        ]
      : []),
    state.choroplethRender === "dots"
      ? {
          id: "choropleth.dots",
          label: "ChoroplethDotGrid",
          parentId: chartId,
          kind: "series",
          controlGroups: choroplethDotGridControlGroups,
        }
      : {
          id: "choropleth.features",
          label: "ChoroplethFeatureComponent",
          parentId: chartId,
          kind: "series",
          controlGroups: choroplethFeatureControlGroups,
        },
    ...(state.choroplethShowMarkers
      ? [
          {
            id: "choropleth.markers",
            label: "ChoroplethMarker",
            parentId: chartId,
            kind: "chart" as StudioComponentKind,
            controlGroups: choroplethMarkerControlGroups,
          },
        ]
      : []),
    {
      id: "choropleth.tooltip",
      label: "ChoroplethTooltip",
      parentId: chartId,
      kind: "chart",
      controlGroups: [tooltipAppearanceControlGroup],
    },
  ];
}

export function resolveSankeyComponents(): StudioComponentDefinition[] {
  const [layout] = sankeyChartControlGroups;
  const chartId = "sankey.chart";

  return [
    {
      id: chartId,
      label: "SankeyChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: layout ? [layout] : [],
      design: rootPaletteDesign(false),
    },
    {
      id: "sankey.node",
      label: "SankeyNode",
      parentId: chartId,
      kind: "series",
      controlGroups: sankeyNodeControlGroups,
    },
    {
      id: "sankey.link",
      label: "SankeyLink",
      parentId: chartId,
      kind: "line",
      controlGroups: sankeyLinkControlGroups,
    },
    {
      id: "sankey.tooltip",
      label: "SankeyTooltip",
      parentId: chartId,
      kind: "chart",
      controlGroups: [tooltipAppearanceControlGroup],
    },
    legendNode("sankey"),
  ];
}

export function resolveHeatmapComponents(
  state: StudioUrlState
): StudioComponentDefinition[] {
  const chartId = "heatmap.chart";
  const chartControlGroups = heatmapChartControlGroups;

  if (state.heatmapChartState === "loading") {
    return [
      {
        id: chartId,
        label: "HeatmapChart",
        kind: "chart",
        treeIcon: "layers",
        controlGroups: chartControlGroups,
      },
      {
        id: "heatmap.loading-label",
        label: "Label",
        parentId: chartId,
        kind: "chart",
        controlGroups: [
          controlGroup("Label", [
            {
              type: "text",
              key: "heatmapLoadingLabel",
              label: "Text",
            },
          ]),
        ],
      },
      {
        id: "heatmap.loading-cells",
        label: "Cells",
        parentId: chartId,
        kind: "chart",
        controlGroups: [
          controlGroup("Loading", [
            {
              type: "opacity",
              key: "heatmapLoadingOpacity",
              label: "Chart opacity",
              min: 0.1,
              max: 1,
              step: 0.05,
              color: "var(--foreground)",
            },
          ]),
          controlGroup("Animation", [
            {
              type: "opacity",
              key: "heatmapLoadingCellMaxOpacity",
              label: "Cell max",
              min: 0.05,
              max: 1,
              step: 0.05,
              color: "var(--chart-1)",
            },
            {
              type: "number",
              key: "heatmapLoadingCellRandomness",
              label: "Randomness",
              min: 0,
              max: 1,
              step: 0.05,
            },
          ]),
        ],
      },
    ];
  }

  return [
    {
      id: chartId,
      label: "HeatmapChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: chartControlGroups,
    },
    {
      id: "heatmap.cells",
      label: "HeatmapCells",
      parentId: chartId,
      kind: "chart",
      controlGroups: heatmapCellsControlGroups,
    },
    passiveNode("heatmap", "xaxis", "HeatmapXAxis"),
    {
      id: "heatmap.yaxis",
      label: "HeatmapYAxis",
      parentId: chartId,
      kind: "chart",
      controlGroups: heatmapYAxisControlGroups,
    },
    {
      id: "heatmap.separator",
      label: "HeatmapSeparator",
      parentId: chartId,
      kind: "chart",
      controlGroups: heatmapSeparatorControlGroups,
    },
    {
      id: "heatmap.tooltip",
      label: "HeatmapTooltip",
      parentId: chartId,
      kind: "chart",
      controlGroups: heatmapTooltipControlGroups,
    },
    {
      id: "heatmap.legend",
      label: "HeatmapLegend",
      parentId: chartId,
      kind: "chart",
      controlGroups: heatmapLegendControlGroups,
    },
  ];
}

export function getStudioComponents(
  config: StudioChartConfig,
  state: StudioUrlState
): StudioComponentDefinition[] {
  const components = config.resolveComponents
    ? config.resolveComponents(state)
    : groupsToComponents(getStudioControlGroups(config, state), {
        supportsPatterns: config.supportsPatterns,
      });

  return components.filter((component) => !isStudioDataComponent(component));
}

export function findStudioComponent(
  components: StudioComponentDefinition[],
  id: string | null | undefined
): StudioComponentDefinition | undefined {
  if (!id) {
    return undefined;
  }
  return components.find((component) => component.id === id);
}

export function defaultStudioComponentId(
  components: StudioComponentDefinition[]
): string {
  return firstConfigurableStudioComponentId(components);
}

/** Depth for tree indent (0 = root). */
export function studioComponentDepth(
  components: StudioComponentDefinition[],
  id: string
): number {
  const component = findStudioComponent(components, id);
  if (!component?.parentId) {
    return 0;
  }
  return 1 + studioComponentDepth(components, component.parentId);
}

export function studioComponentHasChildren(
  components: StudioComponentDefinition[],
  id: string
): boolean {
  return components.some((item) => item.parentId === id);
}

/** Parent ids from immediate parent up to the root (nearest first). */
export function studioComponentAncestorIds(
  components: StudioComponentDefinition[],
  id: string
): string[] {
  const ancestors: string[] = [];
  let current = findStudioComponent(components, id);
  while (current?.parentId) {
    ancestors.push(current.parentId);
    current = findStudioComponent(components, current.parentId);
  }
  return ancestors;
}

export function flattenStudioComponents(
  components: StudioComponentDefinition[],
  options?: { collapsedIds?: ReadonlySet<string> }
): StudioComponentDefinition[] {
  const collapsedIds = options?.collapsedIds;
  const roots = components.filter(
    (component) =>
      !(
        component.parentId &&
        components.some((item) => item.id === component.parentId)
      )
  );
  const result: StudioComponentDefinition[] = [];

  function walk(list: StudioComponentDefinition[]) {
    for (const component of list) {
      result.push(component);
      if (collapsedIds?.has(component.id)) {
        continue;
      }
      walk(components.filter((item) => item.parentId === component.id));
    }
  }

  walk(roots);
  return result.length > 0 ? result : components;
}
