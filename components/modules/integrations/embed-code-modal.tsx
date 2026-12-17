"use client";

import { useState } from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { RiCheckLine, RiFileCopyLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import {
  Modal,
  ModalBody,
  ModalDialog,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import type {
  EmbedSnippets,
  SerializedApiKey,
} from "@/lib/services/api-key.service";

interface EmbedCodeResponse {
  id: string;
  name: string;
  keyPrefix: string;
  snippets: EmbedSnippets;
}

export interface EmbedCodeModalProps {
  apiKey: SerializedApiKey | null;
  rawKeyOverride?: string;
  onClose: () => void;
}

const TAB_ITEMS: Array<{ id: keyof EmbedSnippets; label: string }> = [
  { id: "javascript", label: "JavaScript" },
  { id: "react", label: "React" },
  { id: "vue", label: "Vue" },
  { id: "angular", label: "Angular" },
];

/**
 * Modal displaying copy-ready JavaScript, React, Vue, and Angular embed snippets.
 */
export function EmbedCodeModal({
  apiKey,
  rawKeyOverride,
  onClose,
}: EmbedCodeModalProps) {
  const [activeTab, setActiveTab] = useState<keyof EmbedSnippets>("javascript");
  const [copiedTab, setCopiedTab] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["api-key-embed-code", apiKey?.id],
    enabled: Boolean(apiKey?.id),
    queryFn: async () => {
      const response = await axios.get<EmbedCodeResponse>(
        `/api/integrations/api-keys/${apiKey!.id}/embed-code`
      );
      return response.data;
    },
  });

  const getSnippetText = (tab: keyof EmbedSnippets): string => {
    const raw = data?.snippets[tab] ?? "";
    if (rawKeyOverride && raw.includes("YOUR_PUBLIC_API_KEY")) {
      return raw.replaceAll("YOUR_PUBLIC_API_KEY", rawKeyOverride);
    }
    return raw;
  };

  const handleCopy = async (tab: keyof EmbedSnippets) => {
    const text = getSnippetText(tab);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTab(tab);
      toast.success("Embed snippet copied to clipboard");
      setTimeout(() => setCopiedTab(null), 2000);
    } catch {
      toast.error("Failed to copy snippet");
    }
  };

  return (
    <Modal isOpen={Boolean(apiKey)} onOpenChange={(open) => !open && onClose()} size="lg">
      <ModalDialog>
        <ModalHeader
          title={`Embed Code — ${apiKey?.name ?? ""}`}
          description={
            rawKeyOverride
              ? "Your newly created public key has been pre-filled below."
              : `Replace YOUR_PUBLIC_API_KEY with your full key (${apiKey?.keyPrefix ?? ""}...).`
          }
        />

        <ModalBody className="flex flex-col gap-4">
          {isLoading ? (
            <Skeleton className="h-56 w-full rounded-2xl" />
          ) : (
            <Tabs
              selectedKey={activeTab}
              onSelectionChange={(key) =>
                setActiveTab(String(key) as keyof EmbedSnippets)
              }
            >
              <TabList aria-label="Framework snippets">
                {TAB_ITEMS.map((tab) => (
                  <Tab key={tab.id} id={tab.id}>
                    {tab.label}
                  </Tab>
                ))}
              </TabList>

              {TAB_ITEMS.map((tab) => {
                const code = getSnippetText(tab.id);
                const isCopied = copiedTab === tab.id;
                return (
                  <TabPanel key={tab.id} id={tab.id} className="pt-3">
                    <div className="flex flex-col gap-2 rounded-2xl border border-border-button-default bg-background-secondary-default p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-caption-1-semibold text-text-secondary">
                          {tab.label} Snippet
                        </span>
                        <Button
                          size="small"
                          variant="secondary"
                          leadingIcon={isCopied ? RiCheckLine : RiFileCopyLine}
                          onClick={() => handleCopy(tab.id)}
                        >
                          {isCopied ? "Copied" : "Copy"}
                        </Button>
                      </div>
                      <pre
                        dir="ltr"
                        className="max-h-72 overflow-auto rounded-xl bg-background-primary-default p-3 font-mono text-caption-1-regular text-text-primary"
                      >
                        <code>{code}</code>
                      </pre>
                    </div>
                  </TabPanel>
                );
              })}
            </Tabs>
          )}
        </ModalBody>

        <ModalFooter>
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </ModalFooter>
      </ModalDialog>
    </Modal>
  );
}
