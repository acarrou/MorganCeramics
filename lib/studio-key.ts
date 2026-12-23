import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { Buffer } from "node:buffer";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { studioKeys } from "@/db/schema";

export const unlockSeconds = 60 * 60;
const cookieName = import.meta.env.DEV ? "mc-unlock-dev" : "__Host-mc-unlock";

export function cookieValue(value: string) {
  return (
    cookieName +
    "=" +
    value +
    "; Max-Age=" +
    (value ? unlockSeconds : 0) +
    "; Path=/; HttpOnly; SameSite=Strict" +
    (import.meta.env.DEV ? "" : "; Secure")
  );
}
export function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export function makeToken() {
  const token = randomBytes(32).toString("hex");
  return {
    token,
    unlockHash: tokenDigest(token),
    expires: Date.now() + 1000 * unlockSeconds,
  };
}

function derive(password: string, salt: string) {
  return scryptSync(password.normalize("NFC"), Buffer.from(salt, "hex"), 32, {
    N: 16384,
    r: 8,
    p: 5,
  });
}
export function createPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return { salt, verifier: derive(password, salt).toString("hex") };
}
export function matchesPassword(
  password: string,
  record: { verifier: string; salt: string },
) {
  return timingSafeEqual(
    derive(password, record.salt),
    Buffer.from(record.verifier, "hex"),
  );
}

// An unlock is additional proof for one authorized Sites user, never an identity.
export async function checkUnlock(userId: string) {
  const [record, jar] = await Promise.all([
    getDb()
      .select({
        unlockHash: studioKeys.unlockHash,
        expires: studioKeys.expires,
      })
      .from(studioKeys)
      .where(eq(studioKeys.userId, userId))
      .get(),
    cookies(),
  ]);
  const token = jar.get(cookieName)?.value;
  const valid = !!(
    record?.unlockHash &&
    record.expires > Date.now() &&
    token &&
    token.length === 64 &&
    timingSafeEqual(
      Buffer.from(tokenDigest(token), "hex"),
      Buffer.from(record.unlockHash, "hex"),
    )
  );
  return { configured: !!record, expires: valid ? record!.expires : 0 };
}
