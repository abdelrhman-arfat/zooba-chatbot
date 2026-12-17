"use client";

import { useState } from "react";
import axios from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  RiAddLine,
  RiCheckLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiEditLine,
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
import type { SerializedCategory } from "@/lib/services/category.service";
import {
  categoryInputSchema,
  type CategoryInput,
} from "@/types/domain/product.schema";

export interface CategoryManagerDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  categories: SerializedCategory[];
}

/**
 * Modal dialog for creating, renaming, and deleting flat workspace categories.
 */
export function CategoryManagerDialog({
  isOpen,
  onOpenChange,
  categories,
}: CategoryManagerDialogProps) {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: { name: "", description: "" },
  });

  const invalidateCatalog = () => {
    void queryClient.invalidateQueries({ queryKey: ["categories"] });
    void queryClient.invalidateQueries({ queryKey: ["products"] });
    void queryClient.invalidateQueries({ queryKey: ["services"] });
  };

  async function onCreate(values: CategoryInput) {
    try {
      await axios.post("/api/categories", values);
      toast.success(`Category "${values.name}" created`);
      reset();
      invalidateCatalog();
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to create category";
      toast.error(message);
    }
  }

  const updateMutation = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      await axios.patch(`/api/categories/${id}`, { name });
    },
    onSuccess: () => {
      toast.success("Category updated");
      setEditingId(null);
      setEditingName("");
      invalidateCatalog();
    },
    onError: (error) => {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to update category";
      toast.error(message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/categories/${id}`);
    },
    onSuccess: () => {
      toast.success("Category deleted");
      invalidateCatalog();
    },
    onError: (error) => {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to delete category";
      toast.error(message);
    },
  });

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="md">
      <ModalDialog>
        <ModalHeader
          title="Manage Categories"
          description="Organize your products and services with flat workspace categories."
        />

        <ModalBody className="flex flex-col gap-5">
          <form
            onSubmit={handleSubmit(onCreate)}
            className="flex items-start gap-2"
          >
            <div className="flex-1">
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <Input
                    aria-label="New category name"
                    placeholder="New category name..."
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    isInvalid={Boolean(errors.name)}
                    errorMessage={errors.name?.message}
                    isDisabled={isSubmitting}
                  />
                )}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              leadingIcon={RiAddLine}
              disabled={isSubmitting}
            >
              Add
            </Button>
          </form>

          {categories.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-separator-border bg-background-secondary-default p-6 text-center text-body-regular text-text-secondary">
              No categories yet. Add one above to group your catalog.
            </p>
          ) : (
            <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
              {categories.map((category) => {
                const isEditing = editingId === category.id;
                return (
                  <li
                    key={category.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-secondary-default px-3 py-2"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-2">
                        <Input
                          aria-label="Edit category name"
                          value={editingName}
                          onChange={setEditingName}
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          size="small"
                          variant="primary"
                          iconOnly
                          leadingIcon={RiCheckLine}
                          aria-label="Save category"
                          disabled={
                            !editingName.trim() || updateMutation.isPending
                          }
                          onClick={() =>
                            updateMutation.mutate({
                              id: category.id,
                              name: editingName.trim(),
                            })
                          }
                        />
                        <Button
                          type="button"
                          size="small"
                          variant="ghost"
                          iconOnly
                          leadingIcon={RiCloseLine}
                          aria-label="Cancel edit"
                          onClick={() => {
                            setEditingId(null);
                            setEditingName("");
                          }}
                        />
                      </div>
                    ) : (
                      <>
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate text-body-medium text-text-primary">
                            {category.name}
                          </span>
                          <span className="truncate text-caption-1-regular text-text-tertiary">
                            /{category.slug}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="small"
                            variant="ghost"
                            iconOnly
                            leadingIcon={RiEditLine}
                            aria-label={`Rename ${category.name}`}
                            onClick={() => {
                              setEditingId(category.id);
                              setEditingName(category.name);
                            }}
                          />
                          <Button
                            type="button"
                            size="small"
                            variant="ghost"
                            iconOnly
                            leadingIcon={RiDeleteBinLine}
                            aria-label={`Delete ${category.name}`}
                            disabled={deleteMutation.isPending}
                            onClick={() => deleteMutation.mutate(category.id)}
                          />
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </ModalBody>

        <ModalFooter>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Done
          </Button>
        </ModalFooter>
      </ModalDialog>
    </Modal>
  );
}
