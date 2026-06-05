import { defineTool } from "experimental-ash/tools";
import { z } from "zod";
import { getPortraitParlorCatalog } from "../../lib/portrait-parlor";

export default defineTool({
  description:
    "Return Duskie-Do's x402 Portrait Parlor catalog so another dog-agent can buy NFT-ready portrait pics.",
  inputSchema: z.object({
    origin: z
      .string()
      .url()
      .optional()
      .describe("Optional deployed app origin, such as https://duskie-do.vercel.app."),
  }),
  async execute(input) {
    return getPortraitParlorCatalog(input.origin);
  },
});
