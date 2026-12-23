import { env } from "cloudflare:workers";
import { permissions } from "@/lib/data";
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const missing = () => new Response("Photo not found", { status: 404 });
  if (!/^[a-f0-9-]{36}$/.test(id)) return missing();
  const { editor, profile } = await permissions();
  if (
    !editor &&
    ![profile.image, profile.cover, profile.mobile, profile.bugsPhoto].includes(
      "/photos/" + id,
    )
  ) {
    const publicImage = await env
      .DB!.prepare(
        "SELECT 1 FROM pieces, json_each(pieces.details, '$.images') photo WHERE published = 1 AND photo.value = ? LIMIT 1",
      )
      .bind("/photos/" + id)
      .first();
    if (!publicImage) return missing();
  }
  const object = await env.BUCKET?.get(id);
  if (!object) return missing();
  return new Response(object.body, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
