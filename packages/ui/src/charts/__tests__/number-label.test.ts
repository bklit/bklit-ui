import assert from "node:assert/strict";
import { test } from "node:test";
import { parseNumberLabel } from "../number-label";

/** What a rolling number would show for a label. */
function rebuilt(label: string): string | null {
  const parsed = parseNumberLabel(label);
  if (!parsed) {
    return null;
  }
  const { value, prefix, suffix, format, locale } = parsed;
  return `${prefix}${new Intl.NumberFormat(locale, format).format(value)}${suffix}`;
}

test("formatted values split into a number and still text", () => {
  for (const label of [
    "269 ms",
    "$1,240",
    "-$5.50",
    "£52k",
    "$1.2M",
    "87%",
    "12.50 €",
    "+3 °C",
    "-0.4",
    "1.234.567,5 €",
    "1\u202f234,5",
    "12,34,567",
  ]) {
    assert.equal(rebuilt(label), label);
  }
  assert.equal(parseNumberLabel("$1.2M")?.value, 1.2);
  assert.equal(parseNumberLabel("1.234,5 €")?.value, 1234.5);
  assert.equal(parseNumberLabel("269 ms")?.suffix, " ms");
});

test("labels that aren't one plain number stay text", () => {
  for (const label of ["1h 20m", "007", "Low", "", "10 – 20"]) {
    assert.equal(parseNumberLabel(label), null);
  }
});
