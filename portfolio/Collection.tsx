import Storefront from "../app/Storefront";
import { initialProfile, samples } from "../lib/shop";

const catalog = { items: samples, profile: initialProfile };
export const pages = [
  { path: "/", page: "home", title: "Handmade pottery" },
  { path: "/shop", page: "shop", title: "The collection" },
  { path: "/about", page: "about", title: "About Morgan" },
  ...samples.map(({ id, name }) => ({
    path: "/piece/" + id,
    page: "piece" as const,
    title: name,
    id,
  })),
] as const;

export function Collection({ path }: { path: string }) {
  const entry = pages.find((item) => item.path === path);
  if (!entry) throw new Error("Unknown portfolio page");
  return (
    <Storefront
      page={entry.page}
      id={"id" in entry ? entry.id : undefined}
      catalog={catalog}
    />
  );
}
