import { getDb } from "@/db";
import { pieces } from "@/db/schema";
import { eq } from "drizzle-orm";
import { livePaymentLink } from "@/lib/payments";

export const dynamic = "force-dynamic";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const paramsIn = new URL(request.url).searchParams;
  const item = await getDb()
    .select()
    .from(pieces)
    .where(eq(pieces.id, id))
    .get();
  const link = item?.details.stripeUrl;
  // Re-check availability and revision at click time. Only Stripe can confirm a sale.
  const available =
    item?.published &&
    item.stock > 0 &&
    String(item.revision) === paramsIn.get("revision") &&
    link &&
    livePaymentLink(link);
  const location = available
    ? link
    : item?.published
      ? "/piece/" + encodeURIComponent(id) + "?updated=1"
      : "/shop";
  return new Response(null, {
    status: 303,
    headers: {
      Location: location,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
