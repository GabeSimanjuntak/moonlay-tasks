import "server-only";

import type { NextResponse } from "next/server";

export const SESSION_COOKIE = "session";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";

type BackendRequest = { method: string; body?: string; token?: string };

/** Send a request to FastAPI. Answers 502 when the backend cannot be reached. */
export async function callBackend(
  path: string,
  { method, body, token }: BackendRequest,
): Promise<Response> {
  const headers = new Headers();
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  try {
    return await fetch(`${API_URL}/api/v1${path}`, {
      method,
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return Response.json(
      { detail: "The server cannot be reached. Check that the API is running." },
      { status: 502 },
    );
  }
}

/** Keep the token in a cookie that JavaScript in the browser cannot read. */
export function setSessionCookie(response: NextResponse, token: string, maxAge: number): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}
