import { after, NextResponse } from "next/server";

import { parseCliAddReport } from "@/lib/cli-add-report";
import { trackCliAdd } from "@/lib/registry-analytics";

/** `@bklit/add` reports what it added here (see packages/add/src/report.js). */
export async function POST(request: Request) {
  const report = parseCliAddReport(await request.json().catch(() => null));
  if (!report) {
    return NextResponse.json({ error: "Invalid report" }, { status: 400 });
  }
  const { headers } = request;
  after(() => trackCliAdd(headers, report.items, report.version));
  return new NextResponse(null, { status: 204 });
}
