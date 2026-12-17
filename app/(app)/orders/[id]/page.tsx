import { OrderDetailsView } from "@/components/modules/orders/order-details-view";

export default async function OrderDetailsPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return <OrderDetailsView orderId={id} />;
}
