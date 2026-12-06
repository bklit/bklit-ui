"use client";

import { useCallback, useMemo } from "react";
import { chartCssVars, useChart, useChartHover } from "../chart-context";
import { detectDateKey, toValidDate } from "../date-ranges";
import { slotIndexForDay, useCategorySlots } from "../use-category-slots";
import { type ChartMarker, MarkerGroup } from "./marker-group";

export interface ChartMarkersProps {
  /** Array of markers to display */
  items: ChartMarker[];
  /** Size of each marker circle. Default: 28 */
  size?: number;
  /** Whether to show vertical guide lines. Default: true */
  showLines?: boolean;
  /** Whether to animate markers on entrance. Default: true */
  animate?: boolean;
}

// Tooltip content for markers
export interface MarkerTooltipContentProps {
  markers: ChartMarker[];
}

const MAX_TOOLTIP_MARKERS = 2;

/**
 * Date of a hovered data row. Time-series rows carry `date`; bar rows only
 * have a category, so fall back to the first date-like field.
 */
function pointDate(point: Record<string, unknown>): Date | null {
  if (point.date != null) {
    return toValidDate(point.date);
  }
  const key = detectDateKey(point);
  return key ? toValidDate(point[key]) : null;
}

function pointDayKey(point: Record<string, unknown>): string | null {
  return pointDate(point)?.toDateString() ?? null;
}

export function MarkerTooltipContent({ markers }: MarkerTooltipContentProps) {
  if (markers.length === 0) {
    return null;
  }

  const visibleMarkers = markers.slice(0, MAX_TOOLTIP_MARKERS);
  const hiddenCount = markers.length - MAX_TOOLTIP_MARKERS;

  return (
    <div className="mt-2 space-y-2 border-t pt-2">
      {visibleMarkers.map((marker) => {
        const isClickable = !!(marker.onClick || marker.href);
        return (
          <div className="flex items-start gap-2" key={marker.title}>
            <div
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: marker.color || chartCssVars.markerBackground,
                border: `1px solid ${chartCssVars.markerBorder}`,
              }}
            >
              <span
                className="text-xs"
                style={{ color: chartCssVars.markerForeground }}
              >
                {marker.icon}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              {marker.content ? (
                marker.content
              ) : (
                <>
                  <div className="flex items-center gap-1.5 truncate font-medium text-chart-tooltip-foreground text-sm">
                    {marker.title}
                    {isClickable && (
                      <span className="text-[10px] text-chart-tooltip-muted">
                        ↗
                      </span>
                    )}
                  </div>
                  {marker.description && (
                    <div className="truncate text-chart-tooltip-muted text-xs">
                      {marker.description}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
      {hiddenCount > 0 && (
        <div className="pl-7 text-chart-tooltip-muted text-xs">
          +{hiddenCount} more...
        </div>
      )}
    </div>
  );
}

/**
 * Date markers drawn above the plot. Markers sit 8px above the plot top and
 * the count badge reaches ~33px above it (at the default `size`), so keep
 * `margin.top` ≥ 36 if the chart's container clips its overflow. Chart SVGs
 * are `overflow: visible` and markers render outside the series reveal clip.
 */
export function ChartMarkers({
  items,
  size = 28,
  showLines = true,
  animate = true,
}: ChartMarkersProps) {
  const {
    xScale,
    innerHeight,
    margin,
    containerRef,
    tooltipData,
    setTooltipData,
    animationDuration,
  } = useChart();
  // Bar charts have a band scale: place each marker at the centre of the bar
  // whose date matches. Horizontal bars have no date axis along x, and plain
  // (non-date) categories match nothing, so those markers are skipped.
  const slots = useCategorySlots();
  const markerXForDate = useCallback(
    (date: Date): number | null => {
      if (!slots) {
        return xScale(date) ?? 0;
      }
      if (slots.axis !== "x") {
        return null;
      }
      const index = slotIndexForDay(slots, date);
      return index < 0 ? null : slots.slotStart(index) + slots.step / 2;
    },
    [slots, xScale]
  );

  // Hide the crosshair when hovering markers (matching original behavior)
  const handleMarkerHover = useCallback(
    (markers: ChartMarker[] | null) => {
      if (markers) {
        // Hide crosshair when hovering a marker
        setTooltipData(null);
      }
    },
    [setTooltipData]
  );

  // Group markers by date
  const markersByDate = useMemo(() => {
    const grouped = new Map<string, ChartMarker[]>();
    for (const marker of items) {
      const dateKey = marker.date.toDateString();
      const existing = grouped.get(dateKey) || [];
      grouped.set(dateKey, [...existing, marker]);
    }
    return grouped;
  }, [items]);

  // Get markers for currently hovered date
  const _activeMarkers = useMemo(() => {
    if (!tooltipData) {
      return [];
    }
    const dayKey = pointDayKey(tooltipData.point);
    return (dayKey && markersByDate.get(dayKey)) || [];
  }, [tooltipData, markersByDate]);

  // Y position for markers (above chart area)
  const markerY = -8;

  return (
    <>
      {/* SVG markers rendered in chart space */}
      {Array.from(markersByDate.entries()).map(
        ([dateKey, dateMarkers], groupIndex) => {
          const markerDate = dateMarkers[0]?.date;
          if (!markerDate) {
            return null;
          }

          const markerX = markerXForDate(markerDate);
          if (markerX == null) {
            return null;
          }
          const isActive = tooltipData
            ? pointDayKey(tooltipData.point) === dateKey
            : undefined;

          const markerDelay = animate
            ? animationDuration / 1000 + groupIndex * 0.1
            : 0;

          return (
            <MarkerGroup
              animate={animate}
              animationDelay={markerDelay}
              containerRef={containerRef}
              isActive={isActive}
              key={dateKey}
              lineHeight={innerHeight}
              marginLeft={margin.left}
              marginTop={margin.top}
              markers={dateMarkers}
              onHover={handleMarkerHover}
              showLine={showLines}
              size={size}
              x={markerX}
              y={markerY}
            />
          );
        }
      )}
    </>
  );
}

// Hook to get active markers for tooltip
export function useActiveMarkers(items: ChartMarker[]) {
  const { tooltipData } = useChartHover();

  return useMemo(() => {
    if (!tooltipData) {
      return [];
    }
    const dayKey = pointDayKey(tooltipData.point);
    return dayKey ? items.filter((m) => m.date.toDateString() === dayKey) : [];
  }, [tooltipData, items]);
}

ChartMarkers.displayName = "ChartMarkers";
// Marker for SVG component detection (renders after mouse overlay for interaction)
(ChartMarkers as { __isChartMarkers?: boolean }).__isChartMarkers = true;
MarkerTooltipContent.displayName = "MarkerTooltipContent";

export default ChartMarkers;
