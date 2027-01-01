export function parseDatabaseUrl(value: unknown): URL {
  try {
    if (typeof value !== "string") throw new Error();
    const url = new URL(value);
    if (
      url.protocol !== "mysql:" ||
      !url.hostname ||
      !url.username ||
      !/^\/[a-zA-Z0-9_]+$/.test(url.pathname) ||
      url.search ||
      url.hash
    ) {
      throw new Error();
    }
    // Validate percent encoding without ever echoing credentials.
    decodeURIComponent(url.username);
    decodeURIComponent(url.password);
    return url;
  } catch {
    throw new Error(
      "Database configuration requires a mysql:// URL with a user, host, and database name; query parameters are unsupported.",
    );
  }
}
