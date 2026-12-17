"use client";

import { useState } from "react";
import {
  RiAddLine,
  RiDeleteBin6Line,
  RiFileTextLine,
  RiFolderAddLine,
  RiFolderLine,
  RiUploadCloud2Line,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { FileUpload, formatFileSize } from "@/components/base/file-upload/file-upload";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { toast } from "@/components/base/toast/toast";
import { cx } from "@/utils/cx";

export interface UploadedFileItem {
  id: string;
  folderId: string;
  name: string;
  size: string;
  updatedAt: string;
}

export interface FolderItem {
  id: string;
  name: string;
}

const DEFAULT_FOLDERS: FolderItem[] = [
  { id: "f-specs", name: "Project Specs" },
  { id: "f-design", name: "Design Tokens & Figma" },
  { id: "f-assets", name: "Uploaded Assets" },
];

const DEFAULT_FILES: UploadedFileItem[] = [
  { id: "fl-1", folderId: "f-specs", name: "architecture-v2.pdf", size: "1.4 MB", updatedAt: "Today" },
  { id: "fl-2", folderId: "f-specs", name: "api-contract.xlsx", size: "420 KB", updatedAt: "Yesterday" },
  { id: "fl-3", folderId: "f-design", name: "brand-tokens.png", size: "860 KB", updatedAt: "2d ago" },
  { id: "fl-4", folderId: "f-assets", name: "hero-banner.jpg", size: "2.1 MB", updatedAt: "3d ago" },
];

export interface FilesManagerPanelProps {
  title?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Reusable Folders & Uploaded Files manager with create-folder and add-file flows.
 */
export function FilesManagerPanel({
  title = "Folders & Uploaded Files",
  subtitle = "Browse folders, create new directories, and upload project files.",
  className,
}: FilesManagerPanelProps) {
  const [folders, setFolders] = useState<FolderItem[]>(DEFAULT_FOLDERS);
  const [files, setFiles] = useState<UploadedFileItem[]>(DEFAULT_FILES);
  const [activeFolderId, setActiveFolderId] = useState<string>("all");
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const visibleFiles =
    activeFolderId === "all"
      ? files
      : files.filter((f) => f.folderId === activeFolderId);

  const handleCreateFolder = () => {
    const clean = newFolderName.trim();
    if (!clean) {
      toast.error("Folder name is required");
      return;
    }
    const created: FolderItem = { id: `f-${Date.now()}`, name: clean };
    setFolders((prev) => [...prev, created]);
    setActiveFolderId(created.id);
    setNewFolderName("");
    setFolderModalOpen(false);
    toast.success("Folder created", { description: clean });
  };

  const handleUploadComplete = (file: File) => {
    const targetFolder = activeFolderId === "all" ? folders[0]?.id ?? "f-assets" : activeFolderId;
    const item: UploadedFileItem = {
      id: `fl-${Date.now()}`,
      folderId: targetFolder,
      name: file.name,
      size: formatFileSize(file.size),
      updatedAt: "Just now",
    };
    setFiles((prev) => [item, ...prev]);
    setUploadModalOpen(false);
    toast.success("File added", { description: `${file.name} uploaded` });
  };

  const folderNameFor = (id: string) => folders.find((f) => f.id === id)?.name ?? "General";

  return (
    <section
      className={cx(
        "flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-title-2-medium text-text-primary">{title}</h2>
          <p className="text-body-regular text-text-secondary">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiFolderAddLine}
            onClick={() => setFolderModalOpen(true)}
          >
            New folder
          </Button>
          <Button
            variant="primary"
            size="small"
            leadingIcon={RiUploadCloud2Line}
            onClick={() => setUploadModalOpen(true)}
          >
            Add files
          </Button>
        </div>
      </div>

      {/* Folders Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveFolderId("all")}
          className={cx(
            "flex items-center justify-between rounded-2xl border p-3.5 text-start transition-colors focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
            activeFolderId === "all"
              ? "border-accent-500 bg-background-secondary-default"
              : "border-separator-border bg-background-primary-default hover:bg-background-primary-hover",
          )}
        >
          <div className="flex items-center gap-2.5">
            <RiFolderLine className="size-5 text-foreground-icon-primary" aria-hidden />
            <span className="text-body-medium text-text-primary">All Files</span>
          </div>
          <Chip variant="subtle" color="neutral">
            {files.length}
          </Chip>
        </button>

        {folders.map((folder) => {
          const count = files.filter((f) => f.folderId === folder.id).length;
          return (
            <button
              key={folder.id}
              type="button"
              onClick={() => setActiveFolderId(folder.id)}
              className={cx(
                "flex items-center justify-between rounded-2xl border p-3.5 text-start transition-colors focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
                activeFolderId === folder.id
                  ? "border-accent-500 bg-background-secondary-default"
                  : "border-separator-border bg-background-primary-default hover:bg-background-primary-hover",
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <RiFolderLine className="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden />
                <span className="truncate text-body-medium text-text-primary">{folder.name}</span>
              </div>
              <Chip variant="subtle" color="neutral">
                {count}
              </Chip>
            </button>
          );
        })}
      </div>

      {/* Files List */}
      <div className="flex flex-col divide-y divide-separator-border rounded-2xl border border-separator-border bg-background-secondary-default">
        {visibleFiles.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-8 text-center">
            <p className="text-body-regular text-text-tertiary">
              No files in this folder yet.
            </p>
            <Button
              variant="secondary"
              size="small"
              leadingIcon={RiAddLine}
              onClick={() => setUploadModalOpen(true)}
            >
              Upload file
            </Button>
          </div>
        ) : (
          visibleFiles.map((file) => (
            <div
              key={file.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <RiFileTextLine className="size-5 text-foreground-icon-secondary" aria-hidden />
                <div>
                  <p className="text-body-medium text-text-primary">{file.name}</p>
                  <p className="text-caption-1-regular text-text-tertiary">
                    {folderNameFor(file.folderId)} · {file.size} · {file.updatedAt}
                  </p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="small"
                iconOnly
                leadingIcon={RiDeleteBin6Line}
                aria-label={`Delete ${file.name}`}
                onClick={() => {
                  setFiles((prev) => prev.filter((f) => f.id !== file.id));
                  toast("File removed", { description: file.name });
                }}
              />
            </div>
          ))
        )}
      </div>

      {/* Create Folder Modal */}
      <Modal isOpen={folderModalOpen} onOpenChange={setFolderModalOpen}>
        {({ close }) => (
          <>
            <ModalHeader
              title="Create new folder"
              description="Organize uploaded documents and project assets."
            />
            <ModalBody>
              <Input
                label="Folder name"
                placeholder="e.g. Sprint 4 Deliverables"
                value={newFolderName}
                onChange={(val) => setNewFolderName(val)}
              />
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleCreateFolder}>
                Create folder
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>

      {/* Upload File Modal */}
      <Modal isOpen={uploadModalOpen} onOpenChange={setUploadModalOpen}>
        {({ close }) => (
          <>
            <ModalHeader
              title="Add files"
              description={`Uploading to: ${activeFolderId === "all" ? folderNameFor(folders[0]?.id ?? "") : folderNameFor(activeFolderId)}`}
            />
            <ModalBody>
              <FileUpload
                allowedExtensions={["pdf", "jpg", "jpeg", "png", "xlsx", "docx", "fig"]}
                onUploadComplete={handleUploadComplete}
              />
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>
                Close
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>
    </section>
  );
}
