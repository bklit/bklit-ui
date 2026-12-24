import {
  defaultTreemapPatterns,
  type TreemapChartProps,
  type TreemapColorOptions,
  type TreemapNode,
  treemapLegendItems,
} from "@bklitui/ui/charts";
import {
  motionSliceFromState,
  studioAnimationDurationMs,
  studioAnimationEasingCss,
} from "./chart-animation";
import { type PatternPresetId, parsePatternPresetId } from "./pattern-presets";
import { barCollapsibleGroup } from "./sidebar-control-templates";
import { isStudioComponentVisible } from "./studio-component-visibility";
import type { StudioUrlState } from "./studio-parsers";
import { getSeriesColorOverride, parsePipeField } from "./studio-series-design";
import {
  scrambleTreemapData,
  TREEMAP_DATASET_IDS,
  TREEMAP_DATASETS,
} from "./treemap-demo-data";
import type { StudioControlGroup } from "./types";

/* ---- Controls ------------------------------------------------------------ */

const CONVEX = { key: "treemapLayout", equals: "convex" } as const;
const BUBBLES = { key: "treemapLayout", equals: "bubbles" } as const;
const TILED = { key: "treemapLayout", not: "bubbles" } as const;

const AUTO_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "show", label: "Show" },
  { value: "hide", label: "Hide" },
];

export const treemapChartControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Layout",
    [
      {
        type: "select",
        key: "treemapLayout",
        label: "Layout",
        options: [
          { value: "squared", label: "Squared" },
          { value: "convex", label: "Convex" },
          { value: "bubbles", label: "Bubbles" },
        ],
      },
      {
        type: "select",
        key: "treemapBoundary",
        label: "Boundary",
        options: [
          { value: "rectangle", label: "Rectangle" },
          { value: "ellipse", label: "Ellipse" },
          { value: "circle", label: "Circle" },
          { value: "hexagon", label: "Hexagon" },
        ],
        visibleWhen: CONVEX,
      },
      {
        type: "number",
        key: "treemapBoundaryRadius",
        label: "Boundary radius",
        min: 0,
        max: 80,
        step: 1,
        visibleWhen: [
          CONVEX,
          { key: "treemapBoundary", equals: ["rectangle", "hexagon"] },
        ],
      },
      {
        type: "number",
        key: "treemapLevels",
        label: "Levels (0 = all)",
        min: 0,
        max: 4,
        step: 1,
      },
      { type: "boolean", key: "treemapSort", label: "Largest first" },
    ],
    true
  ),
  barCollapsibleGroup(
    "Spacing",
    [
      {
        type: "number",
        key: "treemapGap",
        label: "Cell gap",
        min: 0,
        max: 12,
        step: 0.5,
      },
      {
        type: "number",
        key: "treemapGroupGap",
        label: "Group gap",
        min: 0,
        max: 32,
        step: 1,
      },
      {
        type: "number",
        key: "treemapGroupPadding",
        label: "Group padding",
        min: 0,
        max: 24,
        step: 1,
        visibleWhen: TILED,
      },
      {
        type: "number",
        key: "treemapBubblePadding",
        label: "Group padding",
        min: 0,
        max: 24,
        step: 1,
        visibleWhen: BUBBLES,
      },
    ],
    true
  ),
  barCollapsibleGroup(
    "Colour",
    [
      {
        type: "select",
        key: "treemapColorBy",
        label: "Colour by",
        options: [
          { value: "group", label: "Group" },
          { value: "value", label: "Value" },
          { value: "mono", label: "Mono" },
        ],
      },
      {
        type: "number",
        key: "treemapFade",
        label: "Fade",
        min: 0,
        max: 1,
        step: 0.05,
        visibleWhen: { key: "treemapColorBy", not: "value" },
      },
    ],
    true
  ),
  barCollapsibleGroup("Data", [
    {
      type: "select",
      key: "treemapDataset",
      label: "Data",
      options: TREEMAP_DATASET_IDS.map((value) => ({
        value,
        label: TREEMAP_DATASETS[value].label,
      })),
    },
  ]),
  barCollapsibleGroup("Entrance", [
    {
      type: "select",
      key: "treemapEnter",
      label: "Entrance",
      options: [
        { value: "unfold", label: "Unfold" },
        { value: "grow", label: "Grow" },
        { value: "fade", label: "Fade" },
        { value: "none", label: "None" },
      ],
    },
  ]),
];

export const treemapCellsControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Cells",
    [
      {
        type: "select",
        key: "treemapFill",
        label: "Fill",
        options: [
          { value: "solid", label: "Solid" },
          { value: "outline", label: "Outline" },
          { value: "pattern", label: "Pattern" },
        ],
      },
      {
        type: "number",
        key: "treemapRadius",
        label: "Corner radius",
        min: 0,
        max: 24,
        step: 1,
        visibleWhen: TILED,
      },
      {
        type: "number",
        key: "treemapStrokeWidth",
        label: "Outline width",
        min: 0.5,
        max: 4,
        step: 0.25,
        visibleWhen: { key: "treemapFill", equals: "outline" },
      },
    ],
    true
  ),
];

export const treemapGroupsControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Groups",
    [
      { type: "boolean", key: "treemapGroupLabels", label: "Names" },
      {
        type: "select",
        key: "treemapGroupOutline",
        label: "Outline",
        options: AUTO_OPTIONS,
      },
      {
        type: "select",
        key: "treemapGroupBackground",
        label: "Background",
        options: AUTO_OPTIONS,
      },
      {
        type: "number",
        key: "treemapGroupSmoothing",
        label: "Smoothing",
        min: 0,
        max: 48,
        step: 1,
        visibleWhen: BUBBLES,
      },
    ],
    true
  ),
];

export const treemapContoursControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Contours",
    [
      {
        type: "number",
        key: "treemapContourLines",
        label: "Lines",
        min: 1,
        max: 14,
        step: 1,
      },
      {
        type: "select",
        key: "treemapContourBy",
        label: "Lines by",
        options: [
          { value: "value", label: "Value" },
          { value: "size", label: "Size" },
        ],
      },
    ],
    true
  ),
];

export const treemapLabelsControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Labels",
    [
      { type: "boolean", key: "treemapShowValue", label: "Values" },
      {
        type: "number",
        key: "treemapLabelMinSize",
        label: "Smallest size",
        min: 8,
        max: 16,
        step: 1,
        unit: "px",
      },
      {
        type: "number",
        key: "treemapLabelMaxSize",
        label: "Largest size",
        min: 10,
        max: 36,
        step: 1,
        unit: "px",
      },
    ],
    true
  ),
];

export const treemapBreadcrumbControlGroups: StudioControlGroup[] = [
  barCollapsibleGroup(
    "Breadcrumb",
    [{ type: "boolean", key: "treemapBreadcrumbValue", label: "Total" }],
    true
  ),
];

/* ---- State to props ------------------------------------------------------ */

const hiddenGroup = (state: StudioUrlState, index: number) =>
  !isStudioComponentVisible(state, `treemap.group.${index}`);

export function treemapStudioDataset(state: StudioUrlState) {
  return TREEMAP_DATASETS[state.treemapDataset];
}

/** Top-level nodes: one layer each in the components panel. */
export function treemapStudioGroups(state: StudioUrlState): TreemapNode[] {
  return treemapStudioDataset(state).data.children ?? [];
}

/**
 * The tree with hidden groups emptied and picked colours applied. An emptied
 * group keeps its place, so the others keep their colours.
 */
export function getTreemapStudioData(
  state: StudioUrlState,
  seed = 0
): TreemapNode {
  const data = scrambleTreemapData(treemapStudioDataset(state).data, seed);
  return {
    ...data,
    children: data.children?.map((group, index) => {
      if (hiddenGroup(state, index)) {
        return { name: group.name, value: 0 };
      }
      const color =
        state.treemapColorBy === "group" &&
        getSeriesColorOverride(state, index);
      return color ? { ...group, color } : group;
    }),
  };
}

export function treemapStudioColorOptions(
  state: StudioUrlState
): TreemapColorOptions {
  const accent =
    state.treemapColorBy === "value" ? getSeriesColorOverride(state, 0) : "";
  return {
    colorBy: state.treemapColorBy,
    colors: accent ? [accent] : undefined,
    fade: state.treemapFade,
  };
}

export function treemapStudioLegendItems(state: StudioUrlState, seed = 0) {
  return treemapLegendItems(
    getTreemapStudioData(state, seed),
    treemapStudioColorOptions(state)
  );
}

/** Patterns picked per group; the rest keep the chart's own. */
export function treemapStudioPatterns(
  state: StudioUrlState
): PatternPresetId[] | undefined {
  const picked = parsePipeField(state.seriesPatterns).map(parsePatternPresetId);
  if (!picked.some((pattern) => pattern !== "none")) {
    return;
  }
  return treemapStudioGroups(state).map((_, index) => {
    const own = picked[index];
    return own && own !== "none"
      ? own
      : (defaultTreemapPatterns[index % defaultTreemapPatterns.length] ??
          "diagonal-up");
  });
}

const AUTO = { auto: undefined, show: true, hide: false } as const;

export function treemapGroupPropsFromState(state: StudioUrlState) {
  return {
    labels: state.treemapGroupLabels,
    outline: AUTO[state.treemapGroupOutline],
    background: AUTO[state.treemapGroupBackground],
    smoothing: state.treemapGroupSmoothing,
  };
}

/** Delay between the first and last cell, before the Motion panel's scale. */
const STAGGER_MS = 260;

export function treemapChartPropsFromState(state: StudioUrlState) {
  const { formatOptions, prefix, suffix } = treemapStudioDataset(state);
  return {
    layout: state.treemapLayout,
    boundary: state.treemapBoundary,
    boundaryRadius: state.treemapBoundaryRadius,
    sort: state.treemapSort,
    levels: state.treemapLevels,
    gap: state.treemapGap,
    groupGap: state.treemapGroupGap,
    groupPadding:
      state.treemapLayout === "bubbles"
        ? state.treemapBubblePadding
        : state.treemapGroupPadding,
    ...treemapStudioColorOptions(state),
    formatOptions,
    prefix,
    suffix,
    enter: state.treemapEnter,
    animationDuration: studioAnimationDurationMs(state),
    animationEasing: studioAnimationEasingCss(motionSliceFromState(state)),
    stagger: Math.round(STAGGER_MS * state.motionStaggerScale),
  } satisfies Partial<TreemapChartProps>;
}

/* ---- Codegen ------------------------------------------------------------- */

type PropValue = string | number | boolean | undefined;

/** ` name="value"` unless it is the component's default. */
function prop(name: string, value: PropValue, fallback?: PropValue): string {
  if (value === undefined || value === fallback) {
    return "";
  }
  if (value === true) {
    return ` ${name}`;
  }
  return typeof value === "string"
    ? ` ${name}=${JSON.stringify(value)}`
    : ` ${name}={${value}}`;
}

function objectProp(name: string, value: object | undefined): string {
  return value ? ` ${name}={${JSON.stringify(value)}}` : "";
}

function treemapLayers(state: StudioUrlState) {
  const tiled = state.treemapLayout !== "bubbles";
  const groups = treemapGroupPropsFromState(state);
  const code: Record<string, string> = {
    breadcrumb: `<TreemapBreadcrumb${prop("showValue", state.treemapBreadcrumbValue, true)} />`,
    groups: `<TreemapGroups${prop("labels", groups.labels, true)}${prop("outline", groups.outline)}${prop("background", groups.background)}${tiled ? "" : prop("smoothing", groups.smoothing, 16)} />`,
    cells: `<TreemapCells${prop("fill", state.treemapFill, "solid")}${prop("radius", state.treemapRadius, 6)}${prop("strokeWidth", state.treemapStrokeWidth, 1.25)}${state.treemapFill === "pattern" ? objectProp("patterns", treemapStudioPatterns(state)) : ""} />`,
    contours: `<TreemapContours${prop("lines", state.treemapContourLines, 6)}${prop("by", state.treemapContourBy, "value")} />`,
    labels: `<TreemapLabels${prop("showValue", state.treemapShowValue, true)}${prop("minSize", state.treemapLabelMinSize, 11)}${prop("maxSize", state.treemapLabelMaxSize, 17)} />`,
    tooltip: "<TreemapTooltip />",
  };
  return Object.entries(code).flatMap(([id, jsx]) =>
    isStudioComponentVisible(state, `treemap.${id}`) ? [jsx] : []
  );
}

const COMPONENT_NAME = /^<(\w+)/;

export function treemapCodegen(state: StudioUrlState) {
  const props = treemapChartPropsFromState(state);
  const convex = props.layout === "convex";
  const attributes = [
    prop("layout", props.layout, "squared"),
    convex ? prop("boundary", props.boundary, "rectangle") : "",
    convex ? prop("boundaryRadius", props.boundaryRadius, 16) : "",
    prop("sort", props.sort, true),
    prop("levels", props.levels, 0),
    prop("gap", props.gap, 3),
    prop("groupGap", props.groupGap, 10),
    prop(
      "groupPadding",
      props.groupPadding,
      props.layout === "bubbles" ? 8 : 0
    ),
    prop("colorBy", props.colorBy, "group"),
    objectProp("colors", props.colors),
    prop("fade", props.fade, 0.5),
    objectProp("formatOptions", props.formatOptions),
    prop("prefix", props.prefix),
    prop("suffix", props.suffix),
    prop("enter", props.enter, "unfold"),
    prop("animationDuration", props.animationDuration, 800),
    prop("animationEasing", props.animationEasing),
    prop("stagger", props.stagger, STAGGER_MS),
  ]
    .filter(Boolean)
    .map((attribute) => `\n ${attribute}`)
    .join("");
  const layers = treemapLayers(state);
  const names = [
    "TreemapChart",
    ...layers.map((jsx) => COMPONENT_NAME.exec(jsx)?.[1]),
  ];
  return {
    code: `import { ${names.join(", ")} } from "@bklitui/ui/charts";

<TreemapChart
  data={data}${attributes}
>
${layers.map((jsx) => `  ${jsx}`).join("\n")}
</TreemapChart>`,
    data: `const data = ${JSON.stringify(getTreemapStudioData(state), null, 2)};`,
  };
}
