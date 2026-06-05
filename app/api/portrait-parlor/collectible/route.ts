import { HTTPFacilitatorClient } from "@x402/core/server";
import { ExactEvmScheme } from "@x402/evm/exact/server";
import { withX402, x402ResourceServer } from "@x402/next";
import { NextResponse, type NextRequest } from "next/server";
import {
  createPortraitPurchase,
  getPortraitParlorRouteConfig,
  getPortraitParlorServerConfig,
  normalizeCollectibleRequest,
} from "@/lib/portrait-parlor";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const portraitConfig = getPortraitParlorServerConfig();

const facilitatorClient = new HTTPFacilitatorClient({
  url: portraitConfig.facilitatorUrl,
});

const resourceServer = new x402ResourceServer(facilitatorClient).register(
  portraitConfig.network,
  new ExactEvmScheme(),
);

async function handler(request: NextRequest) {
  const portraitRequest = normalizeCollectibleRequest(request.nextUrl.searchParams);

  return NextResponse.json(createPortraitPurchase("collectible", portraitRequest), {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export const GET = withX402(
  handler,
  getPortraitParlorRouteConfig("collectible"),
  resourceServer,
);
