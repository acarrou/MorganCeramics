import { getCatalog } from "@/lib/data";
import Storefront from "../../Storefront";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
export default async function Page({ params }: Props) {
  return (
    <Storefront
      page="piece"
      id={(await params).id}
      catalog={await getCatalog()}
    />
  );
}
