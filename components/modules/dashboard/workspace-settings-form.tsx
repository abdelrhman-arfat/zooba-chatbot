"use client";

import { useRouter } from "next/navigation";
import axios from "axios";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";
import { RiBuildingLine, RiCheckLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";

const workspaceSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required")
    .max(80, "Workspace name must be 80 characters or less"),
});

type WorkspaceSettingsValues = z.infer<typeof workspaceSettingsSchema>;

export interface WorkspaceSettingsFormProps {
  workspaceId: string;
  initialName: string;
}

/**
 * Form for editing the active workspace display name.
 */
export function WorkspaceSettingsForm({
  workspaceId,
  initialName,
}: WorkspaceSettingsFormProps) {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<WorkspaceSettingsValues>({
    resolver: zodResolver(workspaceSettingsSchema),
    defaultValues: { name: initialName },
  });

  async function onSubmit(values: WorkspaceSettingsValues) {
    try {
      const response = await axios.patch<{
        workspace: { id: string; name: string };
      }>("/api/workspace", { name: values.name });

      reset({ name: response.data.workspace.name });
      toast.success("Workspace settings updated");
      router.refresh();
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to update workspace settings";
      toast.error(message);
    }
  }

  return (
    <section className="max-w-2xl rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div className="mb-6 flex flex-col gap-1">
        <h2 className="text-title-3-semibold text-text-primary">
          Workspace Settings
        </h2>
        <p className="text-body-regular text-text-secondary">
          Configure the display name for your active workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <Controller
          name="name"
          control={control}
          render={({ field }) => (
            <Input
              label="Workspace Name"
              placeholder="My Workspace"
              hint={`Workspace ID: ${workspaceId}`}
              leadingIcon={RiBuildingLine}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              isInvalid={Boolean(errors.name)}
              errorMessage={errors.name?.message}
              isDisabled={isSubmitting}
              isRequired
            />
          )}
        />

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            size="medium"
            disabled={!isDirty || isSubmitting}
            onClick={() => reset({ name: initialName })}
          >
            Reset
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="medium"
            leadingIcon={RiCheckLine}
            disabled={!isDirty || isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </section>
  );
}
