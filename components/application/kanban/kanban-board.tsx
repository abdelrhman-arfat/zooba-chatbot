"use client";

import { RiAddLine, RiCheckLine, RiCloseLine, RiDraggable } from "@remixicon/react";
import { motion, useReducedMotion } from "motion/react";
import { useState, type DragEvent, type ReactNode } from "react";

import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";

export interface KanbanColumnDef {
  id: string;
  title: string;
  color?: ChipColor;
  limit?: number;
}

export interface KanbanItemBase {
  id: string;
  columnId: string;
}

export interface KanbanBoardProps<T extends KanbanItemBase> {
  columns: KanbanColumnDef[];
  items: T[];
  renderCard: (item: T, state: { isDragging: boolean; isSelected: boolean }) => ReactNode;
  onMoveItem: (itemId: string, toColumnId: string, toIndex?: number) => void;
  onAddItem?: (columnId: string, title: string) => void;
  selectedItemId?: string | null;
  onSelectItem?: (item: T) => void;
  emptyColumnLabel?: string;
  className?: string;
}

/**
 * Reusable drag-and-drop Kanban board primitive built with BoardUI tokens.
 * Supports dragging cards across columns, reordering within a column,
 * inline card creation, and keyboard/click card selection.
 */
export function KanbanBoard<T extends KanbanItemBase>({
  columns,
  items,
  renderCard,
  onMoveItem,
  onAddItem,
  selectedItemId,
  onSelectItem,
  emptyColumnLabel = "Drop cards here",
  className,
}: KanbanBoardProps<T>) {
  const reduceMotion = useReducedMotion();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [overColumnId, setOverColumnId] = useState<string | null>(null);
  const [overItemId, setOverItemId] = useState<string | null>(null);
  const [addingColumnId, setAddingColumnId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

  const handleDragStart = (event: DragEvent<HTMLDivElement>, itemId: string) => {
    setDraggedId(itemId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", itemId);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setOverColumnId(null);
    setOverItemId(null);
  };

  const handleColumnDragOver = (event: DragEvent<HTMLDivElement>, columnId: string) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overColumnId !== columnId) setOverColumnId(columnId);
  };

  const handleCardDragOver = (
    event: DragEvent<HTMLDivElement>,
    columnId: string,
    targetItemId: string,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    if (overColumnId !== columnId) setOverColumnId(columnId);
    if (overItemId !== targetItemId) setOverItemId(targetItemId);
  };

  const handleDropOnColumn = (event: DragEvent<HTMLDivElement>, columnId: string) => {
    event.preventDefault();
    const itemId = draggedId || event.dataTransfer.getData("text/plain");
    if (itemId) onMoveItem(itemId, columnId);
    handleDragEnd();
  };

  const handleDropOnCard = (
    event: DragEvent<HTMLDivElement>,
    columnId: string,
    targetIndex: number,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    const itemId = draggedId || event.dataTransfer.getData("text/plain");
    if (itemId) onMoveItem(itemId, columnId, targetIndex);
    handleDragEnd();
  };

  const submitNewItem = (columnId: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed || !onAddItem) return;
    onAddItem(columnId, trimmed);
    setNewTitle("");
    setAddingColumnId(null);
  };

  return (
    <div className={cx("grid gap-4 md:grid-cols-2 xl:grid-cols-4", className)}>
      {columns.map((col) => {
        const colItems = items.filter((item) => item.columnId === col.id);
        const isColumnOver = overColumnId === col.id;
        const isAdding = addingColumnId === col.id;

        return (
          <div
            key={col.id}
            onDragOver={(e) => handleColumnDragOver(e, col.id)}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setOverColumnId((prev) => (prev === col.id ? null : prev));
                setOverItemId(null);
              }
            }}
            onDrop={(e) => handleDropOnColumn(e, col.id)}
            className={cx(
              "flex min-h-[240px] flex-col gap-3 rounded-2xl border p-3 transition-colors duration-150",
              isColumnOver
                ? "border-accent-500 bg-accent-50/40 dark:bg-accent-950/25"
                : "border-separator-border bg-background-secondary-default",
            )}
          >
            {/* Column header */}
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <Chip variant="subtle" color={col.color ?? "gray"}>
                  {col.title}
                </Chip>
                <span className="text-caption-1-semibold text-text-tertiary tabular-nums">
                  {colItems.length}
                  {col.limit ? `/${col.limit}` : ""}
                </span>
              </div>

              {onAddItem && (
                <button
                  type="button"
                  aria-label={`Add card to ${col.title}`}
                  onClick={() => {
                    setAddingColumnId(isAdding ? null : col.id);
                    setNewTitle("");
                  }}
                  className="flex size-6 cursor-pointer items-center justify-center rounded-lg text-foreground-icon-tertiary transition-colors hover:bg-background-primary-default hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none"
                >
                  <RiAddLine className="size-4" aria-hidden />
                </button>
              )}
            </div>

            {/* Inline add form */}
            {isAdding && onAddItem && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitNewItem(col.id);
                }}
                className="flex flex-col gap-2 rounded-xl border border-border-button-default bg-background-primary-default p-2.5 shadow-xs"
              >
                <Input
                  aria-label={`New ${col.title} card title`}
                  placeholder="Card title…"
                  value={newTitle}
                  onChange={(val) => setNewTitle(val)}
                  autoFocus
                />
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    iconOnly
                    leadingIcon={RiCloseLine}
                    aria-label="Cancel"
                    onClick={() => setAddingColumnId(null)}
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="xs"
                    leadingIcon={RiCheckLine}
                    isDisabled={newTitle.trim().length === 0}
                  >
                    Add
                  </Button>
                </div>
              </form>
            )}

            {/* Cards */}
            <div className="flex flex-1 flex-col gap-2.5">
              {colItems.length === 0 ? (
                <div
                  className={cx(
                    "flex flex-1 items-center justify-center rounded-xl border border-dashed p-4 text-center text-caption-1-regular transition-colors",
                    isColumnOver
                      ? "border-accent-500 text-accent-600 dark:text-accent-300"
                      : "border-border-button-default text-text-tertiary",
                  )}
                >
                  {emptyColumnLabel}
                </div>
              ) : (
                colItems.map((item, idx) => {
                  const isDragging = draggedId === item.id;
                  const isSelected = selectedItemId === item.id;
                  const isDropTarget = overItemId === item.id && draggedId !== item.id;

                  return (
                    <motion.div
                      key={item.id}
                      layout={!reduceMotion}
                      transition={{ duration: 0.18 }}
                      draggable
                      onDragStart={(e) =>
                        handleDragStart(e as unknown as DragEvent<HTMLDivElement>, item.id)
                      }
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) =>
                        handleCardDragOver(e as unknown as DragEvent<HTMLDivElement>, col.id, item.id)
                      }
                      onDrop={(e) =>
                        handleDropOnCard(e as unknown as DragEvent<HTMLDivElement>, col.id, idx)
                      }
                      onClick={() => onSelectItem?.(item)}
                      role={onSelectItem ? "button" : undefined}
                      tabIndex={onSelectItem ? 0 : undefined}
                      onKeyDown={(e) => {
                        if (onSelectItem && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          onSelectItem(item);
                        }
                      }}
                      className={cx(
                        "group relative cursor-grab rounded-xl border bg-background-primary-default p-3 text-start transition-all duration-150 active:cursor-grabbing",
                        "hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
                        isDragging && "scale-[0.98] opacity-45",
                        isSelected
                          ? "border-accent-500 shadow-xs"
                          : isDropTarget
                            ? "border-accent-400 ring-2 ring-accent-500/20"
                            : "border-separator-border",
                      )}
                    >
                      <span
                        aria-hidden
                        className="pointer-events-none absolute top-2.5 end-2.5 text-foreground-icon-quaternary opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <RiDraggable className="size-3.5" />
                      </span>
                      {renderCard(item, { isDragging, isSelected })}
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
