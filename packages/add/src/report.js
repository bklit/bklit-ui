const REPORT_URL = "https://bklit.com/api/cli/add";
const TIMEOUT_MS = 2000;

function optedOut(env) {
  return [env.DO_NOT_TRACK, env.BKLIT_TELEMETRY_DISABLED].some(
    (value) => value && value !== "0" && value !== "false"
  );
}

/**
 * Tell bklit.com which items were added, so we know which charts people use.
 * Sends the item names and our version, nothing about the project. Never fails
 * or prints: the charts are already in place.
 */
export async function reportAdd(
  items,
  version,
  { env = process.env, send = fetch } = {}
) {
  if (optedOut(env)) {
    return;
  }
  try {
    await send(REPORT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, version }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // Offline or blocked.
  }
}
