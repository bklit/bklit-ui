import {
  parseAsBoolean,
  parseAsFloat,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";
import { VIOLIN_DEFAULTS } from "./violin-chart-spec";
import { VIOLIN_DATASETS } from "./violin-datasets";

const D = VIOLIN_DEFAULTS;
const INK = ["auto", "foreground", "muted", "background"] as const;

/** Every violin key except the pattern, whose parser lives with the others. */
export const violinSearchParams = {
  violinDataset: parseAsStringLiteral(
    VIOLIN_DATASETS.map((d) => d.id)
  ).withDefault(D.violinDataset),
  violinLayout: parseAsStringLiteral([
    "full",
    "half",
    "split",
    "raincloud",
    "grouped",
  ]).withDefault(D.violinLayout),
  violinForm: parseAsStringLiteral(["violin", "box"]).withDefault(D.violinForm),
  violinMirror: parseAsBoolean.withDefault(D.violinMirror),
  violinGap: parseAsFloat.withDefault(D.violinGap),
  violinFitAxis: parseAsBoolean.withDefault(D.violinFitAxis),
  violinBandwidth: parseAsStringLiteral(["silverman", "scott"]).withDefault(
    "silverman"
  ),
  violinAdjust: parseAsFloat.withDefault(D.violinAdjust),
  violinKernel: parseAsStringLiteral(["gaussian", "epanechnikov"]).withDefault(
    D.violinKernel
  ),
  violinCut: parseAsFloat.withDefault(D.violinCut),
  violinScale: parseAsStringLiteral(["width", "area", "count"]).withDefault(
    D.violinScale
  ),
  violinResolution: parseAsFloat.withDefault(D.violinResolution),
  violinMinSamples: parseAsFloat.withDefault(D.violinMinSamples),
  violinBounded: parseAsBoolean.withDefault(D.violinBounded),
  violinWhisker: parseAsStringLiteral(["iqr", "minmax"]).withDefault(
    D.violinWhisker
  ),
  violinFill: parseAsString.withDefault(D.violinFill),
  violinCompareFill: parseAsString.withDefault(D.violinCompareFill),
  violinRowColors: parseAsBoolean.withDefault(D.violinRowColors),
  violinFillOpacity: parseAsFloat.withDefault(D.violinFillOpacity),
  violinStroke: parseAsStringLiteral(INK).withDefault(D.violinStroke),
  violinStrokeWidth: parseAsFloat.withDefault(D.violinStrokeWidth),
  violinQuartiles: parseAsBoolean.withDefault(D.violinQuartiles),
  violinMedianDot: parseAsBoolean.withDefault(D.violinMedianDot),
  violinMarkColor: parseAsStringLiteral(INK).withDefault(D.violinMarkColor),
  violinSparseDots: parseAsBoolean.withDefault(D.violinSparseDots),
  violinGroupGap: parseAsFloat.withDefault(D.violinGroupGap),
  violinFadedOpacity: parseAsFloat.withDefault(D.violinFadedOpacity),
  violinAnimationType: parseAsStringLiteral([
    "swell",
    "draw",
    "bloom",
    "fade",
  ]).withDefault(D.violinAnimationType),
  violinAnimate: parseAsBoolean.withDefault(D.violinAnimate),
  violinMorph: parseAsFloat.withDefault(D.violinMorph),
  violinBoxFill: parseAsStringLiteral(INK).withDefault(D.violinBoxFill),
  violinBoxWidth: parseAsFloat.withDefault(D.violinBoxWidth),
  violinBoxMedian: parseAsStringLiteral(["tick", "dot"]).withDefault(
    D.violinBoxMedian
  ),
  violinBoxOutlined: parseAsBoolean.withDefault(D.violinBoxOutlined),
  violinBoxOutliers: parseAsBoolean.withDefault(D.violinBoxOutliers),
  violinWhiskerColor: parseAsStringLiteral(INK).withDefault(
    D.violinWhiskerColor
  ),
  violinPointStyle: parseAsStringLiteral(["points", "sticks"]).withDefault(
    D.violinPointStyle
  ),
  violinPointColor: parseAsStringLiteral(INK).withDefault(D.violinPointColor),
  violinPointRadius: parseAsFloat.withDefault(D.violinPointRadius),
  violinPointOpacity: parseAsFloat.withDefault(D.violinPointOpacity),
  violinCrossSection: parseAsBoolean.withDefault(D.violinCrossSection),
  violinCategoryPill: parseAsBoolean.withDefault(D.violinCategoryPill),
  violinStats: parseAsStringLiteral(["default", "all", "median"]).withDefault(
    D.violinStats
  ),
};
