import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/database/db";
import { getCacheRedis } from "@/integrations/core/redis";
import { runCheck, summarizeHealth } from "@/lib/health/checks";

// Every call must check the live dependencies, never a cached answer
export const dynamic = "force-dynamic";

/**
 * Public liveness + dependency check, used by scripts/deploy.sh to decide
 * whether a release stays live. Reports only ok/down per dependency: this
 * route is reachable by anyone, so no hosts or error messages.
 */
export async function GET() {
  const [mongo, redis] = await Promise.all([
    runCheck(checkDatabaseHealth, 3000),
    process.env.REDIS_URL
      ? runCheck(async () => (await getCacheRedis().ping()) === "PONG", 2000)
      : Promise.resolve("not_configured" as const),
  ]);

  const { httpStatus, body } = summarizeHealth({ mongo, redis });
  if (httpStatus !== 200) {
    console.error("[health] dependency down:", body.checks);
  }
  return NextResponse.json(
    { ...body, timestamp: new Date().toISOString(), uptime: process.uptime() },
    { status: httpStatus, headers: { "Cache-Control": "no-store" } },
  );
}
