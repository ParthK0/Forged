import { NextRequest, NextResponse } from "next/server";
import { isValidSession } from "@/lib/auth-session";

// Rate limiting in-memory storage
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const authAttemptMap = new Map<string, { count: number; resetTime: number }>();

function isRateLimited(ip: string, limit = 120, windowMs = 60 * 1000): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    return false;
  }

  record.count += 1;
  return record.count > limit;
}

function isAuthRateLimited(ip: string, limit = 5, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const record = authAttemptMap.get(ip);

  if (!record || now > record.resetTime) {
    authAttemptMap.set(ip, { count: 1, resetTime: now + windowMs });
    return false;
  }

  record.count += 1;
  return record.count > limit;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Skip static assets, favicon, and Next.js internals
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

  // Strict brute force rate limit for Auth POST endpoint
  if (pathname === "/api/auth" && req.method === "POST") {
    if (isAuthRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many failed login attempts. Try again in 15 minutes." },
        { status: 429 }
      );
    }
  }

  // General rate limit check for API routes
  if (pathname.startsWith("/api/")) {
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many requests. Rate limit exceeded." },
        { status: 429 }
      );
    }

    // CSRF Protection for mutating API requests
    if (["POST", "PUT", "DELETE", "PATCH"].includes(req.method)) {
      const origin = req.headers.get("origin");
      const host = req.headers.get("host");
      if (origin && host) {
        try {
          const originHost = new URL(origin).host;
          if (originHost !== host) {
            return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
          }
        } catch {
          return NextResponse.json({ error: "Invalid origin header" }, { status: 403 });
        }
      }
    }
  }

  // Auth session check
  const session = req.cookies.get("forged_session");
  const isSkipAuth = process.env.SKIP_AUTH === "true";
  const isAuthenticated = isSkipAuth || isValidSession(session?.value);

  // If already authenticated and visiting /login, redirect to main page /
  if (isAuthenticated && pathname === "/login") {
    const homeUrl = new URL("/", req.url);
    return NextResponse.redirect(homeUrl);
  }

  // Allow login page and auth API endpoint for unauthenticated users
  if (pathname === "/login" || pathname === "/api/auth") {
    return NextResponse.next();
  }

  // Gate unauthenticated requests
  if (!isAuthenticated) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Unauthorized access. PIN required." },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
