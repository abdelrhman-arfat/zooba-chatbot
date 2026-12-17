"use client";

import { useState, type FormEvent } from "react";
import {
  RiChat3Line,
  RiLockLine,
  RiRobot2Line,
  RiSendPlane2Line,
  RiUserLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Switch } from "@/components/base/switch/switch";
import { Textarea } from "@/components/base/textarea/textarea";
import { ScrollFade, useScrollFade } from "@/components/foundations/scroll-fade/scroll-fade";
import type { TicketStatus } from "@/lib/db/models/support-ticket.model";
import type { SerializedTicketMessage } from "@/lib/services/support.service";
import type { TicketVisibility } from "@/types/domain/support.schema";
import { cx } from "@/utils/cx";

export interface TicketConversationProps {
  description: string;
  createdAt: string;
  status: TicketStatus;
  messages: SerializedTicketMessage[];
  isSubmitting: boolean;
  onSendMessage: (payload: {
    content: string;
    visibility: TicketVisibility;
  }) => Promise<void>;
}

function getAuthorLabel(authorType: SerializedTicketMessage["authorType"]): string {
  switch (authorType) {
    case "customer":
      return "Customer";
    case "agent":
      return "AI Agent";
    default:
      return "Operator";
  }
}

function getAuthorIcon(authorType: SerializedTicketMessage["authorType"]) {
  switch (authorType) {
    case "customer":
      return RiUserLine;
    case "agent":
      return RiRobot2Line;
    default:
      return RiChat3Line;
  }
}

/**
 * Displays the ticket's chronological conversation with clear visual separation
 * between customer-visible public messages and internal operator notes.
 */
export function TicketConversation({
  description,
  createdAt,
  status,
  messages,
  isSubmitting,
  onSendMessage,
}: TicketConversationProps) {
  const [content, setContent] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const fade = useScrollFade();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || isSubmitting) {
      return;
    }

    await onSendMessage({
      content: trimmed,
      visibility: isInternalNote ? "internal" : "public",
    });
    setContent("");
  };

  return (
    <section className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-headline-medium text-text-primary">Conversation</h2>
        <div className="flex items-center gap-2">
          <Chip variant="caption" color="neutral">
            Public replies: {messages.filter((m) => m.visibility === "public").length}
          </Chip>
          <Chip variant="caption" color="yellow">
            Internal notes: {messages.filter((m) => m.visibility === "internal").length}
          </Chip>
        </div>
      </div>

      <div className="relative min-h-0">
        <div
          onScroll={fade.onScroll}
          className="flex max-h-[480px] flex-col gap-3 overflow-y-auto pe-1"
        >
          {/* Initial ticket description */}
          <article className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <RiUserLine
                  className="size-4 text-foreground-icon-secondary"
                  aria-hidden="true"
                />
                <span className="text-body-2-semibold text-text-primary">
                  Initial Request
                </span>
                <Chip variant="caption" color="blue">
                  Public
                </Chip>
              </div>
              <span className="text-caption-1-regular text-text-tertiary">
                {new Date(createdAt).toLocaleString()}
              </span>
            </div>
            <p className="whitespace-pre-wrap text-body-regular text-text-primary">
              {description}
            </p>
          </article>

          {messages.map((msg) => {
            const isInternal = msg.visibility === "internal";
            const Icon = isInternal ? RiLockLine : getAuthorIcon(msg.authorType);

            return (
              <article
                key={msg.id}
                className={cx(
                  "flex flex-col gap-2 rounded-2xl border p-4",
                  isInternal
                    ? "border-dashed border-border-button-hover bg-background-tertiary-default"
                    : "border-separator-border bg-background-primary-default"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon
                      className="size-4 text-foreground-icon-secondary"
                      aria-hidden="true"
                    />
                    <span className="text-body-2-semibold text-text-primary">
                      {getAuthorLabel(msg.authorType)}
                    </span>
                    {isInternal ? (
                      <Chip variant="caption" color="yellow">
                        Internal Note (Hidden from Customer)
                      </Chip>
                    ) : (
                      <Chip variant="caption" color="cyan">
                        Public Reply
                      </Chip>
                    )}
                  </div>
                  <span className="text-caption-1-regular text-text-tertiary">
                    {new Date(msg.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-body-regular text-text-primary">
                  {msg.content}
                </p>
              </article>
            );
          })}
        </div>
        <ScrollFade
          progress={fade.progress}
          surfaceClassName="from-background-primary-default"
        />
      </div>

      <form
        onSubmit={handleSubmit}
        className={cx(
          "flex flex-col gap-3 rounded-2xl border p-4 transition-colors",
          isInternalNote
            ? "border-dashed border-border-button-hover bg-background-tertiary-default/60"
            : "border-separator-border bg-background-secondary-default/40"
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Switch
            isSelected={isInternalNote}
            onChange={setIsInternalNote}
            size="sm"
          >
            <span className="text-body-2-medium text-text-primary">
              Internal operator note (never shown to customer)
            </span>
          </Switch>
          {status === "CLOSED" ? (
            <span className="text-caption-1-regular text-text-tertiary">
              Ticket is closed — operator notes/updates are still permitted.
            </span>
          ) : null}
        </div>

        <Textarea
          aria-label={isInternalNote ? "Internal operator note" : "Public reply"}
          placeholder={
            isInternalNote
              ? "Write an internal note for your team..."
              : "Write a customer-visible reply..."
          }
          rows={3}
          autoResize
          value={content}
          onChange={setContent}
        />

        <div className="flex justify-end">
          <Button
            type="submit"
            variant={isInternalNote ? "secondary" : "primary"}
            size="small"
            leadingIcon={isInternalNote ? RiLockLine : RiSendPlane2Line}
            isDisabled={!content.trim() || isSubmitting}
          >
            {isInternalNote ? "Add Internal Note" : "Send Public Reply"}
          </Button>
        </div>
      </form>
    </section>
  );
}
