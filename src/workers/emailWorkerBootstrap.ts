import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

void import("./emailWorker").catch((error) => {
  console.error("Unable to load email worker", error);
  process.exitCode = 1;
});
