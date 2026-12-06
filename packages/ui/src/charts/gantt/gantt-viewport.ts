/**
 * Viewport math for free-form zooming (pointer / brush / scrollToDate).
 * Unit-agnostic: ranges are plain numbers (ms, or day offsets).
 */

export interface GanttRange {
  start: number;
  end: number;
}

/**
 * Zoom `range` to `span`, keeping `anchor` at the same fraction of the width.
 * An anchor outside the range is clamped to the nearest edge.
 */
export function ganttZoomRange(
  range: GanttRange,
  span: number,
  anchor: number
): GanttRange {
  const width = range.end - range.start;
  const f =
    width > 0 ? Math.min(1, Math.max(0, (anchor - range.start) / width)) : 0;
  const pinned = range.start + f * width;
  const start = pinned - f * span;
  return { start, end: start + span };
}

/** Zoom anchor: today when visible, else the pointer, else the centre. */
export function ganttZoomAnchor(
  range: GanttRange,
  { today, pointer }: { today?: number; pointer?: number } = {}
): number {
  if (today !== undefined && today >= range.start && today <= range.end) {
    return today;
  }
  if (pointer !== undefined) {
    return pointer;
  }
  return (range.start + range.end) / 2;
}
