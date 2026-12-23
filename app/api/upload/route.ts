import { env } from "cloudflare:workers";
import { permissions } from "@/lib/data";
import { failed, localPost } from "@/lib/api";

export async function POST(request: Request) {
  if (!localPost(request, "image/jpeg") || !(await permissions()).editor)
    return failed("Studio access required.", 403);
  if (!env.BUCKET) return failed("Photo storage is unavailable.", 503);
  const max = 6 * 1024 * 1024;
  if (Number(request.headers.get("content-length")) > max)
    return failed("Please choose a smaller photo.");
  const image = new Uint8Array(await request.arrayBuffer());
  if (
    image.byteLength > max ||
    image[0] !== 255 ||
    image[1] !== 216 ||
    image[2] !== 255 ||
    image[image.length - 2] !== 255 ||
    image[image.length - 1] !== 217
  )
    return failed("Please select a valid photo.");
  const id = crypto.randomUUID();
  await env.BUCKET.put(id, image, {
    httpMetadata: { contentType: "image/jpeg" },
  });
  return Response.json({ url: "/photos/" + id });
}
