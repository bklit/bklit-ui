/**
 * Largest-Triangle-Three-Buckets downsampling for time-series SVG paths.
 * Keeps first/last points and picks visually significant points per bucket.
 */
export function decimateTimeSeries<T extends Record<string, unknown>>(
  data: T[],
  maxPoints: number,
  valueKeys: string[] = []
): T[] {
  const len = data.length;
  if (maxPoints >= len || maxPoints < 3) {
    return data;
  }

  const keys = valueKeys.length ? valueKeys : [undefined];
  const keep = new Uint8Array(len);
  keep[0] = 1;
  keep[len - 1] = 1;

  // Keep both sides of every gap, even if that exceeds the drawing budget.
  // A missing row alone would still let the gap widen to the next sample.
  for (const key of valueKeys) {
    let defined = Number.isFinite(data[0]?.[key]);
    for (let i = 1; i < len; i++) {
      const next = Number.isFinite(data[i]?.[key]);
      if (defined !== next) {
        keep[i - 1] = 1;
        keep[i] = 1;
      }
      defined = next;
    }
  }

  const bucketStart = (i: number) =>
    1 + Math.floor((i * (len - 2)) / (maxPoints - 2));
  let previous = 0;
  for (let i = 0; i < maxPoints - 2; i++) {
    const start = bucketStart(i);
    const end = bucketStart(i + 1);
    const nextEnd = Math.min(bucketStart(i + 2), len);
    const best =
      end === start + 1
        ? start
        : selectBucketPoint(data, keys, previous, start, end, nextEnd);
    keep[best] = 1;
    previous = best;
  }
  return data.filter((_, index) => keep[index]);
}

function selectBucketPoint(
  data: Record<string, unknown>[],
  keys: (string | undefined)[],
  previous: number,
  start: number,
  end: number,
  nextEnd: number
): number {
  let best = start;
  let maxArea = -1;

  // Compare triangle areas, not averaged values: opposing moves must
  // not cancel each other out. All series still share one sampled row.
  for (const key of keys) {
    const previousY = seriesValue(data[previous], key);
    let sumX = 0;
    let sumY = 0;
    let count = 0;
    for (let j = end; j < nextEnd; j++) {
      const y = seriesValue(data[j], key);
      if (Number.isFinite(y)) {
        sumX += j;
        sumY += y;
        count++;
      }
    }
    const avgX = count ? sumX / count : end;
    const nextY = count ? sumY / count : 0;
    // After a gap there is no previous value: measure from the next average.
    const ay = Number.isFinite(previousY) ? previousY : nextY;
    const avgY = count ? nextY : ay;
    for (let j = start; j < end; j++) {
      const y = seriesValue(data[j], key);
      const area = Math.abs(
        (previous - avgX) * (y - ay) - (previous - j) * (avgY - ay)
      );
      if (area > maxArea) {
        maxArea = area;
        best = j;
      }
    }
  }
  return best;
}

function seriesValue(
  row: Record<string, unknown> | undefined,
  key: string | undefined
): number {
  if (!row) {
    return Number.NaN;
  }
  const value =
    key === undefined ? Object.values(row).find(Number.isFinite) : row[key];
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : Number.NaN;
}

/** ~1.5 points per pixel — enough for crisp curves without over-drawing. */
export function maxRenderPointsForWidth(innerWidth: number): number {
  return Math.max(64, Math.ceil(innerWidth * 1.5));
}

/** Bucket OHLC rows into fewer candles while preserving high/low extremes. */
export function decimateOhlcData<T extends Record<string, unknown>>(
  data: T[],
  maxPoints: number
): T[] {
  const len = data.length;
  if (maxPoints >= len || maxPoints < 2) {
    return data;
  }

  const bucketSize = len / maxPoints;
  const sampled: T[] = [];

  for (let i = 0; i < maxPoints; i++) {
    const start = Math.floor(i * bucketSize);
    const end = Math.min(len, Math.floor((i + 1) * bucketSize));
    if (start >= end) {
      continue;
    }

    const bucket = data.slice(start, end);
    const first = bucket[0] as T;
    const last = bucket.at(-1) as T;

    let high = Number.NEGATIVE_INFINITY;
    let low = Number.POSITIVE_INFINITY;
    for (const row of bucket) {
      const rowHigh = row.high;
      const rowLow = row.low;
      if (typeof rowHigh === "number" && rowHigh > high) {
        high = rowHigh;
      }
      if (typeof rowLow === "number" && rowLow < low) {
        low = rowLow;
      }
    }

    sampled.push({
      ...last,
      open: first.open,
      high: Number.isFinite(high) ? high : last.high,
      low: Number.isFinite(low) ? low : last.low,
      close: last.close,
    } as T);
  }

  return sampled;
}

/**
 * Time of the first source row in each `decimateOhlcData` bucket.
 *
 * Bucketed rows carry their bucket's *last* timestamp (so a bisector on it
 * still finds the bucket for any source row). Pair each with this start time
 * to centre the widened candle on the span it actually covers. Both inputs
 * must be sorted ascending.
 */
export function ohlcBucketStartTimes(
  sourceTimes: readonly number[],
  bucketEndTimes: readonly number[]
): number[] {
  const starts: number[] = [];
  let cursor = 0;
  for (const end of bucketEndTimes) {
    const start = sourceTimes[cursor];
    starts.push(start === undefined ? end : Math.min(start, end));
    while (
      cursor < sourceTimes.length &&
      (sourceTimes[cursor] as number) <= end
    ) {
      cursor++;
    }
  }
  return starts;
}
