"use client";

import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  RiCheckLine,
  RiFileTextLine,
  RiRefreshLine,
  RiUploadCloud2Line,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import {
  Modal,
  ModalBody,
  ModalDialog,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Select, SelectItem } from "@/components/base/select/select";
import type {
  ExtractedProduct,
  ProductExtractionResult,
  ProductFieldKey,
} from "@/lib/ingestion/product-extractor";

const FIELD_OPTIONS: Array<{ id: ProductFieldKey; label: string }> = [
  { id: "name", label: "Product Name" },
  { id: "price", label: "Price" },
  { id: "currency", label: "Currency" },
  { id: "sku", label: "SKU / Code" },
  { id: "categoryName", label: "Category" },
  { id: "shortDescription", label: "Short Description" },
  { id: "description", label: "Description" },
  { id: "variants", label: "Variants" },
  { id: "status", label: "Status" },
  { id: "imageUrl", label: "Image URL" },
  { id: "ignore", label: "Ignore Column" },
];

type ProductExtractResponse = ProductExtractionResult & {
  alreadyProcessed?: boolean;
  fileHash?: string;
  previousFileName?: string;
  processedAt?: string;
};

export interface ProductImportDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}

/**
 * Modal tool for extracting products from PDF catalogs or arbitrary CSV designs.
 */
export function ProductImportDialog({
  isOpen,
  onOpenChange,
  onImported,
}: ProductImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ProductExtractResponse | null>(null);
  const [mapping, setMapping] = useState<Record<string, ProductFieldKey>>({});
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [isExtracting, setIsExtracting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const resetState = () => {
    setFile(null);
    setResult(null);
    setMapping({});
    setSelectedIndices(new Set());
  };

  const runExtraction = async (
    targetFile: File,
    overrideMapping?: Record<string, ProductFieldKey>
  ) => {
    setIsExtracting(true);
    try {
      const formData = new FormData();
      formData.append("file", targetFile);
      if (overrideMapping) {
        formData.append("columnMapping", JSON.stringify(overrideMapping));
      }
      const { data } = await axios.post<ProductExtractResponse>(
        "/api/products/extract",
        formData
      );
      setResult(data);
      setMapping(data.columnMapping);
      setSelectedIndices(new Set(data.products.map((_, idx) => idx)));
      if (data.alreadyProcessed) {
        toast.info(
          `This file was already imported (${data.previousFileName ?? "same content"}) and was ignored.`
        );
      } else if (data.products.length === 0) {
        toast.warning("No products detected. Adjust CSV mapping or check file.");
      }
    } catch (error) {
      const msg = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error
        : undefined;
      toast.error(msg ?? "Failed to extract products from file");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleFileChange = (nextFile: File | null) => {
    setFile(nextFile);
    setResult(null);
    if (nextFile) {
      void runExtraction(nextFile);
    }
  };

  const toggleIndex = (idx: number) => {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleImport = async () => {
    if (!result) return;
    const chosen: ExtractedProduct[] = result.products.filter((_, idx) =>
      selectedIndices.has(idx)
    );
    if (chosen.length === 0) {
      toast.error("Select at least one product to import");
      return;
    }

    setIsImporting(true);
    try {
      const { data } = await axios.post<{
        ignored?: boolean;
        createdCount: number;
        failedCount: number;
      }>("/api/products/import", {
        products: chosen,
        ...(result.fileHash ? { fileHash: result.fileHash } : {}),
        ...(file
          ? {
              fileName: file.name,
              fileSize: file.size,
              mimeType: file.type || undefined,
            }
          : {}),
      });
      if (data.ignored) {
        toast.info("This file was already imported and was ignored.");
      } else {
        toast.success(
          `Imported ${data.createdCount} product${data.createdCount === 1 ? "" : "s"}${
            data.failedCount > 0 ? ` (${data.failedCount} failed)` : ""
          }`
        );
        onImported();
      }
      resetState();
      onOpenChange(false);
    } catch (error) {
      const msg = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error
        : undefined;
      toast.error(msg ?? "Failed to import products");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) resetState();
        onOpenChange(open);
      }}
    >
      <ModalDialog className="max-w-4xl">
        <ModalHeader
          title="Import Products from PDF or CSV"
          description="Upload any CSV layout or PDF catalog. CSV columns are mapped dynamically and can be adjusted before import."
        />
        <ModalBody className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border-button-default bg-background-secondary-default p-5 text-center transition hover:bg-background-secondary-hover">
              <RiUploadCloud2Line className="size-6 text-foreground-icon-secondary" />
              <div className="flex flex-col gap-0.5">
                <span className="text-body-medium text-text-primary">
                  {file && file.name.toLowerCase().endsWith(".csv")
                    ? file.name
                    : "Import Custom CSV"}
                </span>
                <span className="text-caption-1-regular text-text-tertiary">
                  Any delimiter or column layout (.csv)
                </span>
              </div>
              <input
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={(e) => {
                  const selected = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  handleFileChange(selected);
                }}
              />
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border-button-default bg-background-secondary-default p-5 text-center transition hover:bg-background-secondary-hover">
              <RiFileTextLine className="size-6 text-foreground-icon-secondary" />
              <div className="flex flex-col gap-0.5">
                <span className="text-body-medium text-text-primary">
                  {file && file.name.toLowerCase().endsWith(".pdf")
                    ? file.name
                    : "Import PDF Catalog"}
                </span>
                <span className="text-caption-1-regular text-text-tertiary">
                  Extract products from PDF (.pdf)
                </span>
              </div>
              <input
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                onChange={(e) => {
                  const selected = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  handleFileChange(selected);
                }}
              />
            </label>
          </div>

          {isExtracting && (
            <div className="rounded-xl border border-border-button-default bg-background-secondary-default p-3 text-body-2-regular text-text-secondary">
              Extracting products from {file?.name ?? "file"}...
            </div>
          )}

          {result?.alreadyProcessed && (
            <div className="rounded-xl border border-border-button-default bg-background-secondary-default p-3 text-body-2-regular text-text-secondary">
              This file ({result.previousFileName ?? file?.name}) was already imported and was ignored.
            </div>
          )}

          {result?.warnings && result.warnings.length > 0 && (
            <div className="rounded-xl border border-border-button-default bg-background-secondary-default p-3 text-caption-1-regular text-text-secondary">
              {result.warnings.slice(0, 3).map((w, idx) => (
                <p key={idx}>{w}</p>
              ))}
            </div>
          )}

          {result?.fileType === "csv" && result.detectedColumns.length > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl border border-border-button-default p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-2-semibold text-text-primary">
                  Dynamic CSV Column Mapping
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  leadingIcon={RiRefreshLine}
                  isDisabled={isExtracting || !file}
                  onClick={() => file && void runExtraction(file, mapping)}
                >
                  Apply Mapping
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {result.detectedColumns.map((col) => (
                  <div
                    key={col}
                    className="flex flex-col gap-1 rounded-xl bg-background-secondary-default p-2.5"
                  >
                    <span className="truncate text-caption-1-semibold text-text-secondary">
                      {col}
                    </span>
                    <Select
                      aria-label={`Map column ${col}`}
                      selectedKey={mapping[col] ?? "ignore"}
                      onSelectionChange={(key) => {
                        if (typeof key === "string") {
                          setMapping((prev) => ({
                            ...prev,
                            [col]: key as ProductFieldKey,
                          }));
                        }
                      }}
                    >
                      {FIELD_OPTIONS.map((opt) => (
                        <SelectItem key={opt.id} id={opt.id}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result && result.products.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-body-2-semibold text-text-primary">
                  Extracted Preview ({selectedIndices.size} / {result.products.length} selected)
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    if (selectedIndices.size === result.products.length) {
                      setSelectedIndices(new Set());
                    } else {
                      setSelectedIndices(new Set(result.products.map((_, i) => i)));
                    }
                  }}
                >
                  {selectedIndices.size === result.products.length
                    ? "Deselect All"
                    : "Select All"}
                </Button>
              </div>

              <div className="max-h-64 overflow-auto rounded-xl border border-border-table">
                <table className="w-full text-start text-body-2-regular">
                  <thead className="bg-background-secondary-default text-caption-1-semibold text-text-secondary">
                    <tr>
                      <th className="p-2.5 text-start">Use</th>
                      <th className="p-2.5 text-start">Name</th>
                      <th className="p-2.5 text-start">Price</th>
                      <th className="p-2.5 text-start">SKU</th>
                      <th className="p-2.5 text-start">Category</th>
                      <th className="p-2.5 text-start">Variants</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.products.map((item, idx) => (
                      <tr
                        key={`${item.name}-${idx}`}
                        className="border-t border-separator-border"
                      >
                        <td className="p-2.5">
                          <input
                            type="checkbox"
                            checked={selectedIndices.has(idx)}
                            onChange={() => toggleIndex(idx)}
                            aria-label={`Select ${item.name}`}
                          />
                        </td>
                        <td className="p-2.5 font-medium text-text-primary">
                          <div className="flex items-center gap-1.5">
                            <RiFileTextLine className="size-4 shrink-0 text-foreground-icon-tertiary" />
                            <span className="truncate max-w-48">{item.name}</span>
                          </div>
                        </td>
                        <td className="p-2.5 text-text-secondary">
                          {item.price} {item.currency}
                        </td>
                        <td className="p-2.5 text-text-tertiary">
                          {item.sku ?? "—"}
                        </td>
                        <td className="p-2.5 text-text-secondary">
                          {item.categoryName ?? "—"}
                        </td>
                        <td className="p-2.5 text-text-tertiary">
                          {item.variants.length > 0
                            ? `${item.variants.length} variant(s)`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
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
            type="button"
            variant="primary"
            leadingIcon={RiCheckLine}
            isDisabled={isExtracting || isImporting || selectedIndices.size === 0}
            onClick={() => void handleImport()}
          >
            {isImporting
              ? "Importing..."
              : `Import ${selectedIndices.size} Product${selectedIndices.size === 1 ? "" : "s"}`}
          </Button>
        </ModalFooter>
      </ModalDialog>
    </Modal>
  );
}
