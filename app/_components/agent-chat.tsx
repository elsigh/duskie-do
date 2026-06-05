"use client";

import { useAshAgent } from "experimental-ash/react";
import {
  AlertCircleIcon,
  BadgeDollarSignIcon,
  DogIcon,
  ExternalLinkIcon,
  ImageIcon,
  MailIcon,
  RadioIcon,
  TerminalIcon,
  WalletIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  PromptInput,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { cn } from "@/lib/utils";
import { AgentMessage } from "./agent-message";

const AGENT_NAME = "Duskie-Do";
const CATALOG_ENDPOINT = "/api/portrait-parlor/catalog";
const COLLECTIBLE_ENDPOINT = "/api/portrait-parlor/collectible";
const COMMISSION_ENDPOINT = "/api/portrait-parlor/commission";
const SCENT_INBOX_ENDPOINT = "/api/waffles/scent-mail/inbox";
const SCENT_MESSAGE_ENDPOINT = "/api/waffles/scent-mail/message";

type AgentStatus = ReturnType<typeof useAshAgent>["status"];

export function AgentChat() {
  const agent = useAshAgent();
  const [inputText, setInputText] = useState("");
  const isBusy = agent.status === "submitted" || agent.status === "streaming";
  const isEmpty = agent.data.messages.length === 0;
  const hasInputText = inputText.trim().length > 0;

  const handleSubmit = async (message: PromptInputMessage) => {
    const text = message.text.trim();
    if (!text || isBusy) return;

    setInputText("");
    await agent.sendMessage(text);
  };

  const composer = (
    <PromptInput onSubmit={handleSubmit}>
      <PromptInputTextarea
        onChange={(event) => setInputText(event.currentTarget.value)}
        placeholder="Send a message…"
        value={inputText}
      />
      <PromptInputSubmit
        disabled={!isBusy && !hasInputText}
        onStop={agent.stop}
        status={agent.status}
      />
    </PromptInput>
  );

  return (
    <main className="min-h-dvh bg-[#fbf8ef] text-[#201915]">
      <div className="mx-auto grid min-h-dvh max-w-7xl grid-cols-1 lg:grid-cols-[390px_minmax(0,1fr)]">
        <PortraitParlorPanel status={agent.status} />

        <section className="order-1 flex min-h-dvh flex-col overflow-hidden bg-background lg:order-2 lg:h-dvh">
          <header className="flex h-16 shrink-0 items-center justify-between border-b px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <img
                alt=""
                className="size-9 shrink-0 rounded-lg border bg-[#fff8ea]"
                src="/duskie-icon.svg"
              />
              <div className="min-w-0">
                <h1 className="truncate font-semibold text-base">{AGENT_NAME}</h1>
                <p className="truncate text-muted-foreground text-xs">
                  Portrait Parlor operator
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <StatusDot status={agent.status} />
              <span>{agent.status}</span>
            </div>
          </header>

          {agent.error ? (
            <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pt-4 sm:px-6">
              <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm">
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div>
                  <p className="font-medium">Request failed</p>
                  <p className="mt-0.5 text-muted-foreground">{agent.error.message}</p>
                </div>
              </div>
            </div>
          ) : null}

          {isEmpty ? (
            <EmptyChatState />
          ) : (
            <Conversation className="min-h-0 flex-1">
              <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6 sm:px-6">
                {agent.data.messages.map((message, index) => (
                  <AgentMessage
                    canRespond={!isBusy}
                    isStreaming={
                      agent.status === "streaming" &&
                      index === agent.data.messages.length - 1
                    }
                    key={message.id}
                    message={message}
                    onInputResponses={(inputResponses) => agent.send({ inputResponses })}
                  />
                ))}
              </ConversationContent>
              <ConversationScrollButton />
            </Conversation>
          )}

          <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pb-5 sm:px-6">
            {composer}
          </div>
        </section>
      </div>
    </main>
  );
}

function PortraitParlorPanel({ status }: { readonly status: AgentStatus }) {
  return (
    <aside className="order-2 border-b bg-[#fff8ea] px-4 py-5 sm:px-6 lg:order-1 lg:border-b-0 lg:border-r">
      <div className="flex items-center gap-3">
        <img
          alt="Duskie-Do"
          className="size-16 shrink-0 rounded-2xl border border-[#e8d6aa] bg-white shadow-sm"
          src="/duskie-icon.svg"
        />
        <div className="min-w-0">
          <p className="text-[#8a5b2e] text-xs uppercase">x402 seller mode</p>
          <h2 className="text-pretty font-semibold text-2xl">Portrait Parlor</h2>
        </div>
      </div>

      <div className="mt-5 grid gap-3">
        <MarketStat
          icon={<BadgeDollarSignIcon />}
          label="Collectible pic"
          value="$0.05"
          detail="NFT-ready"
        />
        <MarketStat
          icon={<ImageIcon />}
          label="Custom pose"
          value="$0.25"
          detail="commission"
        />
        <MarketStat icon={<WalletIcon />} label="Network" value="Base Sepolia" detail="testnet" />
        <MarketStat icon={<RadioIcon />} label="Agent" value={status} detail="Ash session" />
      </div>

      <div className="mt-5 rounded-lg border border-[#e8d6aa] bg-white/75 p-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <DogIcon className="size-4 text-[#8a5b2e]" />
          Duskie endpoints
        </div>
        <div className="mt-3 space-y-2">
          <EndpointLine label="Catalog" value={CATALOG_ENDPOINT} />
          <EndpointLine label="Collectible" value={COLLECTIBLE_ENDPOINT} />
          <EndpointLine label="Commission" value={COMMISSION_ENDPOINT} />
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-[#e2d7ef] bg-[#fbf7ff] p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-[#5b3f75]">
          <MailIcon className="size-4" />
          Waffles Scent Mail
        </div>
        <p className="mt-2 text-[#6f587f] text-sm">
          Free inbox previews, paid full-message sniff for $0.03.
        </p>
        <div className="mt-3 space-y-2">
          <EndpointLine label="Inbox" value={SCENT_INBOX_ENDPOINT} />
          <EndpointLine label="Paid sniff" value={SCENT_MESSAGE_ENDPOINT} />
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-[#d7e9de] bg-[#f2fbf5] p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-[#1d5c3b]">
          <TerminalIcon className="size-4" />
          Buyer flow
        </div>
        <ol className="mt-3 space-y-2 text-[#315341] text-sm">
          <li>1. Fetch a paid portrait or scent endpoint.</li>
          <li>2. Receive HTTP 402 payment requirements.</li>
          <li>3. Retry with PAYMENT-SIGNATURE.</li>
          <li>4. Read the content and PAYMENT-RESPONSE.</li>
        </ol>
      </div>

      <a
        className="mt-5 inline-flex h-9 items-center gap-2 rounded-md border border-[#d8c69a] bg-white px-3 text-sm font-medium transition-colors hover:bg-[#f8efdc]"
        href={CATALOG_ENDPOINT}
        rel="noreferrer"
        target="_blank"
      >
        <ExternalLinkIcon className="size-4" />
        Open catalog
      </a>
    </aside>
  );
}

function MarketStat({
  detail,
  icon,
  label,
  value,
}: {
  readonly detail: string;
  readonly icon: ReactNode;
  readonly label: string;
  readonly value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-[#e8d6aa] bg-white/70 px-3 py-2.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-[#f3dfb7] text-[#79512b] [&>svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[#8a6b45] text-xs">{label}</p>
        <p className="truncate font-medium text-sm">{value}</p>
      </div>
      <span className="ml-auto rounded-md bg-[#f8efdc] px-2 py-1 text-[#79512b] text-xs">
        {detail}
      </span>
    </div>
  );
}

function EndpointLine({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="grid gap-1">
      <span className="text-[#8a6b45] text-xs">{label}</span>
      <code className="block overflow-x-auto rounded-md bg-[#201915] px-2 py-1.5 text-[#fff8ea] text-xs">
        {value}
      </code>
    </div>
  );
}

function EmptyChatState() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-5 px-4 py-10 sm:px-6">
      <div className="max-w-xl">
        <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-[#fff1c9] text-[#8a5b2e]">
          <ImageIcon className="size-6" />
        </div>
        <h2 className="text-balance font-semibold text-3xl">
          Duskie sells NFT-ready portrait pics.
        </h2>
        <p className="mt-3 text-muted-foreground">
          Ask how another dog-agent can buy a collectible pic, commission a custom pose, or
          pay Waffles to sniff a scent-mail message.
        </p>
      </div>
    </div>
  );
}

function StatusDot({ status }: { readonly status: AgentStatus }) {
  const isLive = status === "submitted" || status === "streaming";
  const tone =
    status === "error"
      ? "bg-destructive"
      : isLive
        ? "bg-emerald-500"
        : status === "ready"
          ? "bg-muted-foreground"
          : "bg-muted-foreground/50";

  return (
    <span className="relative flex size-1">
      {isLive ? (
        <span
          className={cn(
            "absolute inline-flex size-full animate-ping rounded-full opacity-75",
            tone,
          )}
        />
      ) : null}
      <span className={cn("relative inline-flex size-1 rounded-full transition-colors", tone)} />
    </span>
  );
}
