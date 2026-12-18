import { NextResponse } from "next/server";
import { getFreshness } from "@/lib/db/store";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!rateLimit(`meta:${clientKey(req)}`, 60).ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  try {
    return NextResponse.json(await getFreshness(), { headers: { "Cache-Control": "private, max-age=30" } });
  } catch {
    return NextResponse.json({ error: "Unavailable" }, { status: 500 });
  }
}
