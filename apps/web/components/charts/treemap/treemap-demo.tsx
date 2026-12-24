"use client";

import {
  TreemapBreadcrumb,
  type TreemapBreadcrumbProps,
  TreemapCells,
  type TreemapCellsProps,
  TreemapChart,
  type TreemapChartProps,
  TreemapContours,
  type TreemapContoursProps,
  TreemapGroups,
  type TreemapGroupsProps,
  TreemapLabels,
  type TreemapLabelsProps,
  TreemapTooltip,
  type TreemapTooltipProps,
} from "@bklitui/ui/charts";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";

/** Props per part; `false` leaves the part out. */
export interface TreemapParts {
  chart: Omit<TreemapChartProps, "children">;
  breadcrumb?: TreemapBreadcrumbProps | false;
  groups?: TreemapGroupsProps | false;
  cells?: TreemapCellsProps;
  contours?: TreemapContoursProps;
  labels?: TreemapLabelsProps | false;
  tooltip?: TreemapTooltipProps | false;
}

/** A treemap drawn from the same props `treemapSource` prints. */
export function TreemapDemo({
  chart,
  breadcrumb,
  groups,
  cells,
  contours,
  labels,
  tooltip,
}: TreemapParts) {
  return (
    <TreemapChart {...chart}>
      {breadcrumb === false ? null : <TreemapBreadcrumb {...breadcrumb} />}
      {groups === false ? null : <TreemapGroups {...groups} />}
      <TreemapCells {...cells} />
      {contours ? <TreemapContours {...contours} /> : null}
      {labels === false ? null : <TreemapLabels {...labels} />}
      {tooltip === false ? null : <TreemapTooltip {...tooltip} />}
    </TreemapChart>
  );
}

/** Attributes for props that are plain values, objects or arrays. */
function attributes(props: object | undefined) {
  return Object.entries(props ?? {}).map(([name, value]) => {
    if (typeof value !== "object" || value === null) {
      return prop(name, value);
    }
    return Array.isArray(value)
      ? `${name}={${JSON.stringify(value).replaceAll(",", ", ")}}`
      : `${name}={${objectSource(value)}}`;
  });
}

function objectSource(value: object): string {
  const entries = Object.entries(value).map(
    ([key, entry]) => `${key}: ${JSON.stringify(entry)}`
  );
  return `{ ${entries.join(", ")} }`;
}

/** The parts of a treemap, one JSX line each, and the names they import. */
export function treemapPartsSource(parts: Omit<TreemapParts, "chart">) {
  const { breadcrumb, groups, cells, contours, labels, tooltip } = parts;
  const children = [
    breadcrumb !== false && jsx("TreemapBreadcrumb", attributes(breadcrumb)),
    groups !== false && jsx("TreemapGroups", attributes(groups)),
    jsx("TreemapCells", attributes(cells)),
    contours && jsx("TreemapContours", attributes(contours)),
    labels !== false && jsx("TreemapLabels", attributes(labels)),
    tooltip !== false && jsx("TreemapTooltip", attributes(tooltip)),
  ];
  return {
    children,
    names: [
      "TreemapChart",
      breadcrumb !== false && "TreemapBreadcrumb",
      groups !== false && "TreemapGroups",
      "TreemapCells",
      contours && "TreemapContours",
      labels !== false && "TreemapLabels",
      tooltip !== false && "TreemapTooltip",
    ],
  };
}

/** Just the `<TreemapChart>` element. `extra` holds attributes that are code. */
export function treemapJsx(
  { chart, ...parts }: TreemapParts,
  extra: readonly string[] = []
): string {
  const { data: _data, ...props } = chart;
  return jsx(
    "TreemapChart",
    ["data={data}", ...attributes(props), ...extra],
    treemapPartsSource(parts).children
  );
}

/** Copyable source for the same treemap. */
export function treemapSource(parts: TreemapParts): string {
  return snippet(treemapPartsSource(parts).names, treemapJsx(parts)).trimEnd();
}
