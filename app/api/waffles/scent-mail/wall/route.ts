import { NextResponse, type NextRequest } from "next/server";
import { createWallMarker } from "@/lib/scent-mail";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const input = await request.json().catch(() => undefined);

  return NextResponse.json(createWallMarker(input), {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
