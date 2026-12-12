const PUBLIC_EXACT_ROUTES = new Set(["/", "/login", "/register", "/demo"]);
const PUBLIC_PREFIXES = ["/demo/", "/auth/", "/api/demo", "/api/auth"];

export function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_EXACT_ROUTES.has(pathname)) {
    return true;
  }

  return PUBLIC_PREFIXES.some(
    (prefix) =>
      pathname === prefix ||
      pathname.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`),
  );
}

export function isLoginRoute(pathname: string): boolean {
  return pathname === "/login" || pathname === "/register";
}

export function isApiRoute(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}
