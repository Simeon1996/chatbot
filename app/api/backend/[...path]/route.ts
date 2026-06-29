import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_TENANT, DEFAULT_USER, TENANT_COOKIE, USER_COOKIE } from "@/lib/identity";
import {
  buildUpstreamHeaders,
  buildUpstreamUrl,
  isJsonResponse,
  normalizeUpstream,
  passthroughHeaders,
} from "@/lib/proxy";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

async function forward(req: NextRequest, path: string[]): Promise<NextResponse> {
  const store = await cookies();
  const identity = {
    tenantId: store.get(TENANT_COOKIE)?.value || DEFAULT_TENANT,
    userId: store.get(USER_COOKIE)?.value || DEFAULT_USER,
  };
  const url = buildUpstreamUrl(BACKEND_URL, path, req.nextUrl.search);
  const init: RequestInit = { method: req.method, headers: buildUpstreamHeaders(identity) };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.text();
  }
  let upstream: Response;
  try {
    upstream = await fetch(url, init);
  } catch {
    return NextResponse.json({ error: "Backend unreachable" }, { status: 502 });
  }
  if (upstream.ok && !isJsonResponse(upstream)) {
    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: passthroughHeaders(upstream),
    });
  }
  const { status, body } = await normalizeUpstream(upstream);
  return NextResponse.json(body, { status });
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(req, (await ctx.params).path);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(req, (await ctx.params).path);
}
