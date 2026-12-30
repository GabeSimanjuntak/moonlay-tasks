type ValidationItem = { loc: (string | number)[]; msg: string };

/** A failed request, with messages that can be shown to the user. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Validation messages by field name. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function toApiError(status: number, body: unknown): ApiError {
  const detail = (body as { detail?: string | ValidationItem[] } | null)?.detail;
  if (typeof detail === "string") {
    return new ApiError(status, detail);
  }
  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {};
    for (const { loc, msg } of detail) {
      fields[String(loc.at(-1))] ??= msg.replace(/^Value error, /, "");
    }
    return new ApiError(status, "Check the highlighted fields", fields);
  }
  return new ApiError(status, "Something went wrong. Try again.");
}

async function request<T>(url: string, method: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "No connection. Check your network and try again.");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw toApiError(response.status, data);
  }
  return data as T;
}

/** Calls the backend through the Next.js server, which adds the access token. */
export const api = {
  get: <T>(path: string) => request<T>(`/api/backend${path}`, "GET"),
  post: <T>(path: string, body: unknown) => request<T>(`/api/backend${path}`, "POST", body),
  put: <T>(path: string, body: unknown) => request<T>(`/api/backend${path}`, "PUT", body),
  patch: <T>(path: string, body: unknown) => request<T>(`/api/backend${path}`, "PATCH", body),
  delete: (path: string) => request<null>(`/api/backend${path}`, "DELETE"),
};

export const session = {
  start: (credentials: { email: string; password: string }) =>
    request<null>("/api/session", "POST", credentials),
  end: () => request<null>("/api/session", "DELETE"),
};
