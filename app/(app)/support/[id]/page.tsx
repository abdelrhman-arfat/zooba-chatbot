import { TicketDetailsView } from "@/components/modules/support/ticket-details-view";

export default async function SupportTicketDetailsPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return <TicketDetailsView ticketId={id} />;
}
