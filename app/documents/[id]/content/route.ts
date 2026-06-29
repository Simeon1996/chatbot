import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return NextResponse.redirect(
    new URL(`/api/backend/documents/${encodeURIComponent(id)}/content`, req.url),
  );
}
