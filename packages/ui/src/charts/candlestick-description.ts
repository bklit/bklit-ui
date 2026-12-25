import {
  type ChartDescription,
  type ChartRow,
  type ChartText,
  describeSeries,
  most,
  seriesColumns,
} from "./chart-description";

const PRICES = ["open", "high", "low", "close"];

interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
}

export function describeCandles(
  data: readonly Candle[],
  xDataKey: string,
  text: ChartText
): ChartDescription {
  const { formatValue } = text;
  const rowKey = text.rowKey ?? xDataKey;
  const rows = data as unknown as readonly ChartRow[];
  return describeSeries({
    ...text,
    kind: "Candlestick chart",
    data: rows,
    rowKey,
    columns: seriesColumns(PRICES, text.names),
    details: (formatRow) => {
      const first = data[0];
      const last = data.at(-1);
      const high = most(data, (candle) => candle.high);
      const low = most(data, (candle) => -candle.low);
      if (!(first && last && high && low)) {
        return [];
      }
      const when = (candle: Candle) =>
        formatRow((candle as unknown as ChartRow)[rowKey]);
      return [
        `Opened at ${formatValue(first.open)}, closed at ${formatValue(last.close)}.`,
        `High ${formatValue(high.high)} (${when(high)}), low ${formatValue(low.low)} (${when(low)}).`,
      ];
    },
  });
}
