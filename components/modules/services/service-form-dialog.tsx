"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { RiAddLine, RiCloseLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalDialog,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Select, SelectItem } from "@/components/base/select/select";
import { Textarea } from "@/components/base/textarea/textarea";
import type { SerializedCategory } from "@/lib/services/category.service";
import type { SerializedService } from "@/lib/services/service-catalog.service";
import {
  serviceInputSchema,
  type ServiceInput,
} from "@/types/domain/service.schema";

export interface ServiceFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  service: SerializedService | null;
  categories: SerializedCategory[];
  onSaved: () => void;
}

/**
 * Create/Edit Service modal with pricingType handling and deliverables/requirements lists.
 */
export function ServiceFormDialog({
  isOpen,
  onOpenChange,
  service,
  categories,
  onSaved,
}: ServiceFormDialogProps) {
  const isEditing = Boolean(service);
  const [deliverableDraft, setDeliverableDraft] = useState("");
  const [requirementDraft, setRequirementDraft] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ServiceInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(serviceInputSchema) as any,
    defaultValues: {
      name: "",
      shortDescription: "",
      description: "",
      pricingType: "FIXED",
      basePrice: 0,
      currency: "USD",
      durationEstimate: "",
      categoryId: "",
      status: "ACTIVE",
      deliverables: [],
      requirements: [],
      imageUrl: "",
    },
  });

  const pricingType = watch("pricingType");
  const deliverables = watch("deliverables") ?? [];
  const requirements = watch("requirements") ?? [];

  useEffect(() => {
    if (!isOpen) return;
    setDeliverableDraft("");
    setRequirementDraft("");
    if (service) {
      reset({
        name: service.name,
        shortDescription: service.shortDescription ?? "",
        description: service.description ?? "",
        pricingType: service.pricingType,
        basePrice: service.basePrice,
        currency: service.currency,
        durationEstimate: service.durationEstimate ?? "",
        categoryId: service.categoryId ?? "",
        status: service.status,
        deliverables: service.deliverables ?? [],
        requirements: service.requirements ?? [],
        imageUrl: service.imageUrl ?? "",
      });
    } else {
      reset({
        name: "",
        shortDescription: "",
        description: "",
        pricingType: "FIXED",
        basePrice: 0,
        currency: "USD",
        durationEstimate: "",
        categoryId: "",
        status: "ACTIVE",
        deliverables: [],
        requirements: [],
        imageUrl: "",
      });
    }
  }, [isOpen, service, reset]);

  function addStringItem(
    field: "deliverables" | "requirements",
    draft: string,
    clearDraft: () => void
  ) {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const current = field === "deliverables" ? deliverables : requirements;
    setValue(field, [...current, trimmed], { shouldDirty: true });
    clearDraft();
  }

  function removeStringItem(
    field: "deliverables" | "requirements",
    index: number
  ) {
    const current = field === "deliverables" ? deliverables : requirements;
    setValue(
      field,
      current.filter((_, idx) => idx !== index),
      { shouldDirty: true }
    );
  }

  async function onSubmit(values: ServiceInput) {
    try {
      if (isEditing && service) {
        await axios.patch(`/api/services/${service.id}`, values);
        toast.success(`"${values.name}" updated`);
      } else {
        await axios.post("/api/services", values);
        toast.success(`"${values.name}" created`);
      }
      onSaved();
      onOpenChange(false);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to save service";
      toast.error(message);
    }
  }

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="lg">
      <ModalDialog>
        <ModalHeader
          title={isEditing ? "Edit Service" : "Add Service"}
          description="Configure service pricing, deliverables, and customer requirements."
        />

        <ModalBody>
          <form
            id="service-form"
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <Input
                    label="Service Name"
                    placeholder="Custom T-Shirt Screen Printing"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    isInvalid={Boolean(errors.name)}
                    errorMessage={errors.name?.message}
                    isRequired
                  />
                )}
              />

              <Controller
                name="durationEstimate"
                control={control}
                render={({ field }) => (
                  <Input
                    label="Duration Estimate"
                    placeholder="3-5 business days"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              />

              <Controller
                name="pricingType"
                control={control}
                render={({ field }) => (
                  <Select
                    label="Pricing Type"
                    selectedKey={field.value}
                    onSelectionChange={(key) => field.onChange(String(key))}
                  >
                    <SelectItem id="FIXED">Fixed Price</SelectItem>
                    <SelectItem id="STARTING_FROM">Starting From</SelectItem>
                    <SelectItem id="CUSTOM_QUOTE">Custom Quote</SelectItem>
                  </Select>
                )}
              />

              {pricingType !== "CUSTOM_QUOTE" ? (
                <Controller
                  name="basePrice"
                  control={control}
                  render={({ field }) => (
                    <Input
                      label={
                        pricingType === "STARTING_FROM"
                          ? "Starting Price"
                          : "Fixed Price"
                      }
                      type="number"
                      value={
                        field.value === undefined ? "" : String(field.value)
                      }
                      onChange={(val) => {
                        if (!val.trim()) {
                          field.onChange(undefined);
                          return;
                        }
                        const num = Number.parseFloat(val);
                        field.onChange(Number.isNaN(num) ? undefined : num);
                      }}
                      isInvalid={Boolean(errors.basePrice)}
                      errorMessage={errors.basePrice?.message}
                      isRequired
                    />
                  )}
                />
              ) : (
                <Controller
                  name="currency"
                  control={control}
                  render={({ field }) => (
                    <Input
                      label="Currency"
                      placeholder="USD"
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              )}

              <Controller
                name="categoryId"
                control={control}
                render={({ field }) => (
                  <Select
                    label="Category"
                    placeholder="Select category"
                    selectedKey={field.value || "none"}
                    onSelectionChange={(key) =>
                      field.onChange(key === "none" ? "" : String(key))
                    }
                  >
                    <SelectItem id="none">Uncategorized</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} id={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </Select>
                )}
              />

              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <Select
                    label="Status"
                    selectedKey={field.value}
                    onSelectionChange={(key) => field.onChange(String(key))}
                  >
                    <SelectItem id="ACTIVE">Active</SelectItem>
                    <SelectItem id="INACTIVE">Inactive</SelectItem>
                  </Select>
                )}
              />
            </div>

            <Controller
              name="shortDescription"
              control={control}
              render={({ field }) => (
                <Input
                  label="Short Description"
                  placeholder="Bulk apparel printing with vector artwork setup"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                />
              )}
            />

            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <Textarea
                  label="Full Description"
                  rows={3}
                  placeholder="Scope of work, materials, and turnaround details..."
                  value={field.value ?? ""}
                  onChange={field.onChange}
                />
              )}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-secondary-default p-3">
                <span className="text-body-medium text-text-primary">
                  Deliverables
                </span>
                <div className="flex items-center gap-2">
                  <Input
                    aria-label="Add deliverable"
                    placeholder="e.g. Digital mockup proof"
                    value={deliverableDraft}
                    onChange={setDeliverableDraft}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    size="small"
                    variant="secondary"
                    iconOnly
                    leadingIcon={RiAddLine}
                    aria-label="Add deliverable"
                    onClick={() =>
                      addStringItem("deliverables", deliverableDraft, () =>
                        setDeliverableDraft("")
                      )
                    }
                  />
                </div>
                {deliverables.length > 0 ? (
                  <ul className="flex flex-col gap-1">
                    {deliverables.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-background-primary-default px-2.5 py-1.5 text-caption-1-regular text-text-primary"
                      >
                        <span className="truncate">{item}</span>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          iconOnly
                          leadingIcon={RiCloseLine}
                          aria-label={`Remove deliverable ${item}`}
                          onClick={() => removeStringItem("deliverables", idx)}
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-secondary-default p-3">
                <span className="text-body-medium text-text-primary">
                  Customer Requirements
                </span>
                <div className="flex items-center gap-2">
                  <Input
                    aria-label="Add requirement"
                    placeholder="e.g. High-res SVG or PNG logo"
                    value={requirementDraft}
                    onChange={setRequirementDraft}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    size="small"
                    variant="secondary"
                    iconOnly
                    leadingIcon={RiAddLine}
                    aria-label="Add requirement"
                    onClick={() =>
                      addStringItem("requirements", requirementDraft, () =>
                        setRequirementDraft("")
                      )
                    }
                  />
                </div>
                {requirements.length > 0 ? (
                  <ul className="flex flex-col gap-1">
                    {requirements.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-background-primary-default px-2.5 py-1.5 text-caption-1-regular text-text-primary"
                      >
                        <span className="truncate">{item}</span>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          iconOnly
                          leadingIcon={RiCloseLine}
                          aria-label={`Remove requirement ${item}`}
                          onClick={() => removeStringItem("requirements", idx)}
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          </form>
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
            form="service-form"
            variant="primary"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Create Service"}
          </Button>
        </ModalFooter>
      </ModalDialog>
    </Modal>
  );
}
