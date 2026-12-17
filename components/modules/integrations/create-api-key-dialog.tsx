"use client";

import { useState } from "react";
import axios from "axios";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";
import {
  RiCheckLine,
  RiErrorWarningLine,
  RiFileCopyLine,
  RiKey2Line,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalDialog,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Textarea } from "@/components/base/textarea/textarea";
import type { SerializedApiKey } from "@/lib/services/api-key.service";

const createKeyFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Key name is required")
    .max(80, "Key name must be 80 characters or less"),
  domainsInput: z
    .string()
    .trim()
    .min(1, "Enter at least one allowed domain (e.g. example.com)"),
});

type CreateKeyFormValues = z.infer<typeof createKeyFormSchema>;

export interface CreateApiKeyDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onKeyCreated: (result: { apiKey: SerializedApiKey; rawKey: string }) => void;
}

function parseDomains(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Modal dialog to create a domain-restricted API key and display the raw key once.
 */
export function CreateApiKeyDialog({
  isOpen,
  onOpenChange,
  onKeyCreated,
}: CreateApiKeyDialogProps) {
  const [createdKey, setCreatedKey] = useState<{
    apiKey: SerializedApiKey;
    rawKey: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const form = useForm<CreateKeyFormValues>({
    resolver: zodResolver(createKeyFormSchema),
    defaultValues: {
      name: "",
      domainsInput: "",
    },
  });

  const handleClose = (open: boolean) => {
    if (!open) {
      setCreatedKey(null);
      setCopied(false);
      form.reset();
    }
    onOpenChange(open);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const allowedDomains = parseDomains(values.domainsInput);
    if (allowedDomains.length === 0) {
      form.setError("domainsInput", {
        message: "Enter at least one valid domain",
      });
      return;
    }

    try {
      const response = await axios.post<{
        apiKey: SerializedApiKey;
        rawKey: string;
      }>("/api/integrations/api-keys", {
        name: values.name,
        allowedDomains,
      });

      setCreatedKey(response.data);
      onKeyCreated(response.data);
      toast.success(`API key "${response.data.apiKey.name}" created`);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to create API key";
      toast.error(message);
    }
  });

  const handleCopyRawKey = async () => {
    if (!createdKey) return;
    try {
      await navigator.clipboard.writeText(createdKey.rawKey);
      setCopied(true);
      toast.success("Public API key copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={handleClose} size="md">
      <ModalDialog>
        <ModalHeader
          title={createdKey ? "Save your API key" : "Create public API key"}
          description={
            createdKey
              ? "Copy this key now. For security, it will never be displayed again."
              : "Restrict your embeddable chatbot key to specific website domains."
          }
        />

        {createdKey ? (
          <>
            <ModalBody className="flex flex-col gap-4">
              <div className="flex items-start gap-3 rounded-2xl border border-border-error-default bg-background-secondary-default p-3.5">
                <RiErrorWarningLine className="mt-0.5 size-5 shrink-0 text-text-error-primary" />
                <p className="text-body-regular text-text-primary">
                  This is the only time you will see the full{" "}
                  <span className="font-medium">raw API key</span>. Store it
                  safely before closing this dialog.
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-caption-1-semibold text-text-secondary">
                  Public API Key
                </span>
                <div className="flex items-center gap-2 rounded-xl border border-border-button-default bg-background-secondary-default p-2.5">
                  <code
                    dir="ltr"
                    className="flex-1 overflow-x-auto font-mono text-caption-1-regular text-text-primary"
                  >
                    {createdKey.rawKey}
                  </code>
                  <Button
                    size="small"
                    variant="secondary"
                    leadingIcon={copied ? RiCheckLine : RiFileCopyLine}
                    onClick={handleCopyRawKey}
                  >
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
              </div>
            </ModalBody>
            <ModalFooter>
              <Button variant="primary" onClick={() => handleClose(false)}>
                Done
              </Button>
            </ModalFooter>
          </>
        ) : (
          <form onSubmit={onSubmit}>
            <ModalBody className="flex flex-col gap-4">
              <Controller
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Input
                    label="Key Name"
                    placeholder="e.g. Production Storefront"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    isInvalid={fieldState.invalid}
                    errorMessage={fieldState.error?.message}
                    isRequired
                  />
                )}
              />

              <Controller
                control={form.control}
                name="domainsInput"
                render={({ field, fieldState }) => (
                  <Textarea
                    label="Allowed Domains"
                    placeholder={"example.com\nwww.example.com\nshop.example.com"}
                    hint={
                      fieldState.error?.message ??
                      "Enter one domain per line or comma-separated. Protocols and paths are stripped automatically."
                    }
                    rows={4}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    isInvalid={fieldState.invalid}
                    isRequired
                  />
                )}
              />
            </ModalBody>

            <ModalFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => handleClose(false)}
                disabled={form.formState.isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                leadingIcon={RiKey2Line}
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? "Creating..." : "Create Key"}
              </Button>
            </ModalFooter>
          </form>
        )}
      </ModalDialog>
    </Modal>
  );
}
