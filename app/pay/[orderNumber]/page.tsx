import { RiCheckboxCircleLine, RiErrorWarningLine } from "@remixicon/react";
import { connectDatabase } from "@/lib/db/client";
import { OrderModel } from "@/lib/db/models/order.model";
import {
  markOrderAsPaid,
  verifyPaymentToken,
} from "@/lib/services/payment.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

interface PayOrderPageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}

/**
 * Public signed payment page (/pay/[orderNumber]?token=...) that verifies the
 * HMAC payment token and marks the order as PAID directly.
 */
export default async function PayOrderPage({
  params,
  searchParams,
}: PayOrderPageProps) {
  const { orderNumber } = await params;
  const { token } = await searchParams;
  const normalizedOrderNumber = decodeURIComponent(orderNumber).trim().toUpperCase();

  if (!token?.trim()) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background-full p-6">
        <div className="w-full max-w-md rounded-3xl border border-border-error-default bg-background-primary-default p-6">
          <div className="flex items-center gap-3 text-text-error-primary">
            <RiErrorWarningLine className="size-6 shrink-0" />
            <h1 className="text-title-2-medium">Missing Payment Token</h1>
          </div>
          <p className="mt-3 text-body-regular text-text-secondary">
            This payment link is missing its security token. Please request a new payment link from the assistant.
          </p>
        </div>
      </main>
    );
  }

  await connectDatabase();
  const workspace = await getOrCreateDefaultWorkspace();
  const workspaceId = String(workspace._id);

  const order = await OrderModel.findOne({
    workspaceId,
    orderNumber: normalizedOrderNumber,
  }).lean();

  if (!order) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background-full p-6">
        <div className="w-full max-w-md rounded-3xl border border-border-error-default bg-background-primary-default p-6">
          <div className="flex items-center gap-3 text-text-error-primary">
            <RiErrorWarningLine className="size-6 shrink-0" />
            <h1 className="text-title-2-medium">Order Not Found</h1>
          </div>
          <p className="mt-3 text-body-regular text-text-secondary">
            We could not find order <span className="font-mono text-text-primary">{normalizedOrderNumber}</span>.
          </p>
        </div>
      </main>
    );
  }

  const isValid = verifyPaymentToken(workspaceId, order.orderNumber, token);
  if (!isValid) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background-full p-6">
        <div className="w-full max-w-md rounded-3xl border border-border-error-default bg-background-primary-default p-6">
          <div className="flex items-center gap-3 text-text-error-primary">
            <RiErrorWarningLine className="size-6 shrink-0" />
            <h1 className="text-title-2-medium">Invalid Payment Link</h1>
          </div>
          <p className="mt-3 text-body-regular text-text-secondary">
            The payment token for order <span className="font-mono text-text-primary">{order.orderNumber}</span> is invalid or expired.
          </p>
        </div>
      </main>
    );
  }

  const result = await markOrderAsPaid({
    workspaceId,
    orderIdOrNumber: order.orderNumber,
    actor: "payment-page",
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-background-full p-6">
      <div className="w-full max-w-lg rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div className="flex items-center gap-3">
          <RiCheckboxCircleLine className="size-7 shrink-0 text-accent-600" />
          <div>
            <h1 className="text-title-2-medium text-text-primary">
              {result.alreadyPaid ? "Order Already Paid" : "Payment Confirmed"}
            </h1>
            <p className="text-body-2-regular text-text-secondary">
              Order <span className="font-mono text-text-primary">{order.orderNumber}</span> is now{" "}
              <span className="text-body-2-semibold text-text-primary">PAID</span>.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
          <div className="flex items-center justify-between text-body-2-regular">
            <span className="text-text-secondary">Order Status</span>
            <span className="text-body-2-semibold text-text-primary">
              {result.status ?? order.status}
            </span>
          </div>
          <div className="flex items-center justify-between text-body-2-regular">
            <span className="text-text-secondary">Total Paid</span>
            <span className="text-body-2-semibold text-text-primary">
              {order.total} {order.currency}
            </span>
          </div>
          {result.paidAt && (
            <div className="flex items-center justify-between text-body-2-regular">
              <span className="text-text-secondary">Paid At</span>
              <span className="text-text-primary" dir="ltr">
                {new Date(result.paidAt).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {order.items.length > 0 && (
          <div className="mt-5 flex flex-col gap-2">
            <h2 className="text-caption-1-semibold text-text-secondary">Items</h2>
            <ul className="flex flex-col gap-1.5">
              {order.items.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between text-body-2-regular text-text-primary"
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span className="text-text-secondary">
                    {item.lineTotal} {order.currency}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}
