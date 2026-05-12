import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

// Edge-compatible middleware — NO Node.js modules (no fs, no better-sqlite3)
// Only uses jose for JWT verification which runs fine in Edge Runtime

const SECRET = new TextEncoder().encode(
  process.env.AUTH_SECRET || "change-me-to-a-32-char-secret-key!!"
);

const COOKIE_NAME = "vdr_session";

const PUBLIC_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/invite/accept",
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/logout",
  "/api/invitations/accept",
];

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // Always allow static files and Next internals
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const isPublicRoute = PUBLIC_ROUTES.some((r) => pathname.startsWith(r));

  // Read session cookie
  const token = request.cookies.get(COOKIE_NAME)?.value;

  let isAuthenticated = false;
  if (token) {
    try {
      await jwtVerify(token, SECRET);
      isAuthenticated = true;
    } catch {
      isAuthenticated = false;
    }
  }

  // Redirect unauthenticated users to login
  if (!isAuthenticated && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  // Redirect authenticated users away from auth pages
  if (isAuthenticated && isPublicRoute && !pathname.startsWith("/api") && pathname !== "/invite/accept") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
