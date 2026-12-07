"use client";

import { ChartCallout } from "@bklitui/ui/charts";
import { StudioVisibleLayer } from "@/components/charts/studio-chart-shell";
import { studioDeadlineDate } from "@/components/charts/studio-date-highlight-layers";
import type { StudioUrlState } from "@/lib/studio-parsers";

/**
 * `<ChartCallout>` on the row nearest `calloutPosition`, snapped to the
 * primary series. Render after the series so the marker sits on top.
 */
export function studioCalloutLayer(
  state: StudioUrlState,
  chartPrefix: string,
  data: readonly Record<string, unknown>[],
  dataKey: string | undefined
) {
  const date = studioDeadlineDate(
    { ...state, deadlinePosition: state.calloutPosition },
    data
  );
  if (!(date && dataKey)) {
    return null;
  }
  return (
    <StudioVisibleLayer
      componentId={`${chartPrefix}.callout`}
      key={`${chartPrefix}.callout`}
      state={state}
    >
      <ChartCallout
        color={state.calloutColor}
        dataKey={dataKey}
        direction={state.calloutDirection}
        filled={state.calloutFilled}
        label={state.calloutLabel}
        length={state.calloutLength}
        marker={state.calloutMarker}
        shelf={state.calloutShelf}
        x={date}
      />
    </StudioVisibleLayer>
  );
}
