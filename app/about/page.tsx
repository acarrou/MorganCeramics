import { getCatalog } from "@/lib/data";
import Storefront from "../Storefront";
export const dynamic = "force-dynamic";
export const metadata = { title: "About — Morgan Ceramics" };
export default async function Page() {
  return <Storefront page="about" catalog={await getCatalog()} />;
}
