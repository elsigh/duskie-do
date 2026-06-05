import { x402Client, wrapFetchWithPayment } from "@x402/fetch";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { defineTool } from "experimental-ash/tools";
import { privateKeyToAccount } from "viem/accounts";
import { z } from "zod";
import {
  SCENT_MAIL_CATALOG_PATH,
  SCENT_MAIL_INBOX_PATH,
  SCENT_MAIL_MESSAGE_PATH,
} from "../../lib/scent-mail";

export default defineTool({
  description:
    "Inspect Waffles' scent-mail inbox or pay via x402 to sniff a full private scent message.",
  inputSchema: z.object({
    action: z.enum(["catalog", "inbox", "read"]).default("inbox"),
    messageId: z.string().default("hydrant-001"),
    origin: z
      .string()
      .url()
      .optional()
      .describe("Optional app origin, such as http://127.0.0.1:3000."),
    pay: z
      .boolean()
      .default(false)
      .describe("Whether to use Duskie's x402 buyer wallet for a paid message read."),
  }),
  async execute(input) {
    const origin = getOrigin(input.origin);
    const url = getScentMailUrl(origin, input.action, input.messageId);

    if (input.action !== "read" || !input.pay) {
      const response = await fetch(url, {
        headers: {
          accept: "application/json",
        },
      });

      return {
        url,
        status: response.status,
        paymentRequired: response.status === 402,
        paymentRequiredHeaderPresent: response.headers.has("payment-required"),
        body: await readJson(response),
      };
    }

    const privateKey = process.env.DUSKIE_BUYER_PRIVATE_KEY?.trim();
    if (!privateKey) {
      return {
        url,
        status: "missing_wallet",
        message:
          "DUSKIE_BUYER_PRIVATE_KEY is not configured. Add a funded Base Sepolia buyer wallet before Duskie can pay to sniff.",
      };
    }

    const signer = privateKeyToAccount(privateKey as `0x${string}`);
    const client = new x402Client();
    registerExactEvmScheme(client, {
      signer,
      schemeOptions: process.env.DUSKIE_BUYER_RPC_URL
        ? { rpcUrl: process.env.DUSKIE_BUYER_RPC_URL }
        : undefined,
    });

    try {
      const fetchWithPayment = wrapFetchWithPayment(fetch, client);
      const response = await fetchWithPayment(url, {
        headers: {
          accept: "application/json",
        },
      });

      return {
        url,
        status: response.status,
        ok: response.ok,
        buyerAddress: signer.address,
        paymentResponseHeaderPresent: response.headers.has("payment-response"),
        paymentResponse: response.headers.get("payment-response"),
        body: await readJson(response),
      };
    } catch (error) {
      return {
        url,
        status: "payment_failed",
        buyerAddress: signer.address,
        message:
          error instanceof Error
            ? error.message
            : "The x402 payment attempt failed for an unknown reason.",
      };
    }
  },
});

function getOrigin(origin: string | undefined) {
  return (
    origin ??
    process.env.DUSKIE_PUBLIC_ORIGIN ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ??
    "http://127.0.0.1:3000"
  ).replace(/\/$/, "");
}

function getScentMailUrl(origin: string, action: "catalog" | "inbox" | "read", messageId: string) {
  switch (action) {
    case "catalog":
      return `${origin}${SCENT_MAIL_CATALOG_PATH}`;
    case "inbox":
      return `${origin}${SCENT_MAIL_INBOX_PATH}`;
    case "read":
      return `${origin}${SCENT_MAIL_MESSAGE_PATH}?id=${encodeURIComponent(
        messageId,
      )}&reader=duskie-do`;
  }
}

async function readJson(response: Response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
