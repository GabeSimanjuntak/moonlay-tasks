import { type NextRequest, NextResponse } from "next/server";

import { callBackend, SESSION_COOKIE, setSessionCookie } from "@/server/backend";

/** Log in. The token goes into a cookie and is never part of the response. */
export async function POST(request: NextRequest) {
  const response = await callBackend("/auth/login", {
    method: "POST",
    body: await request.text(),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    return NextResponse.json(data, { status: response.status });
  }
  const result = new NextResponse(null, { status: 204 });
  setSessionCookie(result, data.access_token, data.expires_in);
  return result;
}

/** Log out. */
export async function DELETE() {
  const result = new NextResponse(null, { status: 204 });
  result.cookies.delete(SESSION_COOKIE);
  return result;
}
