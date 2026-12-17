"use client";

import { useEffect } from "react";
import axios from "axios";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { RiAddLine, RiDeleteBinLine } from "@remixicon/react";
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
import type { SerializedProduct } from "@/lib/services/product.service";
import {
  productInputSchema,
  type ProductInput,
} from "@/types/domain/product.schema";

export interface ProductFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  product: SerializedProduct | null;
  categories: SerializedCategory[];
  onSaved: () => void;
}

/**
 * Create/Edit Product modal backed by shared Zod schema and dynamic variants editor.
 */
export function ProductFormDialog({
  isOpen,
  onOpenChange,
  product,
  categories,
  onSaved,
}: ProductFormDialogProps) {
  const isEditing = Boolean(product);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(productInputSchema) as any,
    defaultValues: {
      name: "",
      shortDescription: "",
      description: "",
      price: 0,
      currency: "USD",
      sku: "",
      categoryId: "",
      status: "ACTIVE",
      variants: [],
      imageUrl: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "variants",
  });

  useEffect(() => {
    if (!isOpen) return;
    if (product) {
      reset({
        name: product.name,
        shortDescription: product.shortDescription ?? "",
        description: product.description ?? "",
        price: product.price,
        currency: product.currency,
        sku: product.sku ?? "",
        categoryId: product.categoryId ?? "",
        status: product.status,
        variants: product.variants ?? [],
        imageUrl: product.imageUrl ?? "",
      });
    } else {
      reset({
        name: "",
        shortDescription: "",
        description: "",
        price: 0,
        currency: "USD",
        sku: "",
        categoryId: "",
        status: "ACTIVE",
        variants: [],
        imageUrl: "",
      });
    }
  }, [isOpen, product, reset]);

  async function onSubmit(values: ProductInput) {
    try {
      if (isEditing && product) {
        await axios.patch(`/api/products/${product.id}`, values);
        toast.success(`"${values.name}" updated`);
      } else {
        await axios.post("/api/products", values);
        toast.success(`"${values.name}" created`);
      }
      onSaved();
      onOpenChange(false);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to save product";
      toast.error(message);
    }
  }

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="lg">
      <ModalDialog>
        <ModalHeader
          title={isEditing ? "Edit Product" : "Add Product"}
          description="Changes to name, description, category, or variants automatically sync to Qdrant."
        />

        <ModalBody>
          <form
            id="product-form"
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <Input
                    label="Product Name"
                    placeholder="Cotton Crewneck T-Shirt"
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
                name="sku"
                control={control}
                render={({ field }) => (
                  <Input
                    label="SKU (optional)"
                    placeholder="TSH-BLK-001"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    isInvalid={Boolean(errors.sku)}
                    errorMessage={errors.sku?.message}
                  />
                )}
              />

              <Controller
                name="price"
                control={control}
                render={({ field }) => (
                  <Input
                    label="Price"
                    type="number"
                    value={String(field.value ?? 0)}
                    onChange={(value) => {
                      const num = Number.parseFloat(value);
                      field.onChange(Number.isNaN(num) ? 0 : num);
                    }}
                    onBlur={field.onBlur}
                    isInvalid={Boolean(errors.price)}
                    errorMessage={errors.price?.message}
                    isRequired
                  />
                )}
              />

              <Controller
                name="currency"
                control={control}
                render={({ field }) => (
                  <Input
                    label="Currency"
                    placeholder="USD"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    isInvalid={Boolean(errors.currency)}
                    errorMessage={errors.currency?.message}
                    isRequired
                  />
                )}
              />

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
                  placeholder="Heavyweight 240gsm organic cotton tee"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />

            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <Textarea
                  label="Full Description"
                  placeholder="Detailed product specifications, materials, care instructions..."
                  rows={3}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />

            <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
              <div className="flex items-center justify-between">
                <span className="text-body-medium text-text-primary">
                  Variants ({fields.length})
                </span>
                <Button
                  type="button"
                  size="small"
                  variant="secondary"
                  leadingIcon={RiAddLine}
                  onClick={() => append({ name: "", sku: "", price: undefined })}
                >
                  Add Variant
                </Button>
              </div>

              {fields.length === 0 ? (
                <p className="text-caption-1-regular text-text-secondary">
                  No variants added. Add sizes, colors, or editions if needed.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {fields.map((variantField, index) => (
                    <div
                      key={variantField.id}
                      className="grid grid-cols-1 items-start gap-2 rounded-xl border border-separator-border bg-background-primary-default p-3 sm:grid-cols-[1fr_120px_110px_auto]"
                    >
                      <Controller
                        name={`variants.${index}.name`}
                        control={control}
                        render={({ field }) => (
                          <Input
                            aria-label="Variant name"
                            placeholder="e.g. Black / Large"
                            value={field.value}
                            onChange={field.onChange}
                            isInvalid={Boolean(errors.variants?.[index]?.name)}
                            errorMessage={errors.variants?.[index]?.name?.message}
                          />
                        )}
                      />
                      <Controller
                        name={`variants.${index}.sku`}
                        control={control}
                        render={({ field }) => (
                          <Input
                            aria-label="Variant SKU"
                            placeholder="SKU"
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        )}
                      />
                      <Controller
                        name={`variants.${index}.price`}
                        control={control}
                        render={({ field }) => (
                          <Input
                            aria-label="Variant price"
                            type="number"
                            placeholder="Price"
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
                          />
                        )}
                      />
                      <Button
                        type="button"
                        size="small"
                        variant="ghost"
                        iconOnly
                        leadingIcon={RiDeleteBinLine}
                        aria-label="Remove variant"
                        onClick={() => remove(index)}
                      />
                    </div>
                  ))}
                </div>
              )}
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
            form="product-form"
            variant="primary"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Create Product"}
          </Button>
        </ModalFooter>
      </ModalDialog>
    </Modal>
  );
}
