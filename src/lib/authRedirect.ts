// Helpers for "return to last page" auth flow.
// Protected pages that bounce unauthenticated users to /patient-auth or
// /provider-auth should append the current path as a `redirect` query param
// using `withRedirect`. Auth pages then read that param via `getRedirectTarget`
// and send the user back there after successful sign-in.

const SAFE_PREFIX = "/";

export function withRedirect(authPath: string, currentPath: string): string {
  if (!currentPath || !currentPath.startsWith(SAFE_PREFIX)) return authPath;
  // Don't redirect back to auth pages themselves.
  if (
    currentPath.startsWith("/patient-auth") ||
    currentPath.startsWith("/provider-auth") ||
    currentPath.startsWith("/auth") ||
    currentPath.startsWith("/reset-password")
  ) {
    return authPath;
  }
  const sep = authPath.includes("?") ? "&" : "?";
  return `${authPath}${sep}redirect=${encodeURIComponent(currentPath)}`;
}

export function getRedirectTarget(
  searchParams: URLSearchParams,
  fallback: string
): string {
  const target = searchParams.get("redirect");
  if (!target) return fallback;
  // Only allow same-origin internal paths.
  if (!target.startsWith("/") || target.startsWith("//")) return fallback;
  return target;
}
