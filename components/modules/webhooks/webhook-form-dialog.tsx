"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";
import {
  RiCheckLine,
  RiErrorWarningLine,
  RiFileCopyLine,
  RiWebhookLine,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalDialog,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import type { SerializedWebhook } from "@/lib/services/webhook.service";

const EVENT_OPTIONS = [
  { value: "order.created", label: "order.created" },
  { value: "order.paid", label: "order.paid" },
  { value: "order.status_changed", label: "order.status_changed" },
  { value: "support.ticket.created", label: "support.ticket.created" },
  {
    value: "support.ticket.status_changed",
    label: "support.ticket.status_changed",
  },
] as const;

const webhookFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Webhook name is required")
    .max(80, "Webhook name must be 80 characters or less"),
  url: z
    .string()
    .trim()
    .url("Enter a valid http:// or https:// URL")
    .refine(
      (val) => val.startsWith("http://") || val.startsWith("https://"),
      "URL must start with http:// or https://"
    ),
  events: z
    .array(z.string())
    .min(1, "Select at least one event"),
  secret: z
    .string()
    .trim()
    .optional(),
});

type WebhookFormValues = z.infer<typeof webhookFormSchema>;

export interface WebhookFormDialogProps {
  isOpen: boolean;
  editingWebhook: SerializedWebhook | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/**
 * Modal dialog for creating or editing a webhook endpoint and displaying
 * the generated signing secret once upon creation.
 */
export function WebhookFormDialog({
  isOpen,
  editingWebhook,
  onOpenChange,
  onSaved,
}: WebhookFormDialogProps) {
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<WebhookFormValues>({
    resolver: zodResolver(webhookFormSchema),
    defaultValues: {
      name: "",
      url: "",
      events: ["order.created", "order.paid"],
      secret: "",
    },
  });

  const selectedEvents = watch("events");

  useEffect(() => {
    if (!isOpen) {
      setCreatedSecret(null);
      setCopied(false);
      return;
    }

    if (editingWebhook) {
      reset({
        name: editingWebhook.name,
        url: editingWebhook.url,
        events: editingWebhook.events,
        secret: "",
      });
    } else {
      reset({
        name: "",
        url: "",
        events: ["order.created", "order.paid"],
        secret: "",
      });
    }
  }, [isOpen, editingWebhook, reset]);

  const toggleEvent = (eventValue: string, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...selectedEvents, eventValue]))
      : selectedEvents.filter((item) => item !== eventValue);
    setValue("events", next, { shouldValidate: true });
  };

  const onSubmit = async (values: WebhookFormValues) => {
    try {
      if (editingWebhook) {
        await axios.patch(`/api/webhooks/${editingWebhook.id}`, {
          name: values.name,
          url: values.url,
          events: values.events,
        });
        toast.success("Webhook updated");
        onSaved();
        onOpenChange(false);
      } else {
        const response = await axios.post<{
          webhook: SerializedWebhook;
          secret: string;
        }>("/api/webhooks", {
          name: values.name,
          url: values.url,
          events: values.events,
          secret: values.secret || undefined,
        });
        toast.success("Webhook created");
        setCreatedSecret(response.data.secret);
        onSaved();
      }
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to save webhook";
      toast.error(message);
    }
  };

  const handleCopySecret = async () => {
    if (!createdSecret) return;
    await navigator.clipboard.writeText(createdSecret);
    setCopied(true);
    toast.success("Signing secret copied");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <ModalDialog>
        <ModalHeader
          title={
            createdSecret
              ? "Webhook Signing Secret"
              : editingWebhook
                ? "Edit Webhook"
                : "Add Webhook Endpoint"
          }
          description={
            createdSecret
              ? "Copy this HMAC-SHA256 secret now. It will not be shown again."
              : "Configure a public HTTPS endpoint to receive signed workspace events."
          }
          icon={RiWebhookLine}
        />

        {createdSecret ? (
          <>
            <ModalBody className="flex flex-col gap-4">
              <div className="flex items-start gap-2.5 rounded-2xl border border-border-button-default bg-background-secondary-default p-3 text-body-2-regular text-text-secondary">
                <RiErrorWarningLine
                  className="mt-0.5 size-4 shrink-0 text-foreground-icon-primary"
                  aria-hidden="true"
                />
                <span>
                  Verify incoming requests using the{" "}
                  <code className="font-mono text-text-primary">
                    X-Zooba-Signature
                  </code>{" "}
                  header (<code className="font-mono">t=&lt;ts&gt;,v1=&lt;hmac&gt;</code>).
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-border-button-default bg-background-primary-default px-3 py-2.5">
                <code className="truncate font-mono text-body-2-regular text-text-primary" dir="ltr">
                  {createdSecret}
                </code>
                <Button
                  size="small"
                  variant="secondary"
                  leadingIcon={copied ? RiCheckLine : RiFileCopyLine}
                  onClick={() => void handleCopySecret()}
                >
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            </ModalBody>
            <ModalFooter>
              <Button variant="primary" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </ModalFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <ModalBody className="flex flex-col gap-4">
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <Input
                    label="Webhook Name"
                    placeholder="e.g. ERP Order Sync"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    isInvalid={Boolean(errors.name)}
                    hint={errors.name?.message}
                  />
                )}
              />

              <Controller
                name="url"
                control={control}
                render={({ field }) => (
                  <Input
                    label="Endpoint URL"
                    placeholder="https://example.com/webhooks/zooba"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    isInvalid={Boolean(errors.url)}
                    hint={
                      errors.url?.message ??
                      "Must be a public HTTP/HTTPS URL (private/loopback IPs are blocked)."
                    }
                  />
                )}
              />

              <div className="flex flex-col gap-2">
                <span className="text-body-2-medium text-text-primary">
                  Subscribed Events
                </span>
                <div className="grid grid-cols-1 gap-2 rounded-2xl border border-border-button-default bg-background-secondary-default p-3 sm:grid-cols-2">
                  {EVENT_OPTIONS.map((evt) => (
                    <Checkbox
                      key={evt.value}
                      size="sm"
                      isSelected={selectedEvents.includes(evt.value)}
                      onChange={(checked) => toggleEvent(evt.value, checked)}
                    >
                      <span className="font-mono text-caption-1-regular">
                        {evt.label}
                      </span>
                    </Checkbox>
                  ))}
                </div>
                {errors.events && (
                  <span className="text-caption-1-regular text-text-error-primary">
                    {errors.events.message}
                  </span>
                )}
              </div>

              {!editingWebhook && (
                <Controller
                  name="secret"
                  control={control}
                  render={({ field }) => (
                    <Input
                      label="Custom Signing Secret (Optional)"
                      placeholder="Leave blank to auto-generate whsec_..."
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      isInvalid={Boolean(errors.secret)}
                      hint={errors.secret?.message}
                    />
                  )}
                />
              )}
            </ModalBody>

            <ModalFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                isDisabled={isSubmitting}
              >
                {isSubmitting
                  ? "Saving..."
                  : editingWebhook
                    ? "Save Changes"
                    : "Create Webhook"}
              </Button>
            </ModalFooter>
          </form>
        )}
      </ModalDialog>
    </Modal>
  );
}
