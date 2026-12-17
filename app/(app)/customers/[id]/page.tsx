import { CustomerDetailsView } from "@/components/modules/customers/customer-details-view";

export default async function CustomerDetailsPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return <CustomerDetailsView customerId={id} />;
}
