import { env } from "cloudflare:workers";
import { z } from "zod";
import { permissions } from "@/lib/data";
import { localPost, failed } from "@/lib/api";
import {
  cookieValue,
  makeToken,
  createPassword,
  matchesPassword,
} from "@/lib/studio-key";

const password = z.string().min(1).max(128);
const newPassword = password.min(12).refine((p) => p.trim().length >= 12);
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("setup"), password: newPassword }),
  z.object({ action: z.literal("unlock"), password }),
  z.object({
    action: z.literal("change"),
    password: newPassword,
    current: password,
  }),
  z.object({ action: z.literal("lock") }),
]);

function done(token: string) {
  return Response.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "no-store",
        "Set-Cookie": cookieValue(token),
      },
    },
  );
}

export async function POST(request: Request) {
  if (
    !localPost(request) ||
    Number(request.headers.get("content-length")) > 4096
  )
    return failed("Invalid request.", 403);
  const { account, allowed, configured, editor } = await permissions();
  if (!allowed || !account)
    return failed("Use an authorized studio account.", 403);
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return failed(
      "Check your password. New passwords must be 12 to 128 characters.",
    );
  const command = parsed.data;
  const user = account.userId,
    db = env.DB!;
  if (command.action === "lock") {
    if (editor)
      await db
        .prepare(
          "UPDATE studio_keys SET unlock_hash=NULL,expires=0 WHERE user_id=?",
        )
        .bind(user)
        .run();
    return done("");
  }
  const { token, unlockHash, expires } = makeToken();
  if (command.action === "setup") {
    if (configured)
      return failed(
        "A password is already set. Reload to unlock the studio.",
        409,
      );
    const { salt, verifier } = createPassword(command.password);
    const result = await db
      .prepare(
        "INSERT INTO studio_keys(user_id,salt,verifier,unlock_hash,expires) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO NOTHING",
      )
      .bind(user, salt, verifier, unlockHash, expires)
      .run();
    if (!result.meta.changes)
      return failed(
        "A password is already set. Reload to unlock the studio.",
        409,
      );
    return done(token);
  }
  if (!configured || (command.action === "change" && !editor))
    return failed("Please reopen the studio.", 403);
  const now = Date.now();
  // Reserve an attempt atomically before running the password comparison.
  const record = await db
    .prepare(
      `UPDATE studio_keys
    SET attempts=CASE WHEN window_end<=? THEN 1 ELSE attempts+1 END,
        window_end=CASE WHEN window_end<=? THEN ? ELSE window_end END
    WHERE user_id=? AND (window_end<=? OR attempts<5) RETURNING salt,verifier`,
    )
    .bind(now, now, now + 300000, user, now)
    .first<{ salt: string; verifier: string }>();
  if (!record)
    return failed("Too many attempts. Please try again in five minutes.", 429);
  if (
    !matchesPassword(
      command.action === "change" ? command.current : command.password,
      record,
    )
  )
    return failed("That password didn’t match. Try again.", 401);
  const next =
    command.action === "change" ? createPassword(command.password) : record;
  const result = await db
    .prepare(
      `UPDATE studio_keys SET salt=?,verifier=?,unlock_hash=?,expires=?,attempts=0,window_end=0
    WHERE user_id=? AND verifier=?`,
    )
    .bind(next.salt, next.verifier, unlockHash, expires, user, record.verifier)
    .run();
  if (!result.meta.changes)
    return failed("Password changed. Please reload the studio.", 409);
  return done(token);
}

export async function GET() {
  const { editor } = await permissions();
  return new Response(null, {
    status: editor ? 204 : 403,
    headers: { "Cache-Control": "no-store" },
  });
}
