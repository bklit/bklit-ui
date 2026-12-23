import {
  sortDescending,
  sumValues,
  type TreemapDatum,
} from "./layout/hierarchy";

export type DatasetId =
  | "budget"
  | "bundle"
  | "sectors"
  | "skewed"
  | "flat"
  | "deep"
  | "population";

export interface Dataset {
  id: DatasetId;
  label: string;
  note: string;
  data: TreemapDatum;
  format: (value: number) => string;
}

type Row = readonly [name: string, value: number];

const group = (name: string, rows: readonly Row[]): TreemapDatum => ({
  name,
  children: rows.map(([leaf, value]) => ({ name: leaf, value })),
});

const trim = (value: number, digits: number) =>
  value.toLocaleString("en-US", { maximumFractionDigits: digits });

const millions = (prefix: string) => (value: number) =>
  value >= 1000
    ? `${prefix}${trim(value / 1000, value >= 10_000 ? 1 : 2)}B`
    : `${prefix}${trim(value, value >= 10 ? 0 : 1)}M`;

/** Annual spend, $M. */
const BUDGET: TreemapDatum = {
  name: "Budget",
  children: [
    group("Engineering", [
      ["Platform", 14.2],
      ["Product", 12.6],
      ["Cloud hosting", 9.8],
      ["Data", 6.4],
      ["Security", 4.1],
      ["Developer tools", 2.2],
    ]),
    group("Sales", [
      ["Enterprise", 11.4],
      ["Mid-market", 7.2],
      ["Partnerships", 4.3],
      ["Sales ops", 2.9],
      ["Travel", 1.6],
    ]),
    group("Marketing", [
      ["Paid media", 7.6],
      ["Events", 4.4],
      ["Content", 3.1],
      ["Brand", 2.7],
      ["Research", 1.2],
    ]),
    group("Operations", [
      ["Support", 6.2],
      ["Facilities", 4.6],
      ["IT", 3.2],
      ["Logistics", 1.9],
    ]),
    group("People", [
      ["Benefits", 4.8],
      ["Recruiting", 2.9],
      ["Learning", 1.3],
      ["Payroll", 0.9],
    ]),
  ],
};

/** Minified size, kB. */
const BUNDLE: TreemapDatum = {
  name: "app.js",
  children: [
    group("react", [
      ["react-dom", 178],
      ["scheduler", 10],
      ["react", 9],
      ["jsx-runtime", 2.4],
    ]),
    group("charts", [
      ["shapes", 46],
      ["scales", 31],
      ["tooltip", 24],
      ["axes", 19],
      ["legend", 11],
      ["markers", 8],
    ]),
    group("app", [
      ["dashboard", 62],
      ["settings", 38],
      ["billing", 34],
      ["onboarding", 21],
      ["auth", 17],
      ["layout", 12],
    ]),
    group("motion", [
      ["animation", 41],
      ["projection", 33],
      ["gestures", 16],
      ["utils", 9],
    ]),
    group("vendor", [
      ["date-fns", 36],
      ["zod", 29],
      ["query-core", 27],
      ["floating-ui", 22],
      ["clsx", 0.9],
      ["nanoid", 1.3],
    ]),
  ],
};

/** Rounded market capitalisation, $B. Illustrative, not live data. */
const SECTORS: TreemapDatum = {
  name: "Market",
  children: [
    group("Technology", [
      ["Nvidia", 4300],
      ["Microsoft", 3700],
      ["Apple", 3600],
      ["Broadcom", 1500],
      ["Oracle", 620],
      ["Palantir", 390],
      ["AMD", 330],
      ["Cisco", 280],
      ["Salesforce", 230],
      ["IBM", 260],
      ["Intuit", 180],
      ["Adobe", 150],
    ]),
    group("Communication", [
      ["Alphabet", 2900],
      ["Meta", 1700],
      ["Netflix", 490],
      ["T-Mobile", 260],
      ["Disney", 200],
      ["AT&T", 190],
      ["Verizon", 175],
    ]),
    group("Consumer", [
      ["Amazon", 2400],
      ["Tesla", 1300],
      ["Walmart", 820],
      ["Costco", 410],
      ["Home Depot", 390],
      ["Procter & Gamble", 350],
      ["Coca-Cola", 300],
      ["McDonald's", 215],
      ["PepsiCo", 200],
      ["Nike", 95],
    ]),
    group("Financials", [
      ["Berkshire Hathaway", 1060],
      ["JPMorgan", 850],
      ["Visa", 660],
      ["Mastercard", 510],
      ["Bank of America", 380],
      ["Wells Fargo", 270],
      ["Goldman Sachs", 240],
      ["Morgan Stanley", 250],
      ["BlackRock", 170],
    ]),
    group("Health care", [
      ["Eli Lilly", 730],
      ["Johnson & Johnson", 440],
      ["AbbVie", 390],
      ["UnitedHealth", 310],
      ["Merck", 220],
      ["Abbott", 225],
      ["Thermo Fisher", 190],
      ["Pfizer", 140],
    ]),
    group("Industrials", [
      ["GE Aerospace", 310],
      ["Caterpillar", 220],
      ["RTX", 215],
      ["Boeing", 165],
      ["Honeywell", 135],
      ["Union Pacific", 130],
      ["Deere", 125],
    ]),
    group("Energy", [
      ["ExxonMobil", 480],
      ["Chevron", 310],
      ["ConocoPhillips", 115],
      ["Williams", 72],
    ]),
    group("Utilities", [
      ["NextEra", 155],
      ["Constellation", 110],
      ["Southern", 102],
      ["Duke", 96],
    ]),
  ],
};

/** Table sizes, GB. One table holds most of the data. */
const SKEWED: TreemapDatum = {
  name: "Database",
  children: [
    group("Analytics", [
      ["events", 1840],
      ["sessions", 96],
      ["page_views", 74],
      ["funnels", 11],
    ]),
    group("Product", [
      ["files", 142],
      ["comments", 38],
      ["projects", 17],
      ["users", 9],
      ["teams", 2.4],
    ]),
    group("Billing", [
      ["invoices", 31],
      ["usage", 24],
      ["plans", 1.1],
    ]),
    group("System", [
      ["audit_log", 58],
      ["jobs", 13],
      ["migrations", 0.8],
    ]),
  ],
};

/** World electricity generation by source, TWh, rounded. */
const FLAT: TreemapDatum = group("Electricity", [
  ["Coal", 10_600],
  ["Gas", 6750],
  ["Hydro", 4420],
  ["Nuclear", 2780],
  ["Wind", 2490],
  ["Solar", 2130],
  ["Bioenergy", 700],
  ["Oil", 780],
  ["Geothermal", 90],
]);

/** Disk usage, GB, up to four levels down. */
const DEEP: TreemapDatum = {
  name: "Disk",
  children: [
    {
      name: "Users",
      children: [
        {
          name: "Projects",
          children: [
            group("bklit", [
              ["node_modules", 18],
              [".next", 11],
              ["src", 3.2],
              [".git", 6.5],
            ]),
            group("clients", [
              ["archive", 14],
              ["footage", 27],
              ["exports", 8],
            ]),
            { name: "sandbox", value: 7 },
          ],
        },
        {
          name: "Library",
          children: [
            group("Caches", [
              ["Browser", 12],
              ["Xcode", 21],
              ["pnpm", 9],
            ]),
            { name: "Containers", value: 16 },
            { name: "Fonts", value: 2.6 },
          ],
        },
        group("Media", [
          ["Photos", 84],
          ["Films", 46],
          ["Music", 22],
        ]),
      ],
    },
    {
      name: "Applications",
      children: [
        group("Creative", [
          ["Final Cut", 13],
          ["Logic", 19],
          ["Figma", 2.1],
        ]),
        { name: "Xcode", value: 34 },
        { name: "Games", value: 41 },
        { name: "Docker", value: 23 },
      ],
    },
    group("System", [
      ["Frameworks", 14],
      ["Preboot", 7],
      ["Swap", 8],
    ]),
  ],
};

/** Millions of people by country, rounded; about 150 leaves. */
const POPULATION_ROWS: Record<string, string> = {
  Asia: "India 1451,China 1419,Indonesia 283,Pakistan 251,Bangladesh 174,Japan 124,Philippines 116,Vietnam 101,Iran 92,Türkiye 87,Thailand 72,Myanmar 54,South Korea 52,Iraq 46,Afghanistan 43,Yemen 41,Uzbekistan 36,Malaysia 36,Saudi Arabia 34,Nepal 30,North Korea 26,Syria 25,Sri Lanka 23,Taiwan 23,Kazakhstan 21,Cambodia 18,Jordan 12,UAE 11,Tajikistan 11,Azerbaijan 10,Israel 9.4,Laos 7.8,Turkmenistan 7.5,Kyrgyzstan 7.2,Singapore 5.8,Lebanon 5.8,Palestine 5.5,Oman 5.3,Kuwait 4.9,Georgia 3.8,Mongolia 3.5,Qatar 3,Armenia 3",
  Africa:
    "Nigeria 233,Ethiopia 132,Egypt 117,DR Congo 109,Tanzania 69,South Africa 64,Kenya 56,Sudan 50,Uganda 50,Algeria 47,Morocco 38,Angola 38,Ghana 34,Mozambique 35,Madagascar 32,Ivory Coast 32,Cameroon 29,Niger 27,Mali 24,Burkina Faso 24,Malawi 22,Zambia 21,Chad 20,Somalia 19,Senegal 18,Zimbabwe 17,Guinea 15,Benin 14,Rwanda 14,Burundi 14,Tunisia 12,South Sudan 12,Togo 9.5,Sierra Leone 8.6,Libya 7.4,Congo 6.3,Liberia 5.6,CAR 5.3,Mauritania 5.2,Eritrea 3.5,Namibia 3,Gambia 2.8,Gabon 2.5,Botswana 2.5,Lesotho 2.3",
  Europe:
    "Russia 145,Germany 85,United Kingdom 69,France 67,Italy 59,Spain 48,Poland 39,Ukraine 38,Romania 19,Netherlands 18,Belgium 12,Czechia 11,Sweden 11,Portugal 10,Greece 10,Hungary 9.7,Austria 9.1,Belarus 9.1,Switzerland 8.9,Serbia 6.7,Bulgaria 6.8,Denmark 6,Finland 5.6,Norway 5.6,Slovakia 5.5,Ireland 5.3,Croatia 3.9,Bosnia 3.2,Moldova 3,Lithuania 2.9,Albania 2.8,Slovenia 2.1",
  "North America":
    "United States 345,Mexico 131,Canada 40,Guatemala 18,Haiti 12,Dominican Rep. 11,Cuba 11,Honduras 11,Nicaragua 6.9,El Salvador 6.3,Costa Rica 5.1,Panama 4.5,Jamaica 2.8,Puerto Rico 3.2",
  "South America":
    "Brazil 212,Colombia 53,Argentina 46,Peru 34,Venezuela 28,Chile 20,Ecuador 18,Bolivia 12,Paraguay 6.9,Uruguay 3.4",
  Oceania: "Australia 27,Papua New Guinea 11,New Zealand 5.2",
};

const LAST_SPACE = /\s(?=[\d.]+$)/;

const POPULATION: TreemapDatum = {
  name: "World",
  children: Object.entries(POPULATION_ROWS).map(([region, rows]) =>
    group(
      region,
      rows.split(",").map((row): Row => {
        const [name = "", value = "0"] = row.split(LAST_SPACE);
        return [name, Number(value)];
      })
    )
  ),
};

const gigabytes = (value: number) =>
  value >= 1000 ? `${trim(value / 1000, 2)} TB` : `${trim(value, 1)} GB`;

const DEFINITIONS: Dataset[] = [
  {
    id: "budget",
    label: "Budget",
    note: "Annual spend by department",
    data: BUDGET,
    format: millions("$"),
  },
  {
    id: "bundle",
    label: "Bundle size",
    note: "Minified kilobytes by package",
    data: BUNDLE,
    format: (value) => `${trim(value, 1)} kB`,
  },
  {
    id: "sectors",
    label: "Market sectors",
    note: "Rounded market cap, illustrative",
    data: SECTORS,
    format: (value) =>
      value >= 1000 ? `$${trim(value / 1000, 2)}T` : `$${trim(value, 0)}B`,
  },
  {
    id: "skewed",
    label: "Very skewed",
    note: "Database tables, one of them holds most of it",
    data: SKEWED,
    format: gigabytes,
  },
  {
    id: "flat",
    label: "Flat",
    note: "Electricity by source, a single level",
    data: FLAT,
    format: (value) => `${trim(value, 0)} TWh`,
  },
  {
    id: "deep",
    label: "Deep",
    note: "Disk usage, up to four levels",
    data: DEEP,
    format: gigabytes,
  },
  {
    id: "population",
    label: "147 leaves",
    note: "Population by country",
    data: POPULATION,
    format: millions(""),
  },
];

/** Every dataset, largest first at each level. */
export const DATASETS: readonly Dataset[] = DEFINITIONS.map((dataset) => ({
  ...dataset,
  data: sortDescending(dataset.data),
}));

export function datasetById(id: DatasetId): Dataset {
  return (
    DATASETS.find((dataset) => dataset.id === id) ?? (DATASETS[0] as Dataset)
  );
}

/** Park-Miller: small, seeded, the same on the server and in the browser. */
function random(seed: number) {
  let state = seed % 2_147_483_647;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

/**
 * Same tree, new values. The order of the original data is kept, so cells keep
 * their neighbours and a data change morphs instead of reshuffling. Seed 0
 * returns the data untouched.
 */
export function withSeed(datum: TreemapDatum, seed: number): TreemapDatum {
  if (seed === 0) {
    return datum;
  }
  const next = random(seed * 7919 + 17);
  const visit = (node: TreemapDatum): TreemapDatum => {
    if (node.children) {
      return { ...node, children: node.children.map(visit) };
    }
    const factor = 0.45 + next() * 1.3;
    const value = sumValues(node) * factor;
    return { ...node, value: Number(value.toPrecision(3)) };
  };
  return visit(datum);
}
