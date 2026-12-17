import { createCollectCustomerInfoTool } from "@/lib/ai/tools/collect-customer-info.tool";
import type { ToolContext } from "@/lib/ai/tools/context";
import { createCreateOrderTool } from "@/lib/ai/tools/create-order.tool";
import { createSupportTicketTool } from "@/lib/ai/tools/create-support-ticket.tool";
import { createGetCustomerOrdersTool } from "@/lib/ai/tools/get-customer-orders.tool";
import { createGetOrderByIdTool } from "@/lib/ai/tools/get-order-by-id.tool";
import { createGetProductDetailsTool } from "@/lib/ai/tools/get-product-details.tool";
import { createGetServiceDetailsTool } from "@/lib/ai/tools/get-service-details.tool";
import { createGetSupportTicketStatusTool } from "@/lib/ai/tools/get-support-ticket-status.tool";
import { createIssuePaymentUrlTool } from "@/lib/ai/tools/issue-payment-url.tool";
import { createRequestCustomProductTool } from "@/lib/ai/tools/request-custom-product.tool";
import { createRequestServiceQuoteTool } from "@/lib/ai/tools/request-service-quote.tool";
import { createSearchKnowledgeBaseTool } from "@/lib/ai/tools/search-knowledge-base.tool";
import { createSearchProductsTool } from "@/lib/ai/tools/search-products.tool";
import { createSearchServicesTool } from "@/lib/ai/tools/search-services.tool";
import { createSendOrderWebhookTool } from "@/lib/ai/tools/send-order-webhook.tool";

/**
 * Builds the 15 workspace-scoped tools bound to a trusted server-side ToolContext.
 */
export function createWorkspaceTools(ctx: ToolContext) {
  return [
    createSearchKnowledgeBaseTool(ctx),
    createSearchProductsTool(ctx),
    createGetProductDetailsTool(ctx),
    createSearchServicesTool(ctx),
    createGetServiceDetailsTool(ctx),
    createRequestServiceQuoteTool(ctx),
    createRequestCustomProductTool(ctx),
    createCollectCustomerInfoTool(ctx),
    createCreateOrderTool(ctx),
    createGetOrderByIdTool(ctx),
    createGetCustomerOrdersTool(ctx),
    createIssuePaymentUrlTool(ctx),
    createSupportTicketTool(ctx),
    createGetSupportTicketStatusTool(ctx),
    createSendOrderWebhookTool(ctx),
  ];
}
