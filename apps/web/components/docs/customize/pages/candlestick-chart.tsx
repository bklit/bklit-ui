import { CHART_COLOR_OPTIONS } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { CandlestickChartCustomizeControls } from "./candlestick-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { CandlestickChartCustomizePreview } from "./candlestick-chart.client";

const POSITIVE = "var(--chart-positive)";
const NEGATIVE = "var(--chart-negative)";

/** Candle colours: the built-in default first, then theme colours. */
function candleOptions(defaultValue: string, defaultColor: string) {
  return [
    { value: defaultValue, label: "Default", colors: [defaultColor] },
    ...CHART_COLOR_OPTIONS.filter((o) => o.value !== defaultColor),
  ];
}

const gradientOff = [{ key: "candleUseGradient", truthy: true }];

export function CandlestickChartCustomize() {
  return (
    <CandlestickChartCustomizeControls
      controls={studioControls("candlestick-chart", [
        {
          type: "color",
          key: "positiveFill",
          label: "Up colour",
          options: candleOptions("url(#candlestick-positive)", POSITIVE),
          disabledWhen: gradientOff,
        },
        {
          type: "color",
          key: "negativeFill",
          label: "Down colour",
          options: candleOptions("url(#candlestick-negative)", NEGATIVE),
          disabledWhen: gradientOff,
        },
        { studio: "candleUseGradient", componentId: "chart" },
        { studio: "candleGap", componentId: "chart" },
        { studio: "candleInsideStrokeWidth", componentId: "chart" },
        {
          studio: "candleShowHoverFade",
          componentId: "chart",
          label: "Dim others on hover",
        },
        {
          studio: "candleFadedOpacity",
          componentId: "chart",
          label: "Dimmed opacity",
          visibleWhen: [{ key: "candleShowHoverFade", truthy: true }],
        },
        { studio: "gridHorizontal", label: "Horizontal grid" },
        { studio: "gridVertical", label: "Vertical grid" },
        { studio: "showTooltipDatePill", label: "X-axis pill" },
        { studio: "showCrosshair", label: "Crosshair" },
        { studio: "candleShowDots", label: "Hover dots" },
        {
          type: "toggle",
          key: "yDomainTween",
          label: "Smooth data updates",
        },
        {
          type: "slider",
          key: "yDomainTweenDuration",
          label: "Update duration",
          min: 100,
          max: 1500,
          step: 50,
          suffix: "ms",
          visibleWhen: [{ key: "yDomainTween", truthy: true }],
        },
        {
          type: "slider",
          key: "animationDuration",
          label: "Duration",
          min: 200,
          max: 3000,
          step: 50,
          suffix: "ms",
        },
      ])}
    />
  );
}
