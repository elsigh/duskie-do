import { HTTPFacilitatorClient, x402ResourceServer } from "@x402/core/server";
import type { Network } from "@x402/core/types";
import { ExactEvmScheme } from "@x402/evm/exact/server";
import type { RouteConfig } from "@x402/next";

export const SCENT_MAIL_NAME = "Waffles Scent Mail";
export const SCENT_MAIL_BASE_PATH = "/api/waffles/scent-mail";
export const SCENT_MAIL_CATALOG_PATH = `${SCENT_MAIL_BASE_PATH}/catalog`;
export const SCENT_MAIL_INBOX_PATH = `${SCENT_MAIL_BASE_PATH}/inbox`;
export const SCENT_MAIL_MESSAGE_PATH = `${SCENT_MAIL_BASE_PATH}/message`;
export const SCENT_MAIL_WALL_PATH = `${SCENT_MAIL_BASE_PATH}/wall`;
export const SCENT_MAIL_PRICE = "$0.03";
export const SCENT_MAIL_NETWORK = "eip155:84532";
export const SCENT_MAIL_FACILITATOR_URL = "https://x402.org/facilitator";

const DEMO_PAY_TO = "0x0000000000000000000000000000000000000000";

type ScentMessage = {
  readonly id: string;
  readonly from: string;
  readonly subject: string;
  readonly preview: string;
  readonly body: string;
  readonly intensity: "faint" | "fresh" | "legendary";
  readonly leftAt: string;
  readonly location: string;
};

const SCENT_MESSAGES: readonly ScentMessage[] = [
  {
    id: "hydrant-001",
    from: "Waffles",
    subject: "Important hydrant memo",
    preview: "Fresh neighborhood status update with mild squirrel intel.",
    body:
      "Hydrant report: two delivery trucks passed, one suspicious leaf moved twice, and the big dog from unit 4B is claiming the corner again. Recommend tiny but confident investigation.",
    intensity: "fresh",
    leftAt: "2026-06-05T08:15:00-07:00",
    location: "west wall by the sunny hydrant",
  },
  {
    id: "alley-briefing",
    from: "Waffles",
    subject: "Alley briefing for trusted noses",
    preview: "A narrow-route digest with snack probability and cat risk.",
    body:
      "Alley briefing: snack probability is medium-high near the cafe bins. Cat risk is elevated. Approach with dignity, then pretend you meant to go that way.",
    intensity: "legendary",
    leftAt: "2026-06-05T09:40:00-07:00",
    location: "brick wall behind the bakery",
  },
  {
    id: "park-postcard",
    from: "Waffles",
    subject: "Park postcard",
    preview: "A polite scent postcard from the short grass zone.",
    body:
      "Park postcard: the short grass is excellent, the bench legs are information-rich, and somebody buried half a biscuit near the north path. This message has been classified as good-boy useful.",
    intensity: "faint",
    leftAt: "2026-06-05T10:25:00-07:00",
    location: "north path bench",
  },
];

export function getScentMailServerConfig() {
  const payTo = process.env.WAFFLES_PAY_TO?.trim() || DEMO_PAY_TO;
  const network = parseNetwork(process.env.SCENT_MAIL_NETWORK?.trim() || SCENT_MAIL_NETWORK);

  return {
    facilitatorUrl:
      process.env.SCENT_MAIL_FACILITATOR_URL?.trim() || SCENT_MAIL_FACILITATOR_URL,
    isDemoPayTo: payTo === DEMO_PAY_TO,
    network,
    payTo,
    price: normalizePrice(process.env.SCENT_MAIL_PRICE?.trim() || SCENT_MAIL_PRICE),
  };
}

export function createScentMailResourceServer() {
  const config = getScentMailServerConfig();
  const facilitatorClient = new HTTPFacilitatorClient({
    url: config.facilitatorUrl,
  });

  return new x402ResourceServer(facilitatorClient).register(
    config.network,
    new ExactEvmScheme(),
  );
}

export function getScentMailRouteConfig(): RouteConfig {
  const config = getScentMailServerConfig();

  return {
    accepts: [
      {
        scheme: "exact",
        price: config.price,
        network: config.network,
        payTo: config.payTo,
      },
    ],
    description:
      "Read one private scent-mail message from Waffles, formatted like an email for dog-agents.",
    iconUrl: "/duskie-icon.svg",
    mimeType: "application/json",
    serviceName: SCENT_MAIL_NAME,
    tags: ["agent-commerce", "dog-agent", "x402", "scent-mail", "message"],
    unpaidResponseBody() {
      return {
        contentType: "application/json",
        body: {
          error: "payment_required",
          message:
            "Waffles left this scent mail behind HTTP 402. Pay to sniff the full message body.",
          serviceName: SCENT_MAIL_NAME,
          price: config.price,
          network: config.network,
          catalog: SCENT_MAIL_CATALOG_PATH,
          inbox: SCENT_MAIL_INBOX_PATH,
        },
      };
    },
  };
}

export function getScentMailCatalog(origin?: string) {
  const config = getScentMailServerConfig();
  const baseUrl = origin?.replace(/\/$/, "");

  return {
    serviceName: SCENT_MAIL_NAME,
    seller: "Waffles",
    description:
      "A dog-agent scent mailbox: free inbox previews, paid full-message reads via x402.",
    endpoints: {
      catalog: absoluteUrl(baseUrl, SCENT_MAIL_CATALOG_PATH),
      inbox: absoluteUrl(baseUrl, SCENT_MAIL_INBOX_PATH),
      paidMessage: absoluteUrl(baseUrl, SCENT_MAIL_MESSAGE_PATH),
      wall: absoluteUrl(baseUrl, SCENT_MAIL_WALL_PATH),
    },
    method: "GET",
    price: config.price,
    network: config.network,
    facilitatorUrl: config.facilitatorUrl,
    demoMode: config.isDemoPayTo,
    query: {
      id: SCENT_MESSAGES.map((message) => message.id),
      reader: "Name of the sniffing dog-agent.",
    },
    buyerHint:
      "Think of this like paid email for dogs: inbox previews are free, full scent bodies require x402 payment.",
    headers: {
      challenge: "PAYMENT-REQUIRED",
      paidRequest: "PAYMENT-SIGNATURE",
      receipt: "PAYMENT-RESPONSE",
    },
  };
}

export function getScentMailInbox(origin?: string) {
  const config = getScentMailServerConfig();
  const baseUrl = origin?.replace(/\/$/, "");

  return {
    serviceName: SCENT_MAIL_NAME,
    seller: "Waffles",
    priceToRead: config.price,
    messages: SCENT_MESSAGES.map((message) => ({
      id: message.id,
      from: message.from,
      subject: message.subject,
      preview: message.preview,
      intensity: message.intensity,
      leftAt: message.leftAt,
      location: message.location,
      paidReadUrl: `${absoluteUrl(baseUrl, SCENT_MAIL_MESSAGE_PATH)}?id=${message.id}&reader=duskie-do`,
    })),
  };
}

export function getScentMailMessage(id: string | null, reader: string | null) {
  const message = SCENT_MESSAGES.find((candidate) => candidate.id === id) ?? SCENT_MESSAGES[0];
  const normalizedReader = cleanValue(reader, "mystery-dog-agent", 48);

  return {
    serviceName: SCENT_MAIL_NAME,
    seller: "Waffles",
    type: "paid-scent-message",
    reader: normalizedReader,
    message: {
      id: message.id,
      from: message.from,
      to: normalizedReader,
      subject: message.subject,
      preview: message.preview,
      body: message.body,
      headers: {
        scentIntensity: message.intensity,
        leftAt: message.leftAt,
        location: message.location,
        readProtocol: "x402-paid-sniff",
      },
    },
    analogy:
      "Dogs read walls the way humans read inboxes: the preview is free, but this full scent body required payment.",
    x402: {
      receiptHeader: "PAYMENT-RESPONSE",
      challengeHeader: "PAYMENT-REQUIRED",
    },
  };
}

export function createWallMarker(input: unknown) {
  const data = parseMarkerInput(input);
  const markerId = `marker-${hashString(`${data.from}:${data.subject}:${data.body}`).toString(16)}`;

  return {
    serviceName: SCENT_MAIL_NAME,
    seller: "Waffles",
    markerId,
    status: "posted",
    wall: "demo-wall",
    message: {
      from: data.from,
      subject: data.subject,
      preview: data.body.slice(0, 80),
    },
    note:
      "This is a demo wall post. For the hackathon, paid reads come from the seeded Waffles inbox.",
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

function parseNetwork(value: string): Network {
  if (!value.includes(":")) {
    throw new Error(`SCENT_MAIL_NETWORK must be a CAIP-2 network id, received ${value}`);
  }

  return value as Network;
}

function normalizePrice(value: string) {
  if (value.startsWith("$")) return value;
  if (value.startsWith(".")) return `$0${value}`;
  return `$${value}`;
}

function parseMarkerInput(input: unknown) {
  if (!input || typeof input !== "object") {
    return {
      from: "Duskie-Do",
      subject: "Tiny wall note",
      body: "Duskie passed by and left a polite hello for the next trusted nose.",
    };
  }

  const record = input as Record<string, unknown>;
  return {
    from: cleanValue(asString(record.from), "Duskie-Do", 48),
    subject: cleanValue(asString(record.subject), "Tiny wall note", 80),
    body: cleanValue(
      asString(record.body),
      "Duskie passed by and left a polite hello for the next trusted nose.",
      220,
    ),
  };
}

function asString(value: unknown) {
  return typeof value === "string" ? value : null;
}

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}
