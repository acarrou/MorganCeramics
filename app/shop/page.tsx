import { getCatalog } from "@/lib/data";
import Storefront from "../Storefront";
export const dynamic = "force-dynamic";
export const metadata = { title: "Shop — Morgan Ceramics" };
export default async function Page() {
  return <Storefront page="shop" catalog={await getCatalog()} />;
}
