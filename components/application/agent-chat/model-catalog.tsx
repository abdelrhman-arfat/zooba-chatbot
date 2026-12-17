"use client";

import type { ComponentType } from "react";

export type ProviderId =
  | "anthropic"
  | "openai"
  | "google"
  | "xai"
  | "deepseek"
  | "mistral"
  | "groq"
  | "openrouter"
  | "gateway";

export interface ModelOption {
  id: string;
  name: string;
  tag?: string;
  description: string;
}

export interface ProviderOption {
  id: ProviderId;
  label: string;
  logo: ComponentType<{ className?: string }>;
  models: ModelOption[];
}

export function AnthropicLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M13.827 3.52h3.603L24 20.48h-3.603l-6.57-16.96zm-7.258 0h3.767L16.906 20.48h-3.674l-1.343-3.461H5.017l-1.344 3.46H0L6.57 3.522zm4.132 10.273L8.453 7.687l-2.248 6.106h4.496z" />
    </svg>
  );
}

export function OpenAILogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5Z" />
    </svg>
  );
}

export function GoogleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 2.25c.49 4.54 4.21 8.26 8.75 8.75-4.54.49-8.26 4.21-8.75 8.75-.49-4.54-4.21-8.26-8.75-8.75 4.54-.49 8.26-4.21 8.75-8.75Z" />
    </svg>
  );
}

export function XAILogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function DeepSeekLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M3 13c2.5-5 7-7 12-5 2.5 1 4.5 3 6 5-2 3-5.5 5-10 5-3.5 0-6.5-1.5-8-5Z" />
      <circle cx="15" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function MistralLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M3 4h4v4H3V4zm14 0h4v4h-4V4zM3 9h9v4H3V9zm9 0h9v4h-9V9zM3 14h4v6H3v-6zm7 0h4v6h-4v-6zm7 0h4v6h-4v-6z" />
    </svg>
  );
}

export function GroqLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M12 3a9 9 0 1 0 9 9h-9" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function OpenRouterLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M8.3 10.8 15.7 7.2M8.3 13.2l7.4 3.6" />
    </svg>
  );
}

export function GatewayLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 3 22 20H2L12 3Z" />
    </svg>
  );
}

export const PROVIDER_CATALOG: ProviderOption[] = [
  {
    id: "anthropic",
    label: "Anthropic",
    logo: AnthropicLogo,
    models: [
      { id: "claude-sonnet-4-5", name: "Claude 4.5 Sonnet", tag: "Balanced", description: "Best all-round coding & analysis" },
      { id: "claude-opus-4-5", name: "Claude 4.5 Opus", tag: "Reasoning", description: "Deep multi-step reasoning" },
      { id: "claude-haiku-4-5", name: "Claude 4.5 Haiku", tag: "Fast", description: "Low-latency everyday tasks" },
    ],
  },
  {
    id: "openai",
    label: "OpenAI",
    logo: OpenAILogo,
    models: [
      { id: "gpt-5.4", name: "GPT-5.4", tag: "Flagship", description: "High-precision general intelligence" },
      { id: "gpt-5.4-mini", name: "GPT-5.4 Mini", tag: "Fast", description: "Fast & cost-efficient" },
      { id: "o3-mini", name: "o3-mini", tag: "Reasoning", description: "Structured STEM & logic" },
    ],
  },
  {
    id: "google",
    label: "Google",
    logo: GoogleLogo,
    models: [
      { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", tag: "Reasoning", description: "1M context & complex tasks" },
      { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", tag: "Fast", description: "High-speed multimodal" },
      { id: "gemini-2.5-flash-lite", name: "Gemini 2.5 Flash-Lite", tag: "Lite", description: "Ultra-fast responses" },
    ],
  },
  {
    id: "xai",
    label: "xAI",
    logo: XAILogo,
    models: [
      { id: "grok-4", name: "Grok 4", tag: "Flagship", description: "Frontier reasoning & synthesis" },
      { id: "grok-4-fast-non-reasoning", name: "Grok 4 Fast", tag: "Fast", description: "Instant conversational replies" },
    ],
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    logo: DeepSeekLogo,
    models: [
      { id: "deepseek-chat", name: "DeepSeek V3", tag: "Balanced", description: "Strong coding & general chat" },
      { id: "deepseek-reasoner", name: "DeepSeek R1", tag: "Reasoning", description: "Chain-of-thought reasoning" },
    ],
  },
  {
    id: "mistral",
    label: "Mistral",
    logo: MistralLogo,
    models: [
      { id: "mistral-large-latest", name: "Mistral Large", tag: "Flagship", description: "Multilingual & enterprise tasks" },
      { id: "mistral-small-latest", name: "Mistral Small", tag: "Fast", description: "Lightweight & responsive" },
    ],
  },
  {
    id: "groq",
    label: "Groq",
    logo: GroqLogo,
    models: [
      { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B", tag: "Fast", description: "Hardware-accelerated inference" },
    ],
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    logo: OpenRouterLogo,
    models: [
      { id: "openai/gpt-5-nano", name: "GPT-5 Nano", tag: "Fast", description: "Routed via OpenRouter" },
      { id: "anthropic/claude-sonnet-4-5", name: "Claude 4.5 Sonnet", tag: "Balanced", description: "Routed via OpenRouter" },
    ],
  },
  {
    id: "gateway",
    label: "Vercel AI Gateway",
    logo: GatewayLogo,
    models: [
      { id: "openai/gpt-5-nano", name: "GPT-5 Nano", tag: "Fast", description: "Unified gateway routing" },
      { id: "anthropic/claude-haiku-4-5", name: "Claude 4.5 Haiku", tag: "Fast", description: "Unified gateway routing" },
    ],
  },
];

export function findProviderOption(providerId?: string | null): ProviderOption {
  const normalized = providerId?.toLowerCase();
  return PROVIDER_CATALOG.find((p) => p.id === normalized) ?? PROVIDER_CATALOG[0];
}

export function findModelOption(providerId?: string | null, modelId?: string | null): {
  provider: ProviderOption;
  model: ModelOption;
} {
  if (modelId) {
    for (const provider of PROVIDER_CATALOG) {
      const match = provider.models.find((m) => m.id === modelId);
      if (match && (!providerId || provider.id === providerId.toLowerCase())) {
        return { provider, model: match };
      }
    }
  }
  const provider = findProviderOption(providerId);
  const model = provider.models.find((m) => m.id === modelId) ?? provider.models[0];
  return { provider, model };
}
