import type { ChartStatFlowFormat } from "./chart-stat-flow";

export interface NumberLabel {
  value: number;
  prefix: string;
  suffix: string;
  format: ChartStatFlowFormat & { useGrouping: boolean };
  /** Locale whose separators the label uses. */
  locale: string;
}

/** Text, digits with their separators, then more text. A minus may come before
 * or after a currency sign. */
const NUMBER_IN_LABEL = /^(\D*?)(-?\d(?:[\d.,'’\u00a0\u202f]*\d)?)(\D*)$/;

/** One locale per way of writing separators: 1,234.5 · 1.234,5 · 1 234,5 ·
 * 1’234.5 · 1,23,456.7 */
const LOCALES = [
  { locale: "en-US", decimal: "." },
  { locale: "de-DE", decimal: "," },
  { locale: "fr-FR", decimal: "," },
  { locale: "de-CH", decimal: "." },
  { locale: "en-IN", decimal: "." },
];

/**
 * Splits a formatted value (`"£1,240"`, `"12.5 ms"`, `"-$1.2k"`) into the
 * number and the text around it, so a rolling number can show exactly that
 * label. `null` when it can't be put back together digit for digit (two
 * numbers, leading zeros), and the label should be shown as plain text.
 */
export function parseNumberLabel(label: string): NumberLabel | null {
  const match = NUMBER_IN_LABEL.exec(label);
  if (!match) {
    return null;
  }
  const [, prefix = "", digits = "", suffix = ""] = match;
  for (const { locale, decimal } of LOCALES) {
    const [whole = "", fraction = "", ...rest] = digits.split(decimal);
    const integer = whole.replace(/[^\d-]/g, "");
    const value = Number(`${integer}.${fraction || 0}`);
    if (rest.length > 0 || Number.isNaN(value)) {
      continue;
    }
    const format = {
      minimumFractionDigits: fraction.length,
      maximumFractionDigits: fraction.length,
      useGrouping: whole !== integer,
    };
    if (new Intl.NumberFormat(locale, format).format(value) === digits) {
      return { value, prefix, suffix, format, locale };
    }
  }
  return null;
}
