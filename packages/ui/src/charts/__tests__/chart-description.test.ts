import assert from "node:assert/strict";
import test from "node:test";
import { describeBarChart } from "../bar-chart-description";
import { boxPlotData } from "../box-plot";
import {
  type ChartText,
  describeAxisChart,
  humanizeKey,
  sampleIndices,
} from "../chart-description";
import { describeFunnel } from "../funnel-description";
import { describeSchedule } from "../gantt/gantt-description";
import { normalizeGanttRows } from "../gantt/gantt-rows";
import { describeGauge } from "../gauge-description";
import { describeCalendar } from "../heatmap/heatmap-description";
import { describeHierarchy } from "../hierarchy-description";
import { describeRegions } from "../region-description";
import { describeFlow } from "../sankey/sankey-description";
import { violinData } from "../violin-data";
import { waterfallData } from "../waterfall";

const text: ChartText = {
  formatValue: String,
  maxRows: 100,
  timeZone: "UTC",
};
const revenue = [{ dataKey: "revenue" }];

test("only plotted fields reach the table, and gaps say so", () => {
  const result = describeAxisChart(
    {
      data: [
        { month: "Jan", revenue: 5, secret: "x" },
        { month: "Feb", revenue: null, secret: "y" },
        { month: "Mar", revenue: 0, secret: "z" },
      ],
      kind: "Bar chart",
      lines: revenue,
      xDataKey: "month",
    },
    text
  );
  assert.deepEqual(
    result.rows.map((row) => row.cells),
    [["5"], ["No data"], ["0"]]
  );
  assert.equal(result.title, "Bar chart of Revenue");
  assert.ok(result.summary.includes("lowest 0 (Mar), highest 5 (Jan)"));
  assert.equal(result.describePoint(1), "Feb: Revenue No data");
  assert.equal(result.note, null);
});

test("points closer than a day get a time", () => {
  const headers = (dates: Date[]) =>
    describeAxisChart(
      {
        data: dates.map((date) => ({ date, revenue: 1 })),
        kind: "Line chart",
        lines: revenue,
        xDataKey: "date",
      },
      text
    ).rows.map(({ header }) => header);
  assert.deepEqual(
    headers([new Date("2026-01-05T09:00Z"), new Date("2026-01-05T10:00Z")]),
    ["Jan 5, 2026, 09:00", "Jan 5, 2026, 10:00"]
  );
  assert.deepEqual(headers([new Date("2026-01-05"), new Date("2026-01-06")]), [
    "Jan 5, 2026",
    "Jan 6, 2026",
  ]);
});

test("sampling keeps both ends and the extremes within the limit", () => {
  const data = Array.from({ length: 5000 }, (_, index) => ({ v: index % 90 }));
  data[1234] = { v: -7 };
  data[4321] = { v: 999 };
  const picked = sampleIndices(data, ["v"], 100);
  assert.equal(picked.length, 100);
  for (const index of [0, 1234, 4321, 4999]) {
    assert.ok(picked.includes(index), `missing ${index}`);
  }
});

test("a chart without data says so", () => {
  const result = describeAxisChart(
    { data: [], kind: "Bar chart", lines: revenue, xDataKey: "month" },
    text
  );
  assert.equal(result.summary, "Bar chart with no data.");
  assert.equal(result.pointCount, 0);
});

test("humanizeKey spells out data keys", () => {
  assert.equal(humanizeKey("mobileUsers"), "Mobile users");
  assert.equal(humanizeKey("net_revenue"), "Net revenue");
});

const bars = (
  data: Record<string, unknown>[],
  dataKey: string,
  extra: Partial<ChartText> = {}
) =>
  describeBarChart(
    {
      data,
      lines: [{ dataKey, stroke: "", strokeWidth: 0 }],
      xDataKey: "name",
    },
    { ...text, ...extra }
  );

test("a waterfall gives signed changes and calls totals totals", () => {
  const { rows, summary } = bars(
    waterfallData([
      { name: "Start", value: 10, total: true },
      { name: "Up", value: 4 },
      { name: "Down", value: -6 },
    ]),
    "waterfallEnd"
  );
  assert.deepEqual(
    rows.map(({ cells }) => cells),
    [
      ["Total", "10"],
      ["+4", "14"],
      ["-6", "8"],
    ]
  );
  assert.ok(summary.includes("Largest decrease, Down -6."));
});

const SAMPLES = [
  { name: "A", values: [1, 2, 3, 4, 5, 60] },
  { name: "Empty", values: [] },
];

test("a box plot lists its outliers, and empty groups have no numbers", () => {
  const { rows, summary } = bars(boxPlotData(SAMPLES), "boxQ3");
  assert.equal(rows[0]?.cells.at(-2), "60");
  assert.equal(rows[1]?.cells[0], "No data");
  assert.ok(summary.startsWith("Box plot of 2 groups. Highest median, A 3.5."));
  assert.ok(!summary.includes("NaN"));
});

test("split violins get a row each, reaching the furthest sample", () => {
  const { rows } = bars(
    violinData([{ name: "A", before: [1, 2, 3, 4, 90], after: [5, 6, 7] }], {
      valuesKey: ["before", "after"],
    }),
    "beforeViolinHigh"
  );
  assert.deepEqual(
    rows.map(({ cells, header }) => [header, cells[4]]),
    [["A, Before", "90"]]
  );
});

test("sankey rows keep the largest links in their original order", () => {
  const result = describeFlow(
    {
      nodes: [{ name: "A" }, { name: "B" }, { name: "C" }],
      links: [
        { source: 0, target: 1, value: 5 },
        { source: 0, target: 2, value: 1 },
        { source: 1, target: 2, value: 9 },
      ],
    },
    { ...text, maxRows: 2, valueLabel: "Visitors" }
  );
  assert.deepEqual(
    result.rows.map((row) => row.index),
    [0, 2]
  );
  assert.equal(result.note, "Showing the largest 2 of 3 links.");
  assert.ok(result.summary.includes("B to C: 9 visitors"));
});

test("a funnel names its biggest relative drop, not its biggest number", () => {
  const { rows, summary } = describeFunnel(
    [
      { label: "Visits", value: 1000 },
      { label: "Cart", value: 600 },
      { label: "Paid", value: 60 },
    ],
    text
  );
  assert.ok(summary.includes("Biggest drop, Cart to Paid: 90% lost."));
  assert.deepEqual(rows[2]?.cells, ["60", "6%", "10%"]);
});

test("a gauge names its zone, or gives the zone's range", () => {
  const zones = [
    { from: 0, to: 60, label: "Healthy" },
    { from: 60, to: 100 },
  ];
  const read = (value: number) =>
    describeGauge({ formatted: `${value}%`, value, zones }, text).summary;
  assert.equal(read(20), "Gauge showing value 20%, in the healthy zone.");
  assert.equal(read(73), "Gauge showing value 73%, in the 60 to 100 zone.");
});

test("a tree adds up its parents and keeps the largest nodes when cut", () => {
  const { note, rows } = describeHierarchy(
    "Treemap",
    {
      name: "All",
      children: [
        { name: "A", children: [{ name: "A1", value: 5 }] },
        { name: "B", value: 1 },
        { name: "C", value: 9 },
      ],
    },
    { ...text, maxRows: 3 }
  );
  assert.deepEqual(
    rows.map(({ cells, header }) => [header, ...cells]),
    [
      ["A", "All", "5", "33.3%"],
      ["A1", "A", "5", "100%"],
      ["C", "All", "9", "60%"],
    ]
  );
  assert.equal(note, "Showing the largest 3 of 4 nodes.");
});

test("a map without values still lists its regions", () => {
  const regions = [
    { featureIndex: 1, name: "France" },
    { featureIndex: 0, name: "Spain" },
  ];
  const result = describeRegions("Map", { reader: {}, regions }, text);
  assert.equal(result.summary, "Map of 2 regions.");
  assert.equal(result.columns.length, 0);
  assert.equal(result.describePoint(0), "France");
});

test("a calendar has a row per week but steps through days", () => {
  const weeks = [4, 11].map((sunday) =>
    Array.from({ length: 7 }, (_, offset) => ({
      count: offset,
      date: new Date(Date.UTC(2026, 0, sunday + offset)),
    }))
  );
  const result = describeCalendar(weeks, { ...text, valueLabel: "Commits" });
  assert.equal(result.rows.length, 2);
  assert.equal(result.pointCount, 14);
  assert.equal(result.columns[0]?.label, "Sun");
  assert.equal(result.describePoint(8), "Mon, Jan 12, 2026: Commits 1");
});

test("a schedule says when something has no end date", () => {
  const rows = normalizeGanttRows([
    { id: "a", name: "Support", start: new Date(Date.UTC(2026, 0, 5)) },
  ]);
  const {
    columns,
    rows: described,
    summary,
  } = describeSchedule(rows, {}, text);
  assert.deepEqual(described[0]?.cells, ["Jan 5, 2026", "No end date"]);
  assert.equal(columns.length, 2);
  assert.ok(summary.endsWith("1 with no end date."));
});
