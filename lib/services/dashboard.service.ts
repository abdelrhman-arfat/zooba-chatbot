import { connectDatabase } from "@/lib/db/client";
import { CustomerModel } from "@/lib/db/models/customer.model";
import { OrderModel, type OrderStatus } from "@/lib/db/models/order.model";
import { ProductModel } from "@/lib/db/models/product.model";
import { SourceModel } from "@/lib/db/models/source.model";
import {
  SupportTicketModel,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/db/models/support-ticket.model";

export interface RecentOrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  total: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
}

export interface RecentTicketItem {
  id: string;
  ticketNumber: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: string;
}

export interface DashboardSummary {
  readySourcesCount: number;
  failedSourcesCount: number;
  activeProductsCount: number;
  totalOrdersCount: number;
  totalCustomersCount: number;
  openTicketsCount: number;
  recentOrders: RecentOrderItem[];
  recentTickets: RecentTicketItem[];
}

/**
 * Fetches live workspace KPI counts and recent activity for the Overview Dashboard.
 */
export async function getDashboardSummary(workspaceId: string): Promise<DashboardSummary> {
  await connectDatabase();

  const [
    readySourcesCount,
    failedSourcesCount,
    activeProductsCount,
    totalOrdersCount,
    totalCustomersCount,
    openTicketsCount,
    recentOrderDocs,
    recentTicketDocs,
  ] = await Promise.all([
    SourceModel.countDocuments({ workspaceId, status: "READY" }),
    SourceModel.countDocuments({ workspaceId, status: "FAILED" }),
    ProductModel.countDocuments({ workspaceId, status: "ACTIVE" }),
    OrderModel.countDocuments({ workspaceId }),
    CustomerModel.countDocuments({ workspaceId }),
    SupportTicketModel.countDocuments({
      workspaceId,
      status: { $in: ["OPEN", "IN_PROGRESS"] },
    }),
    OrderModel.find({ workspaceId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("orderNumber total currency status createdAt customerSnapshot")
      .lean(),
    SupportTicketModel.find({ workspaceId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("ticketNumber subject status priority createdAt")
      .lean(),
  ]);

  const recentOrders: RecentOrderItem[] = recentOrderDocs.map((order) => ({
    id: String(order._id),
    orderNumber: order.orderNumber,
    customerName: order.customerSnapshot?.name ?? "Unknown customer",
    total: order.total,
    currency: order.currency,
    status: order.status,
    createdAt: new Date(order.createdAt).toISOString(),
  }));

  const recentTickets: RecentTicketItem[] = recentTicketDocs.map((ticket) => ({
    id: String(ticket._id),
    ticketNumber: ticket.ticketNumber,
    subject: ticket.subject,
    status: ticket.status,
    priority: ticket.priority,
    createdAt: new Date(ticket.createdAt).toISOString(),
  }));

  return {
    readySourcesCount,
    failedSourcesCount,
    activeProductsCount,
    totalOrdersCount,
    totalCustomersCount,
    openTicketsCount,
    recentOrders,
    recentTickets,
  };
}
