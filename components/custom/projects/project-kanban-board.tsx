"use client";

import { useState } from "react";
import {
  RiChat3Line,
  RiCloseLine,
  RiKanbanView,
  RiSendPlane2Line,
  RiSparklingLine,
} from "@remixicon/react";
import {
  KanbanBoard,
  type KanbanColumnDef,
  type KanbanItemBase,
} from "@/components/application/kanban/kanban-board";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";

export type ColumnId = "backlog" | "in_progress" | "review" | "done";

export interface KanbanTicket extends KanbanItemBase {
  columnId: ColumnId;
  key: string;
  title: string;
  priority: "High" | "Medium" | "Low";
  assignee: { name: string; initials: string };
  tokens: string;
  comments: { author: string; text: string; time: string }[];
}

export interface ProjectBoardData {
  id: string;
  name: string;
  summary: string;
  prefix: string;
  status: "Active" | "Planning" | "Review";
  tickets: KanbanTicket[];
}

const COLUMNS: KanbanColumnDef[] = [
  { id: "backlog", title: "Backlog", color: "gray" },
  { id: "in_progress", title: "In Progress", color: "blue", limit: 4 },
  { id: "review", title: "In Review", color: "purple", limit: 3 },
  { id: "done", title: "Done", color: "lime" },
];

export const DEFAULT_PROJECTS: ProjectBoardData[] = [
  {
    id: "proj-boardui",
    name: "BoardUI Design System Kit",
    summary: "Unified workspace for reusable components, agentic primitives, and template routes.",
    prefix: "BUI",
    status: "Active",
    tickets: [
      {
        id: "t-1",
        key: "BUI-104",
        title: "Extract TaskList & AgentProgress primitives",
        columnId: "done",
        priority: "High",
        assignee: { name: "Nova", initials: "NV" },
        tokens: "18.4k",
        comments: [
          {
            author: "Nova",
            text: "Moved to components/application/ with full motion support.",
            time: "10m ago",
          },
        ],
      },
      {
        id: "t-2",
        key: "BUI-105",
        title: "Provider logos & model switcher in Composer",
        columnId: "done",
        priority: "High",
        assignee: { name: "Pixel", initials: "PX" },
        tokens: "24.1k",
        comments: [
          {
            author: "Pixel",
            text: "Added 9 providers with SVG logos and model tags.",
            time: "25m ago",
          },
        ],
      },
      {
        id: "t-3",
        key: "BUI-106",
        title: "Sync Medical Profile & Marketing Dashboard",
        columnId: "review",
        priority: "Medium",
        assignee: { name: "Sentinel", initials: "SN" },
        tokens: "14.9k",
        comments: [
          {
            author: "Sentinel",
            text: "Verifying semantic tokens in dark mode.",
            time: "5m ago",
          },
        ],
      },
      {
        id: "t-4",
        key: "BUI-107",
        title: "Reusable drag-and-drop Kanban board",
        columnId: "in_progress",
        priority: "High",
        assignee: { name: "Nova", initials: "NV" },
        tokens: "9.2k",
        comments: [],
      },
      {
        id: "t-5",
        key: "BUI-108",
        title: "Add Finance & HR Dashboard templates",
        columnId: "backlog",
        priority: "Low",
        assignee: { name: "Pixel", initials: "PX" },
        tokens: "—",
        comments: [],
      },
    ],
  },
  {
    id: "proj-agents",
    name: "Multi-Agent Runtime",
    summary: "Orchestrate specialized LLM sub-agents with live task progress and provider routing.",
    prefix: "AGT",
    status: "Active",
    tickets: [
      {
        id: "a-1",
        key: "AGT-201",
        title: "Streaming UIMessage task lifecycle",
        columnId: "done",
        priority: "High",
        assignee: { name: "Nova", initials: "NV" },
        tokens: "31.0k",
        comments: [],
      },
      {
        id: "a-2",
        key: "AGT-202",
        title: "Dynamic provider key fallback in /api/chat",
        columnId: "review",
        priority: "High",
        assignee: { name: "Sentinel", initials: "SN" },
        tokens: "12.6k",
        comments: [],
      },
      {
        id: "a-3",
        key: "AGT-203",
        title: "Group & direct multi-agent chat routing",
        columnId: "in_progress",
        priority: "Medium",
        assignee: { name: "Pixel", initials: "PX" },
        tokens: "8.4k",
        comments: [],
      },
      {
        id: "a-4",
        key: "AGT-204",
        title: "Persist agent tool traces to localStorage",
        columnId: "backlog",
        priority: "Low",
        assignee: { name: "Nova", initials: "NV" },
        tokens: "—",
        comments: [],
      },
    ],
  },
  {
    id: "proj-growth",
    name: "Growth & Marketing Suite",
    summary: "Acquisition funnel, campaign attribution tables, and spend pacing dashboards.",
    prefix: "MKT",
    status: "Planning",
    tickets: [
      {
        id: "m-1",
        key: "MKT-301",
        title: "Q4 Developer Launch funnel metrics",
        columnId: "in_progress",
        priority: "High",
        assignee: { name: "Pixel", initials: "PX" },
        tokens: "11.2k",
        comments: [],
      },
      {
        id: "m-2",
        key: "MKT-302",
        title: "Channel ROAS comparison chart",
        columnId: "backlog",
        priority: "Medium",
        assignee: { name: "Sentinel", initials: "SN" },
        tokens: "—",
        comments: [],
      },
    ],
  },
];

export interface ProjectKanbanBoardProps {
  project?: ProjectBoardData;
  onTicketsChange?: (tickets: KanbanTicket[]) => void;
  className?: string;
}

/**
 * Project Kanban Board powered by the reusable drag-and-drop KanbanBoard.
 * Supports dragging cards across columns, reordering, inline ticket creation,
 * and inspecting/commenting on tickets.
 */
export function ProjectKanbanBoard({
  project = DEFAULT_PROJECTS[0],
  onTicketsChange,
  className,
}: ProjectKanbanBoardProps) {
  const [localTickets, setLocalTickets] = useState<KanbanTicket[]>(project.tickets);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");

  const tickets = onTicketsChange ? project.tickets : localTickets;
  const setTickets = (updater: (prev: KanbanTicket[]) => KanbanTicket[]) => {
    if (onTicketsChange) {
      onTicketsChange(updater(project.tickets));
    } else {
      setLocalTickets(updater);
    }
  };

  const activeTicket = tickets.find((t) => t.id === activeTicketId) ?? null;

  const handleMoveItem = (itemId: string, toColumnId: string, toIndex?: number) => {
    setTickets((prev) => {
      const moving = prev.find((t) => t.id === itemId);
      if (!moving) return prev;
      const updatedMoving: KanbanTicket = { ...moving, columnId: toColumnId as ColumnId };
      const withoutMoving = prev.filter((t) => t.id !== itemId);

      if (toIndex === undefined) {
        return [...withoutMoving, updatedMoving];
      }

      const colItems = withoutMoving.filter((t) => t.columnId === toColumnId);
      const targetItem = colItems[toIndex];
      if (!targetItem) {
        return [...withoutMoving, updatedMoving];
      }
      const insertAt = withoutMoving.findIndex((t) => t.id === targetItem.id);
      return [
        ...withoutMoving.slice(0, insertAt),
        updatedMoving,
        ...withoutMoving.slice(insertAt),
      ];
    });
  };

  const handleAddItem = (columnId: string, title: string) => {
    const nextNum = 100 + tickets.length + 1;
    const created: KanbanTicket = {
      id: `t-${Date.now()}`,
      key: `${project.prefix}-${nextNum}`,
      title,
      columnId: columnId as ColumnId,
      priority: "Medium",
      assignee: { name: "You", initials: "YO" },
      tokens: "0.0k",
      comments: [],
    };
    setTickets((prev) => [created, ...prev]);
    setActiveTicketId(created.id);
  };

  const handleAddComment = () => {
    const trimmed = commentDraft.trim();
    if (!trimmed || !activeTicket) return;
    setTickets((prev) =>
      prev.map((t) =>
        t.id === activeTicket.id
          ? {
              ...t,
              comments: [...t.comments, { author: "You", text: trimmed, time: "just now" }],
            }
          : t,
      ),
    );
    setCommentDraft("");
  };

  return (
    <section
      className={cx(
        "flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiKanbanView className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-title-3-semibold text-text-primary">
              {project.name} · Kanban Board
            </h2>
            <p className="text-body-2-regular text-text-secondary">
              Drag and drop cards across columns, add new tasks, or click a ticket to inspect.
            </p>
          </div>
        </div>
        <Chip variant="subtle" color="blue">
          {tickets.length} tickets
        </Chip>
      </div>

      <KanbanBoard
        columns={COLUMNS}
        items={tickets}
        selectedItemId={activeTicketId}
        onSelectItem={(ticket) => setActiveTicketId(ticket.id)}
        onMoveItem={handleMoveItem}
        onAddItem={handleAddItem}
        renderCard={(ticket) => (
          <div className="flex flex-col gap-2.5 pe-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-caption-1-semibold text-text-tertiary">{ticket.key}</span>
              <Chip
                variant="subtle"
                color={
                  ticket.priority === "High"
                    ? "rose"
                    : ticket.priority === "Medium"
                      ? "orange"
                      : "gray"
                }
              >
                {ticket.priority}
              </Chip>
            </div>
            <p className="text-body-2-medium text-text-primary">{ticket.title}</p>
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5">
                <Avatar
                  initials={ticket.assignee.initials}
                  alt={ticket.assignee.name}
                  size="xs"
                />
                <span className="text-caption-1-regular text-text-secondary">
                  {ticket.assignee.name}
                </span>
              </div>
              <div className="flex items-center gap-2 text-caption-1-regular text-text-tertiary">
                {ticket.comments.length > 0 && (
                  <span className="inline-flex items-center gap-0.5">
                    <RiChat3Line className="size-3.5" aria-hidden />
                    {ticket.comments.length}
                  </span>
                )}
                <span className="inline-flex items-center gap-0.5 tabular-nums">
                  <RiSparklingLine className="size-3.5" aria-hidden />
                  {ticket.tokens}
                </span>
              </div>
            </div>
          </div>
        )}
      />

      {activeTicket && (
        <div className="flex flex-col gap-4 rounded-2xl border border-border-button-default bg-background-secondary-default p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-caption-1-semibold text-text-tertiary">
                {activeTicket.key} · Token usage: {activeTicket.tokens}
              </span>
              <h3 className="text-headline-medium text-text-primary">{activeTicket.title}</h3>
            </div>
            <Button
              variant="secondary"
              size="xs"
              iconOnly
              leadingIcon={RiCloseLine}
              aria-label="Close ticket panel"
              onClick={() => setActiveTicketId(null)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-caption-1-semibold text-text-tertiary">Move to:</span>
            {COLUMNS.map((col) => (
              <Button
                key={col.id}
                variant={activeTicket.columnId === col.id ? "primary" : "secondary"}
                size="xs"
                onClick={() => handleMoveItem(activeTicket.id, col.id)}
              >
                {col.title}
              </Button>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 border-t border-separator-border pt-3">
            <span className="text-caption-1-semibold text-text-tertiary">
              Comments ({activeTicket.comments.length})
            </span>
            {activeTicket.comments.map((c, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-separator-border bg-background-primary-default px-3 py-2 text-body-2-regular text-text-primary"
              >
                <span className="text-body-2-medium">{c.author}</span>{" "}
                <span className="text-caption-1-regular text-text-tertiary">· {c.time}</span>
                <p className="mt-0.5 text-text-secondary">{c.text}</p>
              </div>
            ))}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddComment();
              }}
              className="flex items-center gap-2"
            >
              <Input
                aria-label="Add a comment"
                placeholder="Write a comment on this ticket…"
                value={commentDraft}
                onChange={(val) => setCommentDraft(val)}
                className="flex-1"
              />
              <Button
                type="submit"
                variant="primary"
                size="small"
                iconOnly
                leadingIcon={RiSendPlane2Line}
                aria-label="Post comment"
                isDisabled={commentDraft.trim().length === 0}
              />
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
