import { and, eq } from "drizzle-orm";
import { env } from "cloudflare:workers";
import { z } from "zod";
import { permissions } from "@/lib/data";
import { getDb } from "@/db";
import { pieces, requests } from "@/db/schema";
import { failed, localPost } from "@/lib/api";
import { livePaymentLink, invalidLink } from "@/lib/payments";
import { categories, initialProfile } from "@/lib/shop";

const uuid = z.string().uuid();
const photo = z.string().regex(/^\/photos\/[a-f0-9-]{36}$/);
const form = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save"),
    id: uuid.optional(),
    revision: z.number().int(),
    name: z.string().trim().min(1).max(90),
    description: z.string().trim().min(1).max(2400),
    category: z.string().refine((c) => categories.includes(c)),
    stripeUrl: z.string().trim().max(250).default(""),
    images: z.array(photo).min(1).max(6),
    price: z.number().int().min(1).max(99999999),
    stock: z.number().int().min(0).max(999),
    dimensions: z.string().trim().max(180),
    material: z.string().trim().max(180).default(""),
    care: z.string().trim().max(600).default(""),
    published: z.boolean(),
  }),
  z.object({
    action: z.literal("delete"),
    id: uuid,
    revision: z.number().int(),
  }),
  z.object({
    action: z.literal("profile"),
    story: z.string().trim().min(1).max(4000),
    welcome: z.string().trim().min(1).max(78).optional(),
    shelf: z.string().trim().min(1).max(320).optional(),
    process: z.string().trim().min(1).max(600).optional(),
    bugsPhoto: z.union([photo, z.literal(initialProfile.bugsPhoto)]).optional(),
    bugsNote: z.string().trim().min(1).max(240).optional(),
    image: z.union([photo, z.literal(initialProfile.image)]),
    cover: z.union([photo, z.literal(initialProfile.cover)]),
    mobile: z.union([photo, z.literal(initialProfile.mobile)]),
    samples: z.boolean(),
  }),
  z.object({
    action: z.literal("manager"),
    email: z.union([z.string().trim().email().max(254), z.literal("")]),
  }),
  z.object({
    action: z.literal("order"),
    id: uuid,
    status: z.enum(["Accepted", "Declined", "Fulfilled", "Delete test"]),
  }),
]);

export async function POST(request: Request) {
  if (!localPost(request)) return failed("Invalid request.", 403);
  const { editor, owner, profile, account } = await permissions();
  if (!editor || !account)
    return failed("Your studio is locked. Unlock it to continue.", 403);
  const parsed = form.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return failed("Check the fields and photos, then try again.");
  const data = parsed.data,
    db = getDb();
  const ok = () => Response.json({ ok: true });
  const conflict = () =>
    failed(
      "This has already changed. Refresh the page to see the latest version.",
      409,
    );
  if (data.action === "manager" || data.action === "profile") {
    if (data.action === "manager" && !owner)
      return failed("Owner access required.", 403);
    const next =
      data.action === "manager"
        ? { ...profile, manager: data.email.toLowerCase() }
        : {
            ...profile,
            story: data.story,
            welcome: data.welcome ?? profile.welcome,
            shelf: data.shelf ?? profile.shelf,
            process: data.process ?? profile.process,
            bugsPhoto: data.bugsPhoto ?? profile.bugsPhoto,
            bugsNote: data.bugsNote ?? profile.bugsNote,
            image: data.image,
            cover: data.cover,
            mobile: data.mobile,
            samples: data.samples,
          };
    const key = data.action === "manager" ? "manager" : "profile";
    // Only an owner can grant access, even if two settings changes arrive together.
    if (key === "profile") {
      await env
        .DB!.prepare(
          "INSERT INTO studio (id,profile) VALUES ('settings',?) ON CONFLICT(id) DO UPDATE SET profile=json_set(excluded.profile, '$.manager', json_extract(studio.profile, '$.manager'))",
        )
        .bind(JSON.stringify(next))
        .run();
    } else {
      const connection = env.DB!;
      await connection.batch([
        connection
          .prepare(
            "INSERT INTO studio (id,profile) VALUES ('settings',?) ON CONFLICT(id) DO UPDATE SET profile=json_set(studio.profile, '$.manager', ?)",
          )
          .bind(JSON.stringify(next), next.manager),
        connection
          .prepare(
            "UPDATE studio_keys SET unlock_hash=NULL, expires=0 WHERE user_id<>?",
          )
          .bind(account.userId),
      ]);
    }
    return ok();
  }
  if (data.action === "save") {
    const { action, id, revision, stock, published, ...details } = data;
    if (details.stripeUrl && !livePaymentLink(details.stripeUrl))
      return failed(invalidLink);
    if (details.stripeUrl) {
      const duplicate = await env
        .DB!.prepare(
          "SELECT id FROM pieces WHERE json_extract(details,'$.stripeUrl')=? AND id<>? LIMIT 1",
        )
        .bind(details.stripeUrl, id ?? "")
        .first();
      if (duplicate)
        return failed(
          "That Stripe link already belongs to another listing. Create a separate link for this piece.",
        );
      if (id) {
        const stored = await db
          .select()
          .from(pieces)
          .where(eq(pieces.id, id))
          .get();
        if (
          stored?.details.stripeUrl === details.stripeUrl &&
          stored.details.price !== details.price
        )
          return failed(
            "The price changed. Create a matching Stripe link or remove this link before saving.",
          );
      }
    }
    const alreadyUploaded = await Promise.all(
      details.images.map((url) => env.BUCKET!.head(url.slice(8))),
    );
    if (alreadyUploaded.some((o) => !o))
      return failed("A photo is missing. Please upload it again.");
    const changes = { details, stock, published, revision: revision + 1 };
    if (id) {
      const result = await db
        .update(pieces)
        .set(changes)
        .where(and(eq(pieces.id, id), eq(pieces.revision, revision)))
        .run();
      if (!result.meta.changes) return conflict();
    } else {
      await db.insert(pieces).values({
        ...changes,
        id: crypto.randomUUID(),
        created: Date.now(),
        revision: 1,
      });
    }
    return ok();
  }
  if (data.action === "delete") {
    const result = await db
      .delete(pieces)
      .where(and(eq(pieces.id, data.id), eq(pieces.revision, data.revision)))
      .run();
    return result.meta.changes ? ok() : conflict();
  }
  const { status, id } = data;
  const order = await db
    .select()
    .from(requests)
    .where(eq(requests.id, id))
    .get();
  if (!order) return conflict();
  if (status === "Delete test") {
    if (!order.sample) return failed("Only test requests can be deleted.");
    await db.delete(requests).where(eq(requests.id, id));
    return ok();
  }
  if (order.sample || status !== "Accepted") {
    const previous = status === "Fulfilled" ? "Accepted" : "New";
    const result = await db
      .update(requests)
      .set({ status })
      .where(and(eq(requests.id, id), eq(requests.status, previous)))
      .run();
    return result.meta.changes ? ok() : conflict();
  }

  // The acceptance and all deductions share a D1 transaction. Only the winning
  // request's token can deduct stock, and only if every line is still available.
  const token = crypto.randomUUID(),
    connection = env.DB!;
  const result = await connection.batch([
    connection
      .prepare(
        `UPDATE requests SET status = 'Accepted', acceptance = ?
      WHERE id = ? AND status = 'New' AND NOT EXISTS (
        SELECT 1 FROM json_each(requests.lines) l
        LEFT JOIN pieces p ON p.id=json_extract(l.value,'$.id')
        WHERE p.id IS NULL OR p.published=0 OR p.stock < json_extract(l.value,'$.quantity')
        OR coalesce(json_extract(p.details,'$.stripeUrl'),'')<>''
        OR json_extract(p.details,'$.price') <> json_extract(l.value,'$.price')
      )`,
      )
      .bind(token, id),
    connection
      .prepare(
        `UPDATE pieces SET stock=stock-json_extract(l.value,'$.quantity'), revision=revision+1
      FROM requests r, json_each(r.lines) l
      WHERE r.id=? AND r.acceptance=? AND pieces.id=json_extract(l.value,'$.id')`,
      )
      .bind(id, token),
  ]);
  if (!result[0].meta.changes)
    return failed(
      "This request is no longer new or a piece changed in price or availability. Check stock and contact the customer.",
      409,
    );
  return ok();
}
