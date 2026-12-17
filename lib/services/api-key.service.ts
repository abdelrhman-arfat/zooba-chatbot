import mongoose from "mongoose";
import { getServerEnv } from "@/lib/config/env";
import { connectDatabase } from "@/lib/db/client";
import {
  ApiKeyModel,
  type ApiKeyDocument,
  type ApiKeyStatus,
} from "@/lib/db/models/api-key.model";
import { generatePublicApiKey } from "@/lib/security/api-key";
import { normalizeAllowedDomains } from "@/lib/security/domain-allowlist";

export interface SerializedApiKey {
  id: string;
  workspaceId: string;
  name: string;
  keyPrefix: string;
  allowedDomains: string[];
  status: ApiKeyStatus;
  lastUsedAt?: string;
  revokedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmbedSnippets {
  javascript: string;
  react: string;
  vue: string;
  angular: string;
}

export class DuplicateApiKeyNameError extends Error {
  constructor(name: string) {
    super(`An API key named "${name}" already exists in this workspace`);
    this.name = "DuplicateApiKeyNameError";
  }
}

function serializeApiKey(doc: ApiKeyDocument): SerializedApiKey {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    name: doc.name,
    keyPrefix: doc.keyPrefix,
    allowedDomains: doc.allowedDomains,
    status: doc.status,
    ...(doc.lastUsedAt ? { lastUsedAt: doc.lastUsedAt.toISOString() } : {}),
    ...(doc.revokedAt ? { revokedAt: doc.revokedAt.toISOString() } : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

/**
 * Lists all API keys for a workspace without ever exposing `keyHash` or raw keys.
 */
export async function listApiKeys(workspaceId: string): Promise<SerializedApiKey[]> {
  await connectDatabase();
  const docs = await ApiKeyModel.find({ workspaceId })
    .select("-keyHash")
    .sort({ createdAt: -1 });
  return docs.map(serializeApiKey);
}

/**
 * Creates a new domain-restricted public API key and returns the raw key once.
 */
export async function createApiKey(input: {
  workspaceId: string;
  name: string;
  allowedDomains: string[];
}): Promise<{ apiKey: SerializedApiKey; rawKey: string }> {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new Error("API key name is required");
  }

  const normalizedDomains = normalizeAllowedDomains(input.allowedDomains);
  if (normalizedDomains.length === 0) {
    throw new Error("At least one valid allowed domain is required");
  }

  await connectDatabase();

  const existing = await ApiKeyModel.findOne({
    workspaceId: input.workspaceId,
    name: trimmedName,
  }).select("_id");

  if (existing) {
    throw new DuplicateApiKeyNameError(trimmedName);
  }

  const { rawKey, keyHash, keyPrefix } = generatePublicApiKey();
  const doc = await ApiKeyModel.create({
    workspaceId: input.workspaceId,
    name: trimmedName,
    keyHash,
    keyPrefix,
    allowedDomains: normalizedDomains,
    status: "ACTIVE",
  });

  return {
    apiKey: serializeApiKey(doc),
    rawKey,
  };
}

/**
 * Revokes an existing API key in the workspace.
 */
export async function revokeApiKey(
  workspaceId: string,
  apiKeyId: string
): Promise<SerializedApiKey | null> {
  if (!mongoose.Types.ObjectId.isValid(apiKeyId)) {
    return null;
  }

  await connectDatabase();
  const doc = await ApiKeyModel.findOneAndUpdate(
    { _id: apiKeyId, workspaceId },
    { $set: { status: "REVOKED", revokedAt: new Date() } },
    { new: true }
  ).select("-keyHash");

  return doc ? serializeApiKey(doc) : null;
}

/**
 * Returns an API key by id within a workspace (without keyHash).
 */
export async function getApiKeyById(
  workspaceId: string,
  apiKeyId: string
): Promise<SerializedApiKey | null> {
  if (!mongoose.Types.ObjectId.isValid(apiKeyId)) {
    return null;
  }

  await connectDatabase();
  const doc = await ApiKeyModel.findOne({ _id: apiKeyId, workspaceId }).select(
    "-keyHash"
  );
  return doc ? serializeApiKey(doc) : null;
}

/**
 * Generates copy-ready embed snippets for JavaScript, React, Vue, and Angular.
 */
export function generateEmbedSnippets(options: {
  apiKeyPlaceholder?: string;
  appUrl?: string;
  position?: "bottom-right" | "bottom-left";
}): EmbedSnippets {
  const rawBaseUrl = options.appUrl ?? getServerEnv().PUBLIC_APP_URL;
  const baseUrl = rawBaseUrl.replace(/\/+$/, "");
  const scriptUrl = `${baseUrl}/agent.js`;
  const apiKey = options.apiKeyPlaceholder ?? "YOUR_PUBLIC_API_KEY";
  const position = options.position ?? "bottom-right";

  const javascript = `<script
  src="${scriptUrl}"
  data-api-key="${apiKey}"
  data-position="${position}"
  async
></script>`;

  const react = `"use client";

import { useEffect } from "react";

interface AIChatbotProps {
  apiKey?: string;
  position?: "bottom-right" | "bottom-left";
}

export function AIChatbot({
  apiKey = "${apiKey}",
  position = "${position}",
}: AIChatbotProps) {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "${scriptUrl}";
    script.async = true;
    script.dataset.apiKey = apiKey;
    script.dataset.position = position;
    document.body.appendChild(script);

    return () => {
      script.remove();
      document.getElementById("zb-chatbot-widget-root")?.remove();
    };
  }, [apiKey, position]);

  return null;
}`;

  const vue = `<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";

const props = withDefaults(
  defineProps<{
    apiKey?: string;
    position?: "bottom-right" | "bottom-left";
  }>(),
  {
    apiKey: "${apiKey}",
    position: "${position}",
  }
);

let scriptEl: HTMLScriptElement | null = null;

onMounted(() => {
  scriptEl = document.createElement("script");
  scriptEl.src = "${scriptUrl}";
  scriptEl.async = true;
  scriptEl.dataset.apiKey = props.apiKey;
  scriptEl.dataset.position = props.position;
  document.body.appendChild(scriptEl);
});

onUnmounted(() => {
  scriptEl?.remove();
  document.getElementById("zb-chatbot-widget-root")?.remove();
});
</script>

<template>
  <span style="display: none" aria-hidden="true" />
</template>`;

  const angular = `import { Component, Input, OnDestroy, OnInit } from "@angular/core";

@Component({
  selector: "app-ai-chatbot",
  standalone: true,
  template: "",
})
export class AiChatbotComponent implements OnInit, OnDestroy {
  @Input() apiKey = "${apiKey}";
  @Input() position: "bottom-right" | "bottom-left" = "${position}";

  private scriptEl?: HTMLScriptElement;

  ngOnInit(): void {
    this.scriptEl = document.createElement("script");
    this.scriptEl.src = "${scriptUrl}";
    this.scriptEl.async = true;
    this.scriptEl.dataset["apiKey"] = this.apiKey;
    this.scriptEl.dataset["position"] = this.position;
    document.body.appendChild(this.scriptEl);
  }

  ngOnDestroy(): void {
    this.scriptEl?.remove();
    document.getElementById("zb-chatbot-widget-root")?.remove();
  }
}`;

  return { javascript, react, vue, angular };
}
