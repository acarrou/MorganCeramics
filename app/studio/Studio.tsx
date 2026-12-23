"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Plus, X, ChevronDown, ImagePlus, Check, Mail } from "lucide-react";
import {
  categories,
  initialProfile,
  samples as examples,
  money,
  type Catalog,
  type Piece,
  type StudioData,
  type Order,
} from "@/lib/shop";
import { livePaymentLink, invalidLink } from "@/lib/payments";
import { PasswordForm } from "./Gate";
import "./studio.css";

const pages = [
  "Listings",
  "Requests",
  "Payments",
  "About & settings",
  "Access",
];
async function upload(file: File) {
  const source = URL.createObjectURL(file);
  try {
    if (file.size > 30000000) throw Error("Choose a photo smaller than 30 MB.");
    const img = new Image();
    img.src = source;
    try {
      await img.decode();
    } catch {
      throw Error(
        "That format couldn’t be opened. Try a JPEG, PNG or WebP photo.",
      );
    }
    const scale = Math.min(
      1920 / Math.max(img.naturalWidth, img.naturalHeight),
      1,
    );
    const surface = document.createElement("canvas");
    surface.width = Math.max(1, Math.round(img.naturalWidth * scale));
    surface.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = surface.getContext("2d")!;
    ctx.fillStyle = "#fbf8f1";
    ctx.fillRect(0, 0, surface.width, surface.height);
    ctx.drawImage(img, 0, 0, surface.width, surface.height);
    const body = await new Promise<Blob | null>((done) =>
      surface.toBlob(done, "image/jpeg", 0.89),
    );
    if (!body) throw Error("Try a smaller photo.");
    const r = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "image/jpeg" },
      body,
    });
    const result = (await r.json()) as { url: string; error: string };
    if (!r.ok) throw Error(result.error);
    return result.url;
  } finally {
    URL.revokeObjectURL(source);
  }
}

function Photos({
  images,
  set,
  working,
  change,
  single = false,
  name = "Studio photo",
}: {
  name?: string;
  images: string[];
  set: (next: string[]) => void;
  working: boolean;
  change: (v: boolean) => void;
  single?: boolean;
}) {
  const [error, warn] = useState("");
  async function add(files: File[]) {
    if (!files.length) return;
    if (!single && files.length + images.length > 6) {
      warn("Please choose up to six photos in total.");
      return;
    }
    change(true);
    warn("");
    const next = single ? [] : [...images];
    try {
      for (const f of files) {
        next.push(await upload(f));
        set([...next]);
      }
    } catch (err) {
      warn(err instanceof Error ? err.message : "Upload failed. Try again.");
    } finally {
      change(false);
    }
  }
  return (
    <div className="photo-field">
      <div className="field-title">{single ? name : "Photos"}</div>
      <div className="photo-options">
        {images.map((src, i) => (
          <div key={src}>
            <img src={src} alt={"Photo " + (i + 1)} />
            {!single && (
              <>
                <button
                  type="button"
                  disabled={working}
                  onClick={() => set(images.filter((s) => s !== src))}
                  aria-label={"Remove photo " + (i + 1)}
                >
                  <X size={17} />
                </button>
                {i === 0 ? (
                  <span>Cover</span>
                ) : (
                  <button
                    type="button"
                    disabled={working}
                    onClick={() =>
                      set([src, ...images.filter((s) => s !== src)])
                    }
                  >
                    Make cover
                  </button>
                )}
              </>
            )}
          </div>
        ))}
        {images.length < 6 && (
          <label className="add-photo">
            <ImagePlus />
            {working ? "Uploading…" : single ? "Change photo" : "Add photos"}
            <input
              type="file"
              aria-label={
                single ? "Change " + name.toLowerCase() : "Add photos"
              }
              accept="image/jpeg,image/png,image/webp,image/heic,image/avif"
              multiple={!single}
              disabled={working}
              onChange={(e) => {
                void add(Array.from(e.currentTarget.files || []));
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      {!single && (
        <p className="caption">
          Add up to six photos. The cover appears in the shop.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export default function Studio({
  data,
  catalog,
}: {
  data: StudioData;
  catalog: { profile: Catalog["profile"]; owner: boolean };
}) {
  const [page, go] = useState(0);
  useEffect(() => {
    function openSection() {
      const section = location.hash.slice(1);
      const index = [
        "listings",
        "requests",
        "payments",
        "settings",
        "access",
      ].indexOf(section);
      if (section === "new") {
        go(0);
        begin("new");
        return;
      }
      if (index > 0 && (index !== 4 || catalog.owner)) select(index);
    }
    openSection();
    try {
      const saved = sessionStorage.getItem("studio-saved");
      if (saved) {
        report(saved);
        sessionStorage.removeItem("studio-saved");
      }
    } catch {}
    window.addEventListener("hashchange", openSection);
    return () => window.removeEventListener("hashchange", openSection);
  }, []);
  const [edit, setEdit] = useState<Piece | "new" | null>(null);
  const [base, setBase] = useState<Piece | null>(null);
  const [kind, setKind] = useState(categories[0]);
  const [description, describe] = useState("");
  const [stripeUrl, setStripeUrl] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [profile, storeProfile] = useState(catalog.profile);
  const [manager, storeManager] = useState(data.manager);
  const [portrait, setPortrait] = useState([profile.image]);
  const [bugs, setBugs] = useState([profile.bugsPhoto]);
  const [wide, setWide] = useState([profile.cover]);
  const [phone, setPhone] = useState([profile.mobile]);
  const [working, change] = useState(false);
  const [error, warn] = useState("");
  const [busy, start] = useState(false);
  const [confirm, ask] = useState(false);
  const [accept, verify] = useState("");
  const [notice, report] = useState("");
  const current = edit && edit !== "new" ? edit : null;
  const values = current ?? base;
  const descriptionExample =
    examples.find((x) => x.category === kind)?.description ??
    (kind === "Plates"
      ? "I left a little ridge around the edge of this plate for the blue glaze to pool in."
      : "I carved soft ridges into the clay so the color gathers in the grooves and lightens over the raised edges.");
  const blocked = busy || working;
  const pending = data.orders.filter((o) => o.status === "New").length;
  const samples = profile.samples && !data.pieces.some((p) => p.published);

  function select(n: number) {
    go(n);
    setPortrait([profile.image]);
    setWide([profile.cover]);
    setPhone([profile.mobile]);
    setEdit(null);
    setBase(null);
    warn("");
    report("");
    ask(false);
    verify("");
    if (typeof window !== "undefined")
      history.replaceState(
        null,
        "",
        [
          "/studio",
          "/studio#requests",
          "/studio#payments",
          "/studio#settings",
          "/studio#access",
        ][n],
      );
  }
  function begin(p: Piece | "new", similar: Piece | null = null) {
    const prefill = p === "new" ? similar : p;
    setEdit(p);
    setBase(similar);
    setKind(prefill?.category ?? categories[0]);
    describe(prefill?.description ?? "");
    if (typeof window !== "undefined")
      history.replaceState(
        null,
        "",
        p === "new" && !similar ? "/studio#new" : "/studio",
      );
    setStripeUrl(p === "new" ? "" : (p.stripeUrl ?? ""));
    setPhotos(p === "new" ? [] : p.images);
    warn("");
    report("");
    ask(false);
    window.scrollTo(0, 0);
  }
  async function submit(payload: Record<string, unknown>, stay = false) {
    if (blocked) return;
    start(true);
    warn("");
    report("");
    try {
      const r = await fetch("/api/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await r.json()) as { error: string };
      if (!r.ok) throw Error(result.error);
      if (stay) {
        if (payload.action === "profile")
          storeProfile({
            story: String(payload.story),
            bugsPhoto: bugs[0],
            bugsNote: String(payload.bugsNote),
            welcome: String(payload.welcome),
            shelf: String(payload.shelf),
            process: String(payload.process),
            image: portrait[0],
            cover: wide[0],
            mobile: phone[0],
            samples: !!payload.samples,
          });
        if (payload.action === "manager") storeManager(String(payload.email));
        report("Changes saved.");
        start(false);
      } else {
        if (payload.action === "save") {
          try {
            sessionStorage.setItem(
              "studio-saved",
              payload.published
                ? "Your piece is in the shop."
                : "Draft saved. Only studio managers can see it.",
            );
          } catch {}
          window.location.replace("/studio");
        } else window.location.reload();
      }
    } catch (err) {
      warn(
        err instanceof Error ? err.message : "We couldn’t save these changes.",
      );
      start(false);
    }
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!photos.length) {
      warn("Add at least one photo.");
      return;
    }
    if (stripeUrl.trim() && !livePaymentLink(stripeUrl.trim())) {
      warn(invalidLink);
      return;
    }
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const published =
      (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
      "publish";
    void submit({
      action: "save",
      ...fields,
      stripeUrl: stripeUrl.trim(),
      images: photos,
      published,
      id: current?.id,
      revision: current?.revision ?? 0,
      price: Math.round(Number(fields.price) * 100),
      stock: Number(fields.stock),
    });
  }
  function requestCard(o: Order) {
    const update = (status: string) =>
      submit({ action: "order", id: o.id, status });
    return (
      <article className="request" key={o.id}>
        <div className="order-label">
          <span>
            #{o.id.slice(0, 8).toUpperCase()} ·{" "}
            {new Date(o.created).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            })}
          </span>
          <strong>
            {o.sample && "Test · "}
            {o.status}
          </strong>
        </div>
        <h3>{o.name}</h3>
        <a
          className="contact"
          href={
            "mailto:" +
            encodeURIComponent(o.email) +
            "?subject=" +
            encodeURIComponent("Morgan Ceramics · Request " + o.id.slice(0, 8))
          }
        >
          <Mail size={17} />
          {o.email}
        </a>
        {o.note && <p className="multiline">{o.note}</p>}
        <div className="lines">
          {o.lines.map((l) => (
            <div className="subtotal" key={l.id}>
              {l.name} × {l.quantity}
              <span>{money(l.price * l.quantity)}</span>
            </div>
          ))}
          <div className="subtotal">
            <b>Subtotal</b>
            <b>
              {money(o.lines.reduce((n, l) => n + l.price * l.quantity, 0))}
            </b>
          </div>
        </div>
        <div className="studio-actions">
          {o.status === "New" &&
            (accept === o.id ? (
              <>
                <p>
                  {o.sample
                    ? "Test requests don’t affect stock."
                    : "Accepting deducts these pieces from stock. Contact the customer separately to arrange payment."}
                </p>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => update("Accepted")}
                >
                  Confirm acceptance
                </button>
                <button className="underlined" onClick={() => verify("")}>
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => verify(o.id)}
                >
                  Accept
                </button>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => verify("decline" + o.id)}
                >
                  Decline
                </button>
              </>
            ))}
          {o.status === "Accepted" && (
            <button
              className="primary"
              disabled={busy}
              onClick={() => update("Fulfilled")}
            >
              Mark fulfilled
            </button>
          )}
          {o.sample && (
            <button
              className="underlined"
              disabled={busy}
              onClick={() => update("Delete test")}
            >
              Delete test
            </button>
          )}
        </div>
        {accept === "decline" + o.id && (
          <div className="studio-actions">
            <p>Decline this request? Stock will stay the same.</p>
            <button
              className="danger"
              disabled={busy}
              onClick={() => update("Declined")}
            >
              Confirm decline
            </button>
            <button className="underlined" onClick={() => verify("")}>
              Cancel
            </button>
          </div>
        )}
      </article>
    );
  }
  return (
    <section className="section shell studio">
      <div className="eyebrow">Private workspace</div>
      <div className="section-top">
        <h1>Studio</h1>
        <a href="/shop" className="underlined">
          View shop
        </a>
      </div>
      <div className="tabs">
        {pages.slice(0, catalog.owner ? 5 : 4).map((s, i) => (
          <button
            key={s}
            aria-pressed={page === i}
            disabled={blocked}
            onClick={() => select(i)}
          >
            {s}
            {i === 1 && pending > 0 ? " (" + pending + ")" : ""}
          </button>
        ))}
      </div>
      {page === 0 &&
        (!edit ? (
          <>
            <div className="section-top">
              <h2>Your pieces</h2>
              <button className="primary" onClick={() => begin("new")}>
                <Plus size={19} /> Add piece
              </button>
            </div>
            {notice && (
              <p role="status" className="notice saved-piece">
                <Check size={18} />
                {notice}{" "}
                <button className="underlined" onClick={() => begin("new")}>
                  Add another
                </button>
              </p>
            )}
            {samples && (
              <p className="tip">
                The shop is showing {examples.length} sample pieces. Publishing
                your first listing will hide them automatically. You can also
                turn them off in About & settings.
              </p>
            )}
            {data.pieces.length === 0 && (
              <div className="empty start">
                <ImagePlus />
                <h3>Add your first piece</h3>
                <p>
                  Choose a few photos, write a description and set a price. You
                  can save a draft before publishing.
                </p>
                <button className="underlined" onClick={() => begin("new")}>
                  Create a listing
                </button>
              </div>
            )}
            {data.pieces.map((p) => (
              <div key={p.id} className="mini">
                <img src={p.images[0]} alt="" />
                <div>
                  <h3>{p.name}</h3>
                  <p>
                    {money(p.price)} · {p.stock} in stock
                  </p>
                  <p className="caption">
                    {!p.published
                      ? "Draft"
                      : p.stock
                        ? "Published"
                        : "Sold out"}{" "}
                    · {p.stripeUrl ? "Stripe" : "Order requests"}
                  </p>
                </div>
                <div className="piece-actions">
                  <button className="secondary" onClick={() => begin(p)}>
                    Edit
                  </button>
                  <button
                    className="underlined"
                    onClick={() => begin("new", p)}
                  >
                    Make similar
                  </button>
                </div>
              </div>
            ))}
          </>
        ) : (
          <form className="fields editor" onSubmit={save}>
            <div className="section-top">
              <h2>{current ? "Edit piece" : "Add a piece"}</h2>
              <button
                type="button"
                className="underlined"
                disabled={blocked}
                onClick={() => select(0)}
              >
                Cancel
              </button>
            </div>
            {base && (
              <p className="tip">
                Starting with the details from <strong>{base.name}</strong>.
                Give this piece a name and its own photos. The original listing
                stays as it is. Add a new Stripe link if you want to take
                payment online.
              </p>
            )}
            <Photos
              images={photos}
              set={setPhotos}
              working={working}
              change={change}
            />
            <label>
              Piece name
              <input
                name="name"
                required
                maxLength={90}
                defaultValue={current?.name}
                placeholder="e.g. Blue Ash Bowl"
              />
            </label>
            <div className="studio-row">
              <label>
                Price (USD)
                <input
                  type="number"
                  min=".01"
                  max="999999.99"
                  step=".01"
                  name="price"
                  required
                  placeholder="0.00"
                  defaultValue={values ? values.price / 100 : undefined}
                />
              </label>
              <label>
                Quantity
                <input
                  type="number"
                  name="stock"
                  min="0"
                  max="999"
                  step="1"
                  required
                  defaultValue={current?.stock ?? 1}
                />
              </label>
              <label>
                Category
                <span className="select">
                  <select
                    name="category"
                    value={kind}
                    onChange={(e) => setKind(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} />
                </span>
              </label>
            </div>
            <label>
              Description
              <textarea
                required
                name="description"
                maxLength={2400}
                rows={5}
                value={description}
                onChange={(e) => describe(e.target.value)}
                placeholder={descriptionExample}
              />
            </label>
            <div className="example-tools">
              <p className="caption">
                Give a sense of the shape and colors. What’s one detail you
                love?
              </p>
              {!description.trim() && (
                <button
                  className="underlined"
                  type="button"
                  onClick={() => describe(descriptionExample)}
                >
                  Use example wording
                </button>
              )}
            </div>
            <label>
              Size or capacity (optional)
              <input
                name="dimensions"
                maxLength={180}
                defaultValue={values?.dimensions}
                placeholder="e.g. 7 in wide · 3 in high"
              />
            </label>
            <label>
              Clay and finish (optional)
              <input
                name="material"
                maxLength={180}
                defaultValue={values?.material}
                placeholder="e.g. Speckled stoneware with a satin glaze"
              />
            </label>
            <label>
              Care notes (optional)
              <textarea
                name="care"
                rows={2}
                maxLength={600}
                defaultValue={values?.care}
                placeholder="How should someone clean or look after this piece?"
              />
            </label>
            <section className="payment-field">
              <label>
                Stripe Payment Link (optional)
                <input
                  type="url"
                  placeholder="https://buy.stripe.com/…"
                  autoComplete="off"
                  value={stripeUrl}
                  onChange={(e) => setStripeUrl(e.target.value)}
                  maxLength={250}
                />
              </label>
              {stripeUrl.trim() ? (
                <>
                  <p>
                    Customers will see <strong>Buy now</strong>. Check that
                    Stripe shows the same item and price. Set a payment limit
                    for the stock available, then update stock here after each
                    paid sale.
                  </p>
                  {livePaymentLink(stripeUrl.trim()) && (
                    <a
                      href={stripeUrl.trim()}
                      className="underlined"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Check checkout page
                    </a>
                  )}
                </>
              ) : (
                <p>
                  Leave blank for order requests. To take payments, create a
                  live, fixed-price link for this piece in Stripe. For a unique
                  piece set the payment limit to one.
                </p>
              )}
              <a
                className="underlined"
                href="https://dashboard.stripe.com/payment-links/create"
                target="_blank"
                rel="noopener noreferrer"
              >
                Create link in Stripe
              </a>
              {current?.stripeUrl && (
                <p>
                  Removing this link, unpublishing or deleting the listing won’t
                  deactivate the link in Stripe. Disable it there too.
                </p>
              )}
            </section>
            <p className="caption">
              A quantity of zero shows “Sold out”. Drafts are hidden from
              shoppers.
            </p>
            {error && <p role="alert">{error}</p>}
            <div className="studio-actions">
              <button className="primary" value="publish" disabled={blocked}>
                {busy
                  ? "Saving…"
                  : current?.published
                    ? "Save changes"
                    : "Publish piece"}
              </button>
              <button className="secondary" value="draft" disabled={blocked}>
                {current?.published ? "Move to drafts" : "Save draft"}
              </button>
              {current && (
                <button
                  type="button"
                  className="danger"
                  disabled={blocked}
                  onClick={() => ask(true)}
                >
                  Delete
                </button>
              )}
            </div>
            {confirm && current && (
              <div className="tip">
                <p>Permanently remove “{current.name}”?</p>
                <div className="studio-actions">
                  <button
                    className="danger"
                    type="button"
                    disabled={blocked}
                    onClick={() =>
                      submit({
                        action: "delete",
                        id: current.id,
                        revision: current.revision,
                      })
                    }
                  >
                    Yes, delete piece
                  </button>
                  <button
                    type="button"
                    className="underlined"
                    onClick={() => ask(false)}
                  >
                    Keep piece
                  </button>
                </div>
              </div>
            )}
          </form>
        ))}
      {page === 1 && (
        <>
          <h2>Order requests</h2>
          <p className="tip">
            Review requests here and email customers directly. Accepting a real
            request updates your stock. Payments, shipping and email replies are
            handled separately.
          </p>
          {!data.orders.length && (
            <div className="empty start">
              <Mail />
              <h3>No requests yet</h3>
              <p>Requests from the shop will appear here.</p>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          {data.orders.map(requestCard)}
        </>
      )}
      {page === 2 && (
        <div className="fields editor payment-setup">
          <h2>Sell with Stripe</h2>
          <p>
            Customers can pay for one piece at a time on Stripe’s checkout page.
            Pieces without a link stay available by request.
          </p>
          <div className="tip">
            <b>
              {
                data.pieces.filter(
                  (p) => p.published && p.stripeUrl && p.stock > 0,
                ).length
              }{" "}
              published listings with a payment link
            </b>
            <p>
              Sample pieces only accept test requests. They can’t collect money.
            </p>
          </div>
          <h3>Set up a payment link</h3>
          <ol>
            <li>
              Sign in to the Stripe account that should receive the money. Make
              sure it’s activated for live payments.
            </li>
            <li>
              Create a one-time payment link for this piece. Match the listing’s
              USD price, keep quantity fixed at one and set{" "}
              <b>Limit the number of payments</b> to the available stock. For a
              one-of-a-kind piece, enter 1.
            </li>
            <li>
              For shipped orders, collect the shipping address and configure
              delivery countries, rates and applicable taxes in Stripe.
            </li>
            <li>
              Paste the live link into the listing. Check the Stripe page, then
              publish. Never paste a secret key.
            </li>
          </ol>
          <div className="studio-actions">
            <a
              className="primary"
              target="_blank"
              rel="noopener noreferrer"
              href="https://dashboard.stripe.com/payment-links/create"
            >
              Create link in Stripe
            </a>
            <button className="secondary" onClick={() => select(0)}>
              Manage listings
            </button>
          </div>
          <h3>After a sale</h3>
          <p>
            Paid orders appear in Stripe. Verify the payment there before
            shipping, then edit the quantity here. Set it to zero to show “Sold
            out”. Stock doesn’t sync automatically.
          </p>
          <p>
            If an item sells elsewhere or goes off sale, deactivate its payment
            link in Stripe too. A previously shared link can still be used until
            deactivated.
          </p>
          <div className="studio-actions">
            <a
              href="https://dashboard.stripe.com/payments"
              target="_blank"
              rel="noopener noreferrer"
              className="underlined"
            >
              View Stripe payments
            </a>
            <a
              href="https://docs.stripe.com/payment-links/customize"
              target="_blank"
              rel="noopener noreferrer"
              className="underlined"
            >
              Payment limits guide
            </a>
          </div>
        </div>
      )}
      {page === 3 && (
        <form
          className="fields editor"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void submit(
              {
                action: "profile",
                story: f.get("story"),
                bugsNote: f.get("bugsNote"),
                bugsPhoto: bugs[0],
                welcome: f.get("welcome"),
                shelf: f.get("shelf"),
                process: f.get("process"),
                image: portrait[0],
                cover: wide[0],
                mobile: phone[0],
                samples: f.has("samples"),
              },
              true,
            );
          }}
        >
          <h2>Shop wording</h2>
          <p>
            Make these examples your own. These notes appear on the storefront
            and can be changed anytime.
          </p>
          <label>
            Home page introduction
            <textarea
              name="welcome"
              required
              maxLength={78}
              rows={2}
              defaultValue={profile.welcome}
            />
          </label>
          <label>
            Shop introduction
            <textarea
              name="shelf"
              required
              maxLength={320}
              rows={3}
              defaultValue={profile.shelf}
            />
          </label>
          <label>
            Clay &amp; glaze
            <textarea
              name="process"
              required
              maxLength={600}
              rows={4}
              defaultValue={profile.process}
            />
          </label>
          <h2>About Morgan</h2>
          <p>
            Edit the introduction on the home and About pages. The first two
            paragraphs appear on the home page.
          </p>
          <Photos
            images={portrait}
            set={setPortrait}
            working={working}
            change={change}
            single
          />
          <label>
            Story
            <textarea
              rows={10}
              maxLength={4000}
              name="story"
              required
              defaultValue={profile.story}
            />
          </label>
          {portrait[0] !== initialProfile.image && (
            <button
              type="button"
              className="underlined"
              disabled={blocked}
              onClick={() => setPortrait([initialProfile.image])}
            >
              Restore studio portrait
            </button>
          )}
          <h2>Meet Bugs</h2>
          <Photos
            name="Bugs’s photo"
            images={bugs}
            set={setBugs}
            working={working}
            change={change}
            single
          />
          {bugs[0] !== initialProfile.bugsPhoto && (
            <button
              type="button"
              className="underlined"
              disabled={blocked}
              onClick={() => setBugs([initialProfile.bugsPhoto])}
            >
              Restore photo in the ferns
            </button>
          )}
          <label>
            Note about Bugs
            <textarea
              rows={3}
              name="bugsNote"
              required
              maxLength={240}
              defaultValue={profile.bugsNote}
            />
          </label>
          <h2>Cover photos</h2>
          <p>
            Use a wide landscape photo for desktop with your pottery on the
            right. For phones, use a vertical photo with your pieces near the
            bottom. Leave light, open space for the title.
          </p>
          <div className="covers">
            <Photos
              name="Desktop cover"
              images={wide}
              set={setWide}
              working={working}
              change={change}
              single
            />
            <Photos
              name="Phone cover"
              images={phone}
              set={setPhone}
              working={working}
              change={change}
              single
            />
          </div>
          {(wide[0].startsWith("/photos/") ||
            phone[0].startsWith("/photos/")) && (
            <button
              type="button"
              className="underlined"
              disabled={blocked}
              onClick={() => {
                setWide([initialProfile.cover]);
                setPhone([initialProfile.mobile]);
              }}
            >
              Restore original covers
            </button>
          )}
          <label className="toggle">
            <input
              name="samples"
              type="checkbox"
              defaultChecked={profile.samples}
            />
            Show sample pieces when no listings are published
          </label>
          <button className="primary" disabled={blocked}>
            Save changes
          </button>
        </form>
      )}
      {page === 3 && (
        <details className="password-change">
          <summary>
            Change my studio password <Plus size={18} />
          </summary>
          <PasswordForm mode="change" />
        </details>
      )}
      {page === 4 && catalog.owner && (
        <form
          className="fields editor"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(
              {
                action: "manager",
                email: new FormData(e.currentTarget).get("email"),
              },
              true,
            );
          }}
        >
          <h2>Studio access</h2>
          <p>
            Enter Morgan’s ChatGPT email to let her edit pieces, update the
            About page and review customer requests. Leave it blank to remove
            access. She’ll create her own studio password on her first visit to
            this private page.
          </p>
          <p>
            For a private site, also share the site with her through its sharing
            settings. Saving here won’t send an invitation.
          </p>
          <label>
            Studio manager email
            <input
              type="email"
              name="email"
              placeholder="Morgan’s email"
              defaultValue={manager}
              maxLength={254}
            />
          </label>
          <button className="primary" disabled={busy}>
            Save access
          </button>
        </form>
      )}
      {page > 1 && error && <p role="alert">{error}</p>}
      {page > 0 && notice && (
        <p className="notice" role="status">
          <Check size={18} />
          {notice}
        </p>
      )}
    </section>
  );
}
