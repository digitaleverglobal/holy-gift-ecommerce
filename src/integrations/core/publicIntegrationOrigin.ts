import "server-only";

const PUBLIC_ORIGIN_ENV = "INTEGRATION_PUBLIC_BASE_URL";

export function getPublicIntegrationOrigin(): string {
  const configured =
    process.env[PUBLIC_ORIGIN_ENV]?.trim() ||
    process.env.NEXT_PUBLIC_BASE_URL?.trim();

  if (!configured) {
    throw new Error(
      `${PUBLIC_ORIGIN_ENV} is not configured. Set it to the public HTTPS origin that connected commerce platforms can reach.`,
    );
  }

  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    throw new Error(`${PUBLIC_ORIGIN_ENV} must be a valid absolute URL`);
  }

  if (url.protocol !== "https:") {
    throw new Error(
      `${PUBLIC_ORIGIN_ENV} must use public HTTPS. For local development, point it to an HTTPS tunnel such as ngrok.`,
    );
  }
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.pathname !== "/" && url.pathname !== "")
  ) {
    throw new Error(
      `${PUBLIC_ORIGIN_ENV} must contain only an HTTPS origin (for example, https://commerce.example.com)`,
    );
  }

  return url.origin;
}
