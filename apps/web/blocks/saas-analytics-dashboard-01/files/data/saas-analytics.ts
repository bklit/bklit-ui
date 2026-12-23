export type SaasPlan = "starter" | "team" | "business";

export type SaasPlanCounts = Record<SaasPlan, number>;

export interface SaasMonth {
  /** Short month name, used on the chart axes. */
  month: string;
  /** Trial signups during the month. */
  signups: SaasPlanCounts;
  /** Signups that finished onboarding. */
  onboarded: number;
  /** Signups that reached the activation event. */
  activated: number;
  /** Signups that started paying. */
  newCustomers: number;
  /** Paying customers at the end of the month. */
  customers: SaasPlanCounts;
  /** Subscription revenue for the same month a year earlier, in USD. */
  previousRevenue: number;
}

export interface SaasAnalyticsData {
  year: number;
  /** Monthly price per customer, in USD. Revenue is customers x price. */
  planPrices: SaasPlanCounts;
  /** One entry per month, January first. */
  months: readonly SaasMonth[];
}

/** Sample data. Replace it with your own, or pass `data` to the dashboard. */
export const saasAnalytics: SaasAnalyticsData = {
  year: 2025,
  planPrices: { starter: 29, team: 99, business: 299 },
  months: [
    {
      month: "Jan",
      signups: { starter: 436, team: 239, business: 80 },
      onboarded: 574,
      activated: 350,
      newCustomers: 93,
      customers: { starter: 884, team: 401, business: 84 },
      previousRevenue: 46_602,
    },
    {
      month: "Feb",
      signups: { starter: 456, team: 238, business: 94 },
      onboarded: 601,
      activated: 373,
      newCustomers: 55,
      customers: { starter: 900, team: 405, business: 91 },
      previousRevenue: 49_651,
    },
    {
      month: "Mar",
      signups: { starter: 500, team: 270, business: 93 },
      onboarded: 666,
      activated: 414,
      newCustomers: 89,
      customers: { starter: 939, team: 421, business: 97 },
      previousRevenue: 52_331,
    },
    {
      month: "Apr",
      signups: { starter: 522, team: 282, business: 117 },
      onboarded: 711,
      activated: 450,
      newCustomers: 100,
      customers: { starter: 971, team: 452, business: 105 },
      previousRevenue: 55_370,
    },
    {
      month: "May",
      signups: { starter: 515, team: 283, business: 121 },
      onboarded: 711,
      activated: 447,
      newCustomers: 58,
      customers: { starter: 986, team: 463, business: 107 },
      previousRevenue: 61_034,
    },
    {
      month: "Jun",
      signups: { starter: 538, team: 298, business: 123 },
      onboarded: 751,
      activated: 472,
      newCustomers: 93,
      customers: { starter: 1019, team: 487, business: 113 },
      previousRevenue: 64_103,
    },
    {
      month: "Jul",
      signups: { starter: 579, team: 328, business: 120 },
      onboarded: 817,
      activated: 522,
      newCustomers: 93,
      customers: { starter: 1056, team: 508, business: 118 },
      previousRevenue: 67_120,
    },
    {
      month: "Aug",
      signups: { starter: 591, team: 323, business: 157 },
      onboarded: 854,
      activated: 552,
      newCustomers: 98,
      customers: { starter: 1094, team: 533, business: 122 },
      previousRevenue: 69_029,
    },
    {
      month: "Sep",
      signups: { starter: 635, team: 348, business: 167 },
      onboarded: 921,
      activated: 587,
      newCustomers: 81,
      customers: { starter: 1128, team: 540, business: 131 },
      previousRevenue: 74_219,
    },
    {
      month: "Oct",
      signups: { starter: 646, team: 380, business: 168 },
      onboarded: 951,
      activated: 623,
      newCustomers: 113,
      customers: { starter: 1170, team: 576, business: 135 },
      previousRevenue: 77_774,
    },
    {
      month: "Nov",
      signups: { starter: 650, team: 374, business: 200 },
      onboarded: 986,
      activated: 653,
      newCustomers: 82,
      customers: { starter: 1191, team: 597, business: 143 },
      previousRevenue: 80_027,
    },
    {
      month: "Dec",
      signups: { starter: 663, team: 393, business: 194 },
      onboarded: 1007,
      activated: 665,
      newCustomers: 101,
      customers: { starter: 1240, team: 612, business: 148 },
      previousRevenue: 86_457,
    },
  ],
};
