import { NextResponse, type NextRequest } from "next/server";
import { getPortraitParlorCatalog } from "@/lib/portrait-parlor";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const origin = new URL(request.url).origin;

  return NextResponse.json(getPortraitParlorCatalog(origin), {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
