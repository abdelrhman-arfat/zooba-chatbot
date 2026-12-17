"use client";

import { useState } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RiAddLine, RiKey2Line, RiPlugLine, RiWebhookLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { ApiKeysTable } from "@/components/modules/integrations/api-keys-table";
import { CreateApiKeyDialog } from "@/components/modules/integrations/create-api-key-dialog";
import { EmbedCodeModal } from "@/components/modules/integrations/embed-code-modal";
import { WebhooksPanel } from "@/components/modules/webhooks/webhooks-panel";
import type { SerializedApiKey } from "@/lib/services/api-key.service";

interface ApiKeysListResponse {
  items: SerializedApiKey[];
}

/**
 * Main Integrations workspace for managing domain-restricted public API keys
 * and copying embeddable chatbot snippets.
 */
export function IntegrationsWorkspace() {
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [embedTarget, setEmbedTarget] = useState<SerializedApiKey | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<SerializedApiKey | null>(null);
  const [recentRawKeys, setRecentRawKeys] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["api-keys"],
    queryFn: async () => {
      const response = await axios.get<ApiKeysListResponse>(
        "/api/integrations/api-keys"
      );
      return response.data;
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (apiKeyId: string) => {
      const response = await axios.post<{ apiKey: SerializedApiKey }>(
        `/api/integrations/api-keys/${apiKeyId}/revoke`
      );
      return response.data.apiKey;
    },
    onSuccess: (revoked) => {
      toast.success(`API key "${revoked.name}" has been revoked`);
      setRevokeTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
    onError: (error) => {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to revoke API key";
      toast.error(message);
    },
  });

  const apiKeys = data?.items ?? [];

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-2xl border border-border-button-default bg-background-secondary-default text-foreground-icon-primary">
            <RiPlugLine className="size-5" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-title-2-medium text-text-primary">
              Integrations, Embed & Webhooks
            </h1>
            <p className="text-body-regular text-text-secondary">
              Manage domain-restricted public API keys, embeddable chatbot snippets, and outbound webhooks.
            </p>
          </div>
        </div>
      </div>

      <Tabs defaultSelectedKey="api-keys">
        <TabList aria-label="Integrations sections">
          <Tab id="api-keys" icon={RiKey2Line} count={apiKeys.length}>
            API Keys & Embed
          </Tab>
          <Tab id="webhooks" icon={RiWebhookLine}>
            Webhooks
          </Tab>
        </TabList>

        <TabPanel id="api-keys" className="flex flex-col gap-4 pt-2">
          <div className="flex justify-end">
            <Button
              variant="primary"
              leadingIcon={RiAddLine}
              onClick={() => setIsCreateOpen(true)}
            >
              Create API Key
            </Button>
          </div>

          <ApiKeysTable
            apiKeys={apiKeys}
            isLoading={isLoading}
            revokingId={
              revokeMutation.isPending ? revokeMutation.variables ?? null : null
            }
            onOpenEmbedCode={(key) => setEmbedTarget(key)}
            onRevokeKey={(key) => setRevokeTarget(key)}
          />
        </TabPanel>

        <TabPanel id="webhooks" className="pt-2">
          <WebhooksPanel />
        </TabPanel>
      </Tabs>

      <CreateApiKeyDialog
        isOpen={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onKeyCreated={({ apiKey, rawKey }) => {
          setRecentRawKeys((prev) => ({ ...prev, [apiKey.id]: rawKey }));
          void queryClient.invalidateQueries({ queryKey: ["api-keys"] });
        }}
      />

      <EmbedCodeModal
        apiKey={embedTarget}
        rawKeyOverride={
          embedTarget ? recentRawKeys[embedTarget.id] : undefined
        }
        onClose={() => setEmbedTarget(null)}
      />

      <AlertDialog
        isOpen={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke API key?"
        description={
          revokeTarget
            ? `Revoking "${revokeTarget.name}" immediately blocks all public chat requests using this key. This action cannot be undone.`
            : ""
        }
        confirmLabel={revokeMutation.isPending ? "Revoking..." : "Revoke Key"}
        variant="danger"
        onConfirm={() => {
          if (revokeTarget) {
            revokeMutation.mutate(revokeTarget.id);
          }
        }}
      />
    </div>
  );
}
