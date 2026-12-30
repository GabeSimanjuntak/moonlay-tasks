import { type NextRequest, NextResponse } from "next/server";

import { callBackend, SESSION_COOKIE } from "@/server/backend";

// Login is left out on purpose: its response holds the token, which must not reach the browser.
const ALLOWED_PATHS = /^(auth\/me|users|tasks(\/\d+(\/status)?)?|dashboard\/summary|chat)$/;

// The assistant waits for a language model, which can take longer than a query.
const CHAT_TIMEOUT_MS = 60_000;

/** Forward a request from the browser to FastAPI and add the access token. */
async function forward(request: NextRequest, context: RouteContext<"/api/backend/[...path]">) {
  const path = (await context.params).path.join("/");
  if (!ALLOWED_PATHS.test(path)) {
    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ detail: "Log in to continue" }, { status: 401 });
  }

  const hasBody = request.method !== "GET" && request.method !== "DELETE";
  const response = await callBackend(`/${path}${request.nextUrl.search}`, {
    method: request.method,
    body: hasBody ? await request.text() : undefined,
    token,
    timeoutMs: path === "chat" ? CHAT_TIMEOUT_MS : undefined,
  });

  const result = new NextResponse(response.status === 204 ? null : await response.text(), {
    status: response.status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
  if (response.status === 401) {
    result.cookies.delete(SESSION_COOKIE);
  }
  return result;
}

export { forward as DELETE, forward as GET, forward as PATCH, forward as POST, forward as PUT };
