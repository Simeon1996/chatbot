import type { Identity } from "./identity";

export function buildUpstreamUrl(backendUrl: string, path: string[], search: string): string {
  const base = backendUrl.replace(/\/$/, "");
  return `${base}/${path.join("/")}${search}`;
}

export function buildUpstreamHeaders(identity: Identity): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "X-Tenant-Id": identity.tenantId,
    "X-User-Id": identity.userId,
  };
}

export function isJsonResponse(upstream: Response): boolean {
  const contentType = upstream.headers.get("content-type") ?? "";
  return contentType.includes("application/json") || contentType.includes("+json");
}

export function passthroughHeaders(upstream: Response): Headers {
  const headers = new Headers();
  for (const name of ["content-type", "content-length", "content-disposition", "cache-control"]) {
    const value = upstream.headers.get(name);
    if (value) {
      headers.set(name, value);
    }
  }
  return headers;
}

export async function normalizeUpstream(
  upstream: Response,
): Promise<{ status: number; body: unknown }> {
  const text = await upstream.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (upstream.ok) {
    return { status: upstream.status, body: data };
  }
  let detail: unknown = upstream.statusText;
  if (data && typeof data === "object" && "detail" in data) {
    detail = (data as { detail: unknown }).detail;
  } else if (typeof data === "string" && data) {
    detail = data;
  }
  const error = typeof detail === "string" ? detail : JSON.stringify(detail);
  return { status: upstream.status, body: { error } };
}
