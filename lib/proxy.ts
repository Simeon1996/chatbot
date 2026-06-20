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

export async function normalizeUpstream(
  upstream: Response,
): Promise<{ status: number; body: unknown }> {
  const text = await upstream.text();
  const data = text ? JSON.parse(text) : null;
  if (upstream.ok) {
    return { status: upstream.status, body: data };
  }
  let detail: unknown = upstream.statusText;
  if (data && typeof data === "object" && "detail" in data) {
    detail = (data as { detail: unknown }).detail;
  }
  const error = typeof detail === "string" ? detail : JSON.stringify(detail);
  return { status: upstream.status, body: { error } };
}
