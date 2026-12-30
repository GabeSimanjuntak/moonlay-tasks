import { type NextRequest, NextResponse } from "next/server";

/**
 * Send visitors to the right page based on whether a session cookie exists.
 * This is only for navigation: FastAPI checks the token on every request.
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("session");
  const isLoginPage = request.nextUrl.pathname === "/login";
  if (!hasSession && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (hasSession && isLoginPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/dashboard/:path*", "/tasks/:path*"],
};
