type IntegrationLogContext = Record<
  string,
  string | number | boolean | null | undefined
>;

export function integrationErrorContext(error: unknown): IntegrationLogContext {
  return {
    error_name: error instanceof Error ? error.name : "UnknownError",
    error_message: error instanceof Error ? error.message : String(error),
  };
}

export function integrationLog(
  event: string,
  context: IntegrationLogContext = {},
  level: "info" | "warn" | "error" = "info",
) {
  const entry = JSON.stringify({
    timestamp: new Date().toISOString(),
    event,
    ...context,
  });
  const message = `[commerce-integrations] ${entry}`;
  if (level === "error") console.error(message);
  else if (level === "warn") console.warn(message);
  else console.info(message);
}
