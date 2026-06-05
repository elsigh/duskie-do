import { NextResponse, type NextRequest } from "next/server";
import { getScentMailInbox } from "@/lib/scent-mail";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const origin = new URL(request.url).origin;

  return NextResponse.json(getScentMailInbox(origin), {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
