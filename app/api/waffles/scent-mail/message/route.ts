import { withX402 } from "@x402/next";
import { NextResponse, type NextRequest } from "next/server";
import {
  createScentMailResourceServer,
  getScentMailMessage,
  getScentMailRouteConfig,
} from "@/lib/scent-mail";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function handler(request: NextRequest) {
  const message = getScentMailMessage(
    request.nextUrl.searchParams.get("id"),
    request.nextUrl.searchParams.get("reader"),
  );

  return NextResponse.json(message, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export const GET = withX402(
  handler,
  getScentMailRouteConfig(),
  createScentMailResourceServer(),
);
