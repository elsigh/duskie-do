import { NextResponse, type NextRequest } from "next/server";
import { getScentMailCatalog } from "@/lib/scent-mail";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const origin = new URL(request.url).origin;

  return NextResponse.json(getScentMailCatalog(origin), {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
