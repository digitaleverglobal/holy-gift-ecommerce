import { loadEnvConfig } from "@next/env";

// A standalone worker does not receive Next.js environment loading automatically.
loadEnvConfig(process.cwd());

void import("./integrationWorker").catch((error) => {
  console.error("Unable to load the integration worker", error);
  process.exitCode = 1;
});
