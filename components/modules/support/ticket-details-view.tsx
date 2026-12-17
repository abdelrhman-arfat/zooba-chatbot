"use client";

import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RiArrowLeftLine } from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { ButtonLink } from "@/components/base/buttons/button";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { TicketConversation } from "@/components/modules/support/ticket-conversation";
import { TicketSidebarActions } from "@/components/modules/support/ticket-sidebar-actions";
import {
  formatTicketStatusLabel,
  getTicketPriorityColor,
  getTicketStatusColor,
} from "@/components/modules/support/tickets-table";
import type { TicketPriority, TicketStatus } from "@/lib/db/models/support-ticket.model";
import type { SerializedSupportTicketDetails } from "@/lib/services/support.service";
import type { TicketVisibility } from "@/types/domain/support.schema";

export interface TicketDetailsViewProps {
  ticketId: string;
}

/**
 * Displays full support ticket conversation, internal notes, status/priority controls, and linked records.
 */
export function TicketDetailsView({ ticketId }: TicketDetailsViewProps) {
  const queryClient = useQueryClient();

  const { data: ticket, isLoading, error } = useQuery({
    queryKey: ["support-ticket", ticketId],
    queryFn: async () => {
      const response = await axios.get<{ ticket: SerializedSupportTicketDetails }>(
        `/api/support/tickets/${ticketId}`
      );
      return response.data.ticket;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (patch: { status?: TicketStatus; priority?: TicketPriority }) => {
      await axios.patch(`/api/support/tickets/${ticketId}`, patch);
    },
    onSuccess: () => {
      toast.success("Ticket updated");
      void queryClient.invalidateQueries({ queryKey: ["support-ticket", ticketId] });
      void queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    },
    onError: () => {
      toast.error("Failed to update ticket");
    },
  });

  const messageMutation = useMutation({
    mutationFn: async (payload: { content: string; visibility: TicketVisibility }) => {
      await axios.post(`/api/support/tickets/${ticketId}/messages`, {
        content: payload.content,
        visibility: payload.visibility,
        authorType: "operator",
      });
    },
    onSuccess: (_data, variables) => {
      toast.success(
        variables.visibility === "internal"
          ? "Internal note added"
          : "Public reply sent"
      );
      void queryClient.invalidateQueries({ queryKey: ["support-ticket", ticketId] });
      void queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    },
    onError: () => {
      toast.error("Failed to post message");
    },
  });

  const closeMutation = useMutation({
    mutationFn: async () => {
      await axios.post(`/api/support/tickets/${ticketId}/close`, {});
    },
    onSuccess: () => {
      toast.success("Ticket closed");
      void queryClient.invalidateQueries({ queryKey: ["support-ticket", ticketId] });
      void queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    },
    onError: () => {
      toast.error("Failed to close ticket");
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-3xl lg:col-span-2" />
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <p className="text-body-medium text-text-primary">
          Support ticket not found.
        </p>
        <div>
          <ButtonLink href="/support" variant="secondary" size="small" leadingIcon={RiArrowLeftLine}>
            Back to Support
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div>
          <ButtonLink
            href="/support"
            variant="secondary"
            size="small"
            leadingIcon={RiArrowLeftLine}
          >
            Back to Support
          </ButtonLink>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-caption-1-semibold text-text-tertiary">
                {ticket.ticketNumber}
              </span>
              <Chip variant="caption" color={getTicketStatusColor(ticket.status)}>
                {formatTicketStatusLabel(ticket.status)}
              </Chip>
              <Chip variant="caption" color={getTicketPriorityColor(ticket.priority)}>
                {ticket.priority}
              </Chip>
            </div>
            <h1 className="text-title-2-medium text-text-primary">{ticket.subject}</h1>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TicketConversation
            description={ticket.description}
            createdAt={ticket.createdAt}
            status={ticket.status}
            messages={ticket.messages}
            isSubmitting={messageMutation.isPending}
            onSendMessage={async (payload) => {
              await messageMutation.mutateAsync(payload);
            }}
          />
        </div>

        <TicketSidebarActions
          ticket={ticket}
          isUpdating={updateMutation.isPending}
          isClosing={closeMutation.isPending}
          onStatusChange={(status) => updateMutation.mutate({ status })}
          onPriorityChange={(priority) => updateMutation.mutate({ priority })}
          onCloseTicket={() => closeMutation.mutate()}
        />
      </div>
    </div>
  );
}
