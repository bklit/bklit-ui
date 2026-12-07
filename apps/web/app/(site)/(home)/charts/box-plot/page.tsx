import { permanentRedirect } from "next/navigation";

/** Short alias: chart gallery slugs are `<name>-chart`. */
export default function BoxPlotChartAliasPage() {
  permanentRedirect("/charts/box-plot-chart");
}
