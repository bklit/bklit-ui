import type { Feature } from "geojson";
import type { ReactNode } from "react";
import { forEachChartChild } from "./chart-child-passthrough";
import {
  type ChartDescription,
  type ChartText,
  describeRows,
  listOf,
  plural,
} from "./chart-description";

/** The parts of a map's tooltip that say what the map shows. */
interface RegionReader {
  formatValue?: (value: number) => string;
  getFeatureName?: (feature: Feature, index: number) => string;
  getFeatureValue?: (feature: Feature, index: number) => number | undefined;
  valueLabel?: string;
}

export interface Region {
  featureIndex: number;
  name: string;
  value?: number;
}

/**
 * A map's shapes carry no values: only its tooltip knows how to read them. So
 * the description reads them through the tooltip's own props.
 */
export function readRegions(
  features: readonly Feature[],
  children: ReactNode,
  tooltipName: string
): { reader: RegionReader; regions: Region[] } {
  let reader: RegionReader = {};
  forEachChartChild(children, (child) => {
    const type = child.type as { displayName?: string };
    if (type.displayName === tooltipName) {
      reader = child.props as RegionReader;
    }
  });
  const all = features.map(
    (feature, featureIndex): Region => ({
      featureIndex,
      name:
        reader.getFeatureName?.(feature, featureIndex) ??
        String(feature.properties?.name ?? `Region ${featureIndex + 1}`),
      value: reader.getFeatureValue?.(feature, featureIndex),
    })
  );
  const valued = all.filter(({ value }) => value !== undefined);
  return {
    reader,
    regions:
      valued.length > 0
        ? valued.sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
        : all.sort((a, b) => a.name.localeCompare(b.name, "en-US")),
  };
}

export function describeRegions(
  kind: string,
  { reader, regions }: ReturnType<typeof readRegions>,
  text: ChartText
): ChartDescription {
  const {
    formatValue,
    maxRows,
    rowLabel = "Region",
    valueLabel = reader.valueLabel ?? "Value",
  } = text;
  const format = (value = 0) => formatValue(value);
  const hasValues = regions[0]?.value !== undefined;
  const named = ({ name, value }: Region) => `${name} ${format(value)}`;
  const title = hasValues ? `${kind} of ${valueLabel.toLowerCase()}` : kind;
  const last = regions.at(-1);
  let summary = `${kind} of ${plural(regions.length, "region")}.`;
  if (regions.length === 0) {
    summary = `${kind} with no data.`;
  } else if (hasValues && last) {
    summary = `${title} by ${rowLabel.toLowerCase()}, ${plural(regions.length, "region")} with data. Highest: ${listOf(regions.slice(0, 3).map(named))}. Lowest: ${named(last)}.`;
  }
  return describeRows({
    title,
    rowLabel,
    columns: hasValues ? [{ key: "value", label: valueLabel }] : [],
    rows: regions.map(({ name, value }) => ({
      header: name,
      cells: hasValues ? [format(value)] : [],
    })),
    summary,
    noun: "regions",
    maxRows,
  });
}
