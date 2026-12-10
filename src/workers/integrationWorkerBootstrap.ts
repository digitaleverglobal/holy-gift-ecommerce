import { loadEnvConfig } from "@next/env";

// A standalone worker does not receive Next.js environment loading automatically.
loadEnvConfig(process.cwd());

void Promise.all([
  import("./integrationWorker"),
  import("./emailWorker"),
  import("./steadfastStatusSyncWorker"),
]).catch((error) => {
  console.error("Unable to load background workers", error);
  process.exitCode = 1;
});
