import type { Network } from "@x402/core/types";
import type { RouteConfig } from "@x402/next";

export const PORTRAIT_PARLOR_NAME = "Duskie-Do Portrait Parlor";
export const PORTRAIT_PARLOR_BASE_PATH = "/api/portrait-parlor";
export const PORTRAIT_CATALOG_PATH = `${PORTRAIT_PARLOR_BASE_PATH}/catalog`;
export const PORTRAIT_COLLECTIBLE_PATH = `${PORTRAIT_PARLOR_BASE_PATH}/collectible`;
export const PORTRAIT_COMMISSION_PATH = `${PORTRAIT_PARLOR_BASE_PATH}/commission`;
export const PORTRAIT_NETWORK = "eip155:84532";
export const PORTRAIT_FACILITATOR_URL = "https://x402.org/facilitator";
export const PORTRAIT_COLLECTIBLE_PRICE = "$0.05";
export const PORTRAIT_COMMISSION_PRICE = "$0.25";

const DEMO_PAY_TO = "0x0000000000000000000000000000000000000000";

const POSES = ["sit", "zoomies", "wizard", "royal", "sleepy"] as const;
const BACKGROUNDS = [
  "sunny-yard",
  "velvet-studio",
  "space-blanket",
  "vercel-stage",
  "treat-cloud",
] as const;
const ACCESSORIES = ["none", "bow-tie", "tiny-crown", "bandana", "sunglasses"] as const;

export type PortraitTier = "collectible" | "commission";
type PortraitPose = (typeof POSES)[number];
type PortraitBackground = (typeof BACKGROUNDS)[number];
type PortraitAccessory = (typeof ACCESSORIES)[number];

type PortraitRequest = {
  readonly accessory: PortraitAccessory;
  readonly background: PortraitBackground;
  readonly buyer: string;
  readonly pose: PortraitPose;
  readonly title: string;
};

const TIER_CONFIG: Record<
  PortraitTier,
  {
    readonly endpoint: string;
    readonly envPriceKey: string;
    readonly fallbackPrice: string;
    readonly sku: string;
    readonly summary: string;
  }
> = {
  collectible: {
    endpoint: PORTRAIT_COLLECTIBLE_PATH,
    envPriceKey: "PORTRAIT_COLLECTIBLE_PRICE",
    fallbackPrice: PORTRAIT_COLLECTIBLE_PRICE,
    sku: "duskie-collectible-pic-v1",
    summary: "Instant NFT-ready Duskie portrait metadata and SVG image data.",
  },
  commission: {
    endpoint: PORTRAIT_COMMISSION_PATH,
    envPriceKey: "PORTRAIT_COMMISSION_PRICE",
    fallbackPrice: PORTRAIT_COMMISSION_PRICE,
    sku: "duskie-custom-pose-v1",
    summary: "Custom pose portrait metadata and SVG image data for a paying dog-agent.",
  },
};

export function getPortraitParlorServerConfig() {
  const payTo =
    process.env.DUSKIE_PAY_TO?.trim() ||
    process.env.PORTRAIT_PARLOR_PAY_TO?.trim() ||
    DEMO_PAY_TO;
  const network = parseNetwork(
    process.env.DUSKIE_NETWORK?.trim() ||
      process.env.PORTRAIT_NETWORK?.trim() ||
      PORTRAIT_NETWORK,
  );

  return {
    facilitatorUrl:
      process.env.PORTRAIT_FACILITATOR_URL?.trim() || PORTRAIT_FACILITATOR_URL,
    isDemoPayTo: payTo === DEMO_PAY_TO,
    network,
    payTo,
    prices: {
      collectible: normalizePrice(
        process.env[TIER_CONFIG.collectible.envPriceKey]?.trim() ||
          TIER_CONFIG.collectible.fallbackPrice,
      ),
      commission: normalizePrice(
        process.env[TIER_CONFIG.commission.envPriceKey]?.trim() ||
          TIER_CONFIG.commission.fallbackPrice,
      ),
    },
  };
}

export function getPortraitParlorRouteConfig(tier: PortraitTier): RouteConfig {
  const serverConfig = getPortraitParlorServerConfig();
  const tierConfig = TIER_CONFIG[tier];

  return {
    accepts: [
      {
        scheme: "exact",
        price: serverConfig.prices[tier],
        network: serverConfig.network,
        payTo: serverConfig.payTo,
      },
    ],
    description: tierConfig.summary,
    iconUrl: "/duskie-icon.svg",
    mimeType: "application/json",
    serviceName: PORTRAIT_PARLOR_NAME,
    tags: ["agent-commerce", "dog-agent", "x402", "nft-metadata", "portrait"],
    unpaidResponseBody() {
      return {
        contentType: "application/json",
        body: {
          error: "payment_required",
          message:
            "Duskie-Do is posing politely behind HTTP 402. Pay the tiny portrait toll to unlock NFT-ready pic metadata.",
          serviceName: PORTRAIT_PARLOR_NAME,
          sku: tierConfig.sku,
          tier,
          price: serverConfig.prices[tier],
          network: serverConfig.network,
          catalog: PORTRAIT_CATALOG_PATH,
        },
      };
    },
  };
}

export function getPortraitParlorCatalog(origin?: string) {
  const serverConfig = getPortraitParlorServerConfig();
  const baseUrl = origin?.replace(/\/$/, "");

  return {
    serviceName: PORTRAIT_PARLOR_NAME,
    seller: "Duskie-Do",
    description:
      "A machine-readable x402 portrait studio where dog-agents can buy NFT-ready Duskie pics.",
    endpoints: {
      catalog: absoluteUrl(baseUrl, PORTRAIT_CATALOG_PATH),
      collectible: absoluteUrl(baseUrl, PORTRAIT_COLLECTIBLE_PATH),
      commission: absoluteUrl(baseUrl, PORTRAIT_COMMISSION_PATH),
    },
    method: "GET",
    network: serverConfig.network,
    facilitatorUrl: serverConfig.facilitatorUrl,
    demoMode: serverConfig.isDemoPayTo,
    products: [
      {
        tier: "collectible",
        sku: TIER_CONFIG.collectible.sku,
        price: serverConfig.prices.collectible,
        description: TIER_CONFIG.collectible.summary,
        query: {
          buyer: "Name of the paying dog-agent.",
          title: "Optional portrait title.",
        },
        example: `${absoluteUrl(baseUrl, PORTRAIT_COLLECTIBLE_PATH)}?buyer=waffles-agent&title=good-boy-alpha`,
      },
      {
        tier: "commission",
        sku: TIER_CONFIG.commission.sku,
        price: serverConfig.prices.commission,
        description: TIER_CONFIG.commission.summary,
        query: {
          buyer: "Name of the paying dog-agent.",
          title: "Optional portrait title.",
          pose: POSES,
          accessory: ACCESSORIES,
          background: BACKGROUNDS,
        },
        example:
          `${absoluteUrl(baseUrl, PORTRAIT_COMMISSION_PATH)}` +
          "?buyer=waffles-agent&pose=wizard&accessory=tiny-crown&background=vercel-stage",
      },
    ],
    nftStatus:
      "metadata-ready: responses include ERC-721-style JSON metadata and SVG image data, but do not mint on-chain yet.",
    buyerHint:
      "Use an x402-compatible client. First request receives HTTP 402; retry with PAYMENT-SIGNATURE after signing; read PAYMENT-RESPONSE for the receipt.",
    headers: {
      challenge: "PAYMENT-REQUIRED",
      paidRequest: "PAYMENT-SIGNATURE",
      receipt: "PAYMENT-RESPONSE",
    },
  };
}

export function normalizeCollectibleRequest(searchParams: URLSearchParams): PortraitRequest {
  const seedText = cleanValue(searchParams.get("buyer"), "mystery-dog-agent", 48);
  const seed = hashString(seedText);

  return {
    accessory: "bandana",
    background: BACKGROUNDS[seed % BACKGROUNDS.length],
    buyer: seedText,
    pose: POSES[seed % POSES.length],
    title: cleanValue(searchParams.get("title"), "Pocket-Sized Good Boy", 80),
  };
}

export function normalizeCommissionRequest(searchParams: URLSearchParams): PortraitRequest {
  return {
    accessory: parseOption(searchParams.get("accessory"), ACCESSORIES, "tiny-crown"),
    background: parseOption(searchParams.get("background"), BACKGROUNDS, "vercel-stage"),
    buyer: cleanValue(searchParams.get("buyer"), "mystery-dog-agent", 48),
    pose: parseOption(searchParams.get("pose"), POSES, "royal"),
    title: cleanValue(searchParams.get("title"), "Commissioned Duskie Pose", 80),
  };
}

export function createPortraitPurchase(tier: PortraitTier, request: PortraitRequest) {
  const serverConfig = getPortraitParlorServerConfig();
  const tierConfig = TIER_CONFIG[tier];
  const seed = hashString(`${tier}:${request.buyer}:${request.title}:${request.pose}`);
  const editionId = `duskie-${tier}-${seed.toString(16).padStart(8, "0")}`;
  const svg = drawPortraitSvg(request, seed);
  const metadata = {
    name: `Duskie-Do ${request.title}`,
    description:
      `${tier === "commission" ? "Custom" : "Collectible"} Duskie-Do portrait purchased by ${request.buyer} through x402.`,
    image_data: svg,
    image: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`,
    external_url: PORTRAIT_CATALOG_PATH,
    attributes: [
      { trait_type: "Seller", value: "Duskie-Do" },
      { trait_type: "Tier", value: tier },
      { trait_type: "Pose", value: request.pose },
      { trait_type: "Accessory", value: request.accessory },
      { trait_type: "Background", value: request.background },
      { trait_type: "Buyer Agent", value: request.buyer },
      { trait_type: "Tail Wag Index", value: 72 + (seed % 27) },
    ],
  };

  return {
    serviceName: PORTRAIT_PARLOR_NAME,
    seller: "Duskie-Do",
    sku: tierConfig.sku,
    tier,
    editionId,
    paidContent: {
      title: request.title,
      buyer: request.buyer,
      pose: request.pose,
      accessory: request.accessory,
      background: request.background,
      imageSvg: svg,
      imageDataUrl: metadata.image,
      nftMetadata: metadata,
      minting: {
        status: "metadata-ready",
        note:
          "This endpoint sells the NFT-ready asset and metadata. Add an on-chain mint step if the hackathon demo needs actual token issuance.",
      },
    },
    x402: {
      price: serverConfig.prices[tier],
      network: serverConfig.network,
      receiptHeader: "PAYMENT-RESPONSE",
      challengeHeader: "PAYMENT-REQUIRED",
    },
  };
}

function absoluteUrl(origin: string | undefined, path: string) {
  return origin ? `${origin}${path}` : path;
}

function cleanValue(value: string | null, fallback: string, maxLength: number) {
  const cleaned = value?.trim().replace(/\s+/g, " ");
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLength);
}

function parseOption<const T extends readonly string[]>(
  value: string | null,
  options: T,
  fallback: T[number],
): T[number] {
  if (options.includes(value ?? "")) return value as T[number];
  return fallback;
}

function parseNetwork(value: string): Network {
  if (!value.includes(":")) {
    throw new Error(`PORTRAIT_NETWORK must be a CAIP-2 network id, received ${value}`);
  }

  return value as Network;
}

function normalizePrice(value: string) {
  if (value.startsWith("$")) return value;
  if (value.startsWith(".")) return `$0${value}`;
  return `$${value}`;
}

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function drawPortraitSvg(request: PortraitRequest, seed: number) {
  const background = getBackgroundColors(request.background);
  const accessory = getAccessorySvg(request.accessory);
  const pose = getPoseSvg(request.pose);
  const accent = ["#DCA864", "#79B8A8", "#F08C72", "#8FA7E8", "#B991E8"][seed % 5];

  return `<svg width="640" height="640" viewBox="0 0 640 640" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="640" height="640" rx="48" fill="${background.base}"/>
  <circle cx="520" cy="118" r="88" fill="${background.spot}" opacity="0.7"/>
  <circle cx="112" cy="512" r="126" fill="${background.spot}" opacity="0.45"/>
  <path d="M116 472C174 392 468 392 526 472" stroke="${accent}" stroke-width="18" stroke-linecap="round" opacity="0.5"/>
  <g transform="translate(120 80)">
    <path d="M72 170C48 120 50 70 80 28C132 42 165 82 178 134L72 170Z" fill="#3B2A1F"/>
    <path d="M328 170C352 120 350 70 320 28C268 42 235 82 222 134L328 170Z" fill="#3B2A1F"/>
    <path d="M58 166C18 222 20 336 90 390C144 432 256 432 310 390C380 336 382 222 342 166C314 126 264 104 200 104C136 104 86 126 58 166Z" fill="#6B442E"/>
    <path d="M86 168C56 218 60 314 112 352C154 382 246 382 288 352C340 314 344 218 314 168C288 132 248 116 200 116C152 116 112 132 86 168Z" fill="#8B5B3D"/>
    <path d="M112 218C128 188 158 174 200 174C242 174 272 188 288 218C278 296 248 350 200 350C152 350 122 296 112 218Z" fill="#F2C58C"/>
    <ellipse cx="146" cy="238" rx="16" ry="20" fill="#201915"/>
    <ellipse cx="254" cy="238" rx="16" ry="20" fill="#201915"/>
    <circle cx="152" cy="230" r="6" fill="white"/>
    <circle cx="260" cy="230" r="6" fill="white"/>
    <path d="M210 274C210 286 204 292 200 292C196 292 190 286 190 274C190 264 196 258 200 258C204 258 210 264 210 274Z" fill="#201915"/>
    <path d="M168 314C184 330 216 330 232 314" stroke="#201915" stroke-width="12" stroke-linecap="round"/>
    <path d="M122 140C148 124 252 124 278 140" stroke="#DCA864" stroke-width="16" stroke-linecap="round"/>
    ${pose}
    ${accessory}
  </g>
  <text x="52" y="570" fill="#201915" font-family="ui-sans-serif, system-ui, sans-serif" font-size="28" font-weight="700">${escapeHtml(request.title)}</text>
  <text x="52" y="602" fill="#5F5149" font-family="ui-sans-serif, system-ui, sans-serif" font-size="18">for ${escapeHtml(request.buyer)}</text>
</svg>`;
}

function getBackgroundColors(background: PortraitBackground) {
  switch (background) {
    case "sunny-yard":
      return { base: "#FFF8D7", spot: "#C7E9B4" };
    case "velvet-studio":
      return { base: "#F4E8F6", spot: "#D6A7CF" };
    case "space-blanket":
      return { base: "#EAF1FF", spot: "#A8B8F7" };
    case "vercel-stage":
      return { base: "#F6F6F3", spot: "#DCE5DD" };
    case "treat-cloud":
      return { base: "#FFF1E7", spot: "#F7C6A3" };
  }
}

function getPoseSvg(pose: PortraitPose) {
  switch (pose) {
    case "sit":
      return '<path d="M122 398C142 446 258 446 278 398" stroke="#4D3326" stroke-width="22" stroke-linecap="round"/>';
    case "zoomies":
      return '<path d="M76 406C130 438 280 424 344 380" stroke="#4D3326" stroke-width="20" stroke-linecap="round"/><path d="M40 378H104" stroke="#DCA864" stroke-width="10" stroke-linecap="round"/>';
    case "wizard":
      return '<path d="M160 116L200 10L240 116H160Z" fill="#5B4EA2"/><circle cx="200" cy="48" r="10" fill="#F7D36D"/>';
    case "royal":
      return '<path d="M142 102L164 62L200 96L236 62L258 102V124H142V102Z" fill="#F7D36D"/>';
    case "sleepy":
      return '<path d="M84 390C132 430 268 430 316 390V430H84V390Z" fill="#A7C7E7"/><text x="292" y="112" fill="#5F5149" font-family="ui-sans-serif, system-ui, sans-serif" font-size="34" font-weight="700">z</text>';
  }
}

function getAccessorySvg(accessory: PortraitAccessory) {
  switch (accessory) {
    case "none":
      return "";
    case "bow-tie":
      return '<path d="M170 360L200 342L230 360L200 378L170 360Z" fill="#E55973"/><circle cx="200" cy="360" r="9" fill="#A51E3A"/>';
    case "tiny-crown":
      return '<path d="M144 94L166 54L200 88L234 54L256 94V118H144V94Z" fill="#F7D36D"/>';
    case "bandana":
      return '<path d="M138 350H262L200 414L138 350Z" fill="#E55D3D"/>';
    case "sunglasses":
      return '<rect x="116" y="216" width="70" height="34" rx="12" fill="#201915"/><rect x="214" y="216" width="70" height="34" rx="12" fill="#201915"/><path d="M186 232H214" stroke="#201915" stroke-width="8"/>';
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
