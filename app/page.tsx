import { getCatalog } from "@/lib/data";
import Storefront from "./Storefront";
export const dynamic = "force-dynamic";
export default async function Home() {
  return <Storefront page="home" catalog={await getCatalog()} />;
}
