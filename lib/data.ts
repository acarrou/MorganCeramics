import { checkUnlock } from "./studio-key";
import { desc, eq } from "drizzle-orm";
import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { getDb } from "@/db";
import { pieces, requests, studio } from "@/db/schema";
import {
  initialProfile,
  samples,
  type Piece,
  type Catalog,
  type StudioData,
} from "./shop";

async function getProfile() {
  const store = await getDb()
    .select()
    .from(studio)
    .where(eq(studio.id, "settings"))
    .get();
  const profile = { ...initialProfile, ...store?.profile };
  // Refresh the built-in art even for saved profiles. Uploaded photos live
  // under /photos/ and are never replaced during a template update.
  for (const field of ["cover", "mobile", "image"] as const) {
    if (profile[field].startsWith("/images/"))
      profile[field] = initialProfile[field];
  }
  if (
    profile.bugsNote ===
    "My dog is the best-dressed member of the studio. I’m usually covered in clay. Bugs wears pearls."
  )
    profile.bugsNote = initialProfile.bugsNote;
  if (!store || store.profile.bugsPhoto) return profile;
  if (
    profile.welcome ===
    "I’m Morgan. I make small batches of colorful, hand-painted pottery."
  )
    profile.welcome = initialProfile.welcome;
  if (
    profile.shelf ===
    "Here’s what’s on my studio shelves right now. I add new pieces in small batches as they come out of the kiln."
  )
    profile.shelf = initialProfile.shelf;
  if (
    profile.process ===
    "On the wheel, I’m thinking about how a piece will feel in your hands. With a brush, I get to play. I might follow a curve with a band of blue or paint a flower just where your thumb will rest."
  )
    profile.process = initialProfile.process;
  if (
    [
      "My favorite mug is usually the one sitting beside me while I paint. I make pottery for mornings like that, when there’s a little time to sit with a cup of coffee.\n\nI love working with bold colors and loose brushstrokes. Turn a piece around and you might find a poppy tucked up against the handle or a tiny leaf just inside the rim.\n\nI make a few pieces at a time, so the shapes and patterns change from batch to batch. Thanks for taking a look around my studio. I hope you find something you’ll reach for often.",
      "I’m Morgan. I make colorful pottery for everyday use. I love the moment a piece comes off the wheel and I get to think about what to paint on it.\n\nA curve becomes a place for a flower. A rim gets a stripe of cobalt. Sometimes the smallest mark on a piece is my favorite part.\n\nI hope you find something that brings a little color to your table.",
      "I’m Morgan, the maker behind these pots. I’m finding my way with clay, one piece at a time.\n\nI keep coming back to the things we reach for every day. The mug that fits just right in both hands. A wide bowl for a tangle of noodles. A little vase for a single stem.\n\nI hope you find a piece here that feels at home with you.",
    ].includes(profile.story)
  )
    profile.story = initialProfile.story;
  return profile;
}

export async function permissions() {
  const [account, profile] = await Promise.all([
    getChatGPTUser(),
    getProfile(),
  ]);
  const email = account?.email.trim().toLowerCase();
  const owner = !!email && email === env.STUDIO_OWNER?.trim().toLowerCase();
  const allowed = owner || (!!email && email === profile.manager.toLowerCase());
  const access =
    allowed && account
      ? await checkUnlock(account.userId)
      : { configured: false, expires: 0 };
  return {
    editor: access.expires > 0,
    owner,
    allowed,
    profile,
    account,
    ...access,
  };
}

async function getPieces(all = false): Promise<Piece[]> {
  const rows = await getDb()
    .select()
    .from(pieces)
    .where(all ? undefined : eq(pieces.published, true))
    .orderBy(desc(pieces.created));
  return rows.map(({ id, details, stock, published, revision }) => ({
    ...details,
    id,
    stock,
    published,
    revision,
  }));
}

export async function getCatalog(): Promise<Catalog> {
  const [{ manager, ...profile }, items] = await Promise.all([
    getProfile(),
    getPieces(),
  ]);
  return {
    profile,
    items: items.length || !profile.samples ? items : samples,
  };
}
export async function getStudio() {
  const { editor, owner, profile, allowed, account, configured, expires } =
    await permissions();
  if (!account) return { state: "anonymous" } as const;
  if (!allowed) return { state: "denied" } as const;
  if (!editor) return { state: configured ? "locked" : "setup" } as const;
  const [all, orders] = await Promise.all([
    getPieces(true),
    getDb().select().from(requests).orderBy(desc(requests.created)),
  ]);
  const { manager, ...publicProfile } = profile;
  const data: StudioData = {
    pieces: all,
    orders: orders.map(({ acceptance, ...order }) => order),
    manager: owner ? manager : "",
  };
  return {
    state: "open",
    owner,
    profile: publicProfile,
    data,
    expires,
  } as const;
}
