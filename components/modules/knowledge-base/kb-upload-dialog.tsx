"use client";

import { useState } from "react";
import axios from "axios";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";
import { RiGlobalLine, RiUploadCloud2Line } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { FileUpload } from "@/components/base/file-upload/file-upload";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalDialog,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { MAX_UPLOAD_FILE_BYTES } from "@/lib/ingestion/constants";

const urlFormSchema = z.object({
  url: z
    .string()
    .trim()
    .url("Enter a valid HTTP or HTTPS URL")
    .refine(
      (value) => value.startsWith("http://") || value.startsWith("https://"),
      "Only HTTP and HTTPS URLs are allowed"
    ),
  name: z.string().trim().max(200, "Display name must be 200 characters or less").optional(),
});

type UrlFormValues = z.infer<typeof urlFormSchema>;

export interface KbUploadDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSourceCreated: () => void;
}

function getAxiosErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    return (
      (error.response?.data as { error?: string } | undefined)?.error ??
      error.message
    );
  }
  return error instanceof Error ? error.message : fallback;
}

/**
 * Modal dialog with tabs for uploading knowledge base files or adding a public URL.
 */
export function KbUploadDialog({
  isOpen,
  onOpenChange,
  onSourceCreated,
}: KbUploadDialogProps) {
  const [selectedTab, setSelectedTab] = useState<"file" | "url">("file");
  const [isUploadingFile, setIsUploadingFile] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UrlFormValues>({
    resolver: zodResolver(urlFormSchema),
    defaultValues: { url: "", name: "" },
  });

  async function handleFileUpload(file: File) {
    setIsUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      await axios.post("/api/sources/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(`"${file.name}" queued for ingestion`);
      onSourceCreated();
      onOpenChange(false);
    } catch (error) {
      toast.error(getAxiosErrorMessage(error, "Failed to upload file"));
    } finally {
      setIsUploadingFile(false);
    }
  }

  async function handleUrlSubmit(values: UrlFormValues) {
    try {
      await axios.post("/api/sources/url", {
        url: values.url,
        name: values.name || undefined,
      });
      toast.success("URL queued for ingestion");
      reset();
      onSourceCreated();
      onOpenChange(false);
    } catch (error) {
      toast.error(getAxiosErrorMessage(error, "Failed to add URL source"));
    }
  }

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="md">
      <ModalDialog>
        <ModalHeader
          title="Add Knowledge Source"
          description="Upload a document or ingest a public web page into your workspace knowledge base."
        />

        <ModalBody>
          <Tabs
            selectedKey={selectedTab}
            onSelectionChange={(key) => setSelectedTab(key as "file" | "url")}
          >
            <TabList aria-label="Source type">
              <Tab id="file" icon={RiUploadCloud2Line}>
                Upload File
              </Tab>
              <Tab id="url" icon={RiGlobalLine}>
                Add URL
              </Tab>
            </TabList>

            <TabPanel id="file" className="pt-4">
              <div className="flex flex-col gap-3">
                <FileUpload
                  allowedExtensions={["pdf", "docx", "txt", "md", "html"]}
                  maxBytes={MAX_UPLOAD_FILE_BYTES}
                  onUploadComplete={(file) => void handleFileUpload(file)}
                />
                <p className="text-caption-1-regular text-text-tertiary">
                  Supported formats: PDF, DOCX, TXT, Markdown, HTML (max 10 MB).
                  {isUploadingFile ? " Uploading..." : ""}
                </p>
              </div>
            </TabPanel>

            <TabPanel id="url" className="pt-4">
              <form
                id="kb-add-url-form"
                onSubmit={handleSubmit(handleUrlSubmit)}
                className="flex flex-col gap-4"
              >
                <Controller
                  name="url"
                  control={control}
                  render={({ field }) => (
                    <Input
                      label="Page URL"
                      placeholder="https://docs.example.com/return-policy"
                      leadingIcon={RiGlobalLine}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      isInvalid={Boolean(errors.url)}
                      errorMessage={errors.url?.message}
                      isDisabled={isSubmitting}
                      isRequired
                    />
                  )}
                />

                <Controller
                  name="name"
                  control={control}
                  render={({ field }) => (
                    <Input
                      label="Display Name (optional)"
                      placeholder="Return & Refund Policy"
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      isInvalid={Boolean(errors.name)}
                      errorMessage={errors.name?.message}
                      isDisabled={isSubmitting}
                    />
                  )}
                />
              </form>
            </TabPanel>
          </Tabs>
        </ModalBody>

        <ModalFooter>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          {selectedTab === "url" ? (
            <Button
              type="submit"
              form="kb-add-url-form"
              variant="primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Queueing..." : "Ingest URL"}
            </Button>
          ) : null}
        </ModalFooter>
      </ModalDialog>
    </Modal>
  );
}
