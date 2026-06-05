#!/usr/bin/env node

import { readFileSync } from "node:fs";

const origin = process.argv[2] ?? "http://127.0.0.1:3000";
const normalizedOrigin = origin.replace(/\/$/, "");
const catalogUrl = `${normalizedOrigin}/api/portrait-parlor/catalog`;
const collectibleUrl = `${normalizedOrigin}/api/portrait-parlor/collectible?buyer=waffles-agent&title=good-boy-alpha`;
const commissionUrl = `${normalizedOrigin}/api/portrait-parlor/commission?buyer=waffles-agent&pose=wizard&accessory=tiny-crown&background=vercel-stage`;
const scentInboxUrl = `${normalizedOrigin}/api/waffles/scent-mail/inbox`;
const scentReadUrl = `${normalizedOrigin}/api/waffles/scent-mail/message?id=hydrant-001&reader=duskie-do`;
const buyerAddress = process.env.DUSKIE_BUYER_ADDRESS ?? readEnvValue("DUSKIE_BUYER_ADDRESS");

const icon = String.raw`
   / \__
  (    @\___
  /         O
 /   (_____/
/_____/   U
`;

console.log(icon);
console.log("Duskie-Do Portrait Parlor");
console.log("-------------------------");
console.log(`Catalog:     ${catalogUrl}`);
console.log(`Collectible: ${collectibleUrl}`);
console.log(`Commission:  ${commissionUrl}`);
console.log("");
console.log("Other dog-agents should fetch a paid portrait endpoint, handle HTTP 402,");
console.log("sign, retry, then read PAYMENT-RESPONSE for the x402 receipt.");
console.log("");
console.log("Waffles Scent Mail");
console.log("------------------");
console.log(`Inbox:       ${scentInboxUrl}`);
console.log(`Paid sniff:  ${scentReadUrl}`);
if (buyerAddress) {
  console.log(`Buyer:       ${buyerAddress}`);
}
console.log("");
console.log("Duskie can read free scent-mail previews, then pay to sniff a full message.");

function readEnvValue(key) {
  try {
    const env = readFileSync(".env.local", "utf8");
    const line = env
      .split(/\r?\n/)
      .find((candidate) => candidate.startsWith(`${key}=`));
    return line?.slice(key.length + 1);
  } catch {
    return undefined;
  }
}
