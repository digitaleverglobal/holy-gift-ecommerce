export type CheckState = "ok" | "down" | "not_configured";

export interface HealthChecks {
  mongo: CheckState;
  redis: CheckState;
}

/**
 * Runs one dependency check, reporting "down" if it throws, returns false, or
 * takes longer than `timeoutMs`. A hung connection attempt (MongoDB's server
 * selection waits up to 30 s) must not make the health check itself hang.
 */
export async function runCheck(
  check: () => Promise<boolean>,
  timeoutMs: number,
): Promise<CheckState> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
  });
  try {
    return (await Promise.race([check(), timeout])) ? "ok" : "down";
  } catch {
    return "down";
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Healthy only when every configured dependency answers. Deploys roll back on
 * a non-200, so a release that cannot reach MongoDB or (when configured) Redis
 * never stays live.
 */
export function summarizeHealth(checks: HealthChecks) {
  const healthy = Object.values(checks).every((state) => state !== "down");
  return {
    httpStatus: healthy ? 200 : 503,
    body: { status: healthy ? "ok" : "error", checks },
  };
}
