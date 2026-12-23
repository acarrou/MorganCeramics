import { z } from "zod";
import { getCatalog } from "@/lib/data";
import { getDb } from "@/db";
import { requests } from "@/db/schema";
import { failed, localPost } from "@/lib/api";
import type { Line } from "@/lib/shop";

const order = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(200),
  note: z.string().trim().max(900).default(""),
  cart: z
    .array(
      z.object({
        id: z.string().min(1).max(50),
        quantity: z.number().int().min(1).max(999),
        price: z.number().int(),
      }),
    )
    .min(1)
    .max(60),
});
export async function POST(request: Request) {
  if (
    !localPost(request) ||
    Number(request.headers.get("content-length")) > 20000
  )
    return failed("Invalid order request.");
  const parsed = order.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return failed("Please check your name, email and bag.");
  const { name, email, note, cart } = parsed.data;
  const { items } = await getCatalog();
  const lines: Line[] = [];
  for (const entry of cart) {
    const piece = items.find((p) => p.id === entry.id);
    if (
      !piece ||
      piece.stripeUrl ||
      entry.price !== piece.price ||
      entry.quantity > piece.stock ||
      lines.some((l) => l.id === entry.id)
    ) {
      return failed(
        "A price or quantity has changed. Please refresh and review your bag.",
        409,
      );
    }
    lines.push({
      id: piece.id,
      name: piece.name,
      price: piece.price,
      quantity: entry.quantity,
    });
  }
  const id = crypto.randomUUID(),
    sample = !!items[0].sample;
  await getDb()
    .insert(requests)
    .values({
      id,
      name,
      email,
      note,
      lines,
      status: "New",
      sample,
      created: Date.now(),
    });
  return Response.json({ id, sample }, { status: 201 });
}
