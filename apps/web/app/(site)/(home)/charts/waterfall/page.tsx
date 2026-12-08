import { permanentRedirect } from "next/navigation";

/** Short alias: chart gallery slugs are `<name>-chart`. */
export default function WaterfallChartAliasPage() {
  permanentRedirect("/charts/waterfall-chart");
}
