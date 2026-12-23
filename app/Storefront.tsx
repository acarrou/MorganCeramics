"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  Menu,
  Search,
  Heart,
  ShoppingBag,
  X,
  Plus,
  Minus,
  Check,
  ChevronDown,
  Pause,
  Play,
} from "lucide-react";
import { type Catalog, type Piece, money, initialProfile } from "@/lib/shop";
import { asset, portfolio, commerce, route } from "../lib/paths";
import { Logo, Seal, Glints } from "./art";
import Wheel from "./Wheel";
import { CoverBugs, ShelfBugs, BugsPhoto } from "./Bugs";

type Page = "home" | "shop" | "about" | "piece";
type Panel = "menu" | "search" | "bag" | "saved" | "order" | "success";
type Bag = Record<string, number>;
const links = [
  ["Home", "/", "home"],
  [portfolio ? "Collection" : "Shop", "/shop", "shop"],
  ["About", "/about", "about"],
];
const itemLink = (item: Piece) => route("/piece/" + item.id);
const explore = portfolio ? "Explore the collection" : "Shop the collection";
const searchItems = (items: Piece[], q: string) =>
  items.filter((i) =>
    (i.name + " " + i.category + " " + i.description)
      .toLowerCase()
      .includes(q.toLowerCase().trim()),
  );

function useStored<T>(key: string, initial: T) {
  const [value, set] = useState(initial);
  useEffect(() => {
    if (!key) return;
    const read = () => {
      try {
        set(JSON.parse(localStorage.getItem(key) ?? "null") ?? initial);
      } catch {}
    };
    read();
    window.addEventListener("pageshow", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("pageshow", read);
      window.removeEventListener("storage", read);
    };
  }, [key]);
  const save = (next: T) => {
    set(next);
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  };
  return [value, save] as const;
}

function Drawer({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    (dialog.querySelector("[data-focus]") as HTMLElement | null)?.focus();
    return () => {
      dialog.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="drawer">
        <div className="drawer-heading">
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function Counter({
  value,
  set,
  max,
}: {
  value: number;
  set: (n: number) => void;
  max: number;
}) {
  return (
    <div className="counter">
      <button
        aria-label="Decrease quantity"
        onClick={() => set(value - 1)}
        disabled={value <= 1}
      >
        <Minus size={15} />
      </button>
      {value}
      <button
        aria-label="Increase quantity"
        onClick={() => set(value + 1)}
        disabled={value >= max}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}

function About({
  profile,
  full,
}: {
  profile: Catalog["profile"];
  full: boolean;
}) {
  const [paused, pause] = useState(false);
  return (
    <>
      <section className={"about-block " + (full ? "about-full" : "")}>
        <div className="about-image">
          <img
            src={asset(profile.image)}
            loading={full ? "eager" : "lazy"}
            alt={
              profile.image === initialProfile.image
                ? "AI portrait of Morgan’s clay-covered hands shaping a vessel on the wheel"
                : "Inside Morgan’s pottery practice"
            }
          />
        </div>
        <div className="about-copy">
          <div className="eyebrow">Behind the wheel</div>
          {full ? (
            <h1>
              Hi, I’m <em>Morgan.</em>
            </h1>
          ) : (
            <h2>
              Meet <em>Morgan</em>
            </h2>
          )}
          {profile.story
            .split(/\n+/)
            .filter(Boolean)
            .slice(0, full ? undefined : 2)
            .map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          <aside className="bugs" aria-label="Meet Bugs">
            <BugsPhoto>
              <img
                loading="lazy"
                src={asset(profile.bugsPhoto)}
                alt={
                  profile.bugsPhoto === "/images/bugs.webp"
                    ? "Bugs, Morgan’s one-eyed black pug, wearing pearls among the ferns"
                    : "Bugs, Morgan’s dog"
                }
              />
            </BugsPhoto>
            <div>
              <h3>
                Meet <em>Bugs</em>
                <svg
                  viewBox="0 0 36 32"
                  width="28"
                  height="25"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M14 28C9 22 1 8 6 4S16 6 16 14C18 7 26 1 30 5S32 17 13 29"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </h3>
              <p className="multiline">{profile.bugsNote}</p>
            </div>
          </aside>
          <a className="underlined" href={route(full ? "/shop" : "/about")}>
            {full ? explore : "More about me"}
          </a>
        </div>
      </section>
      <section className="wheel-section">
        <div className="wheel">
          <Wheel paused={paused} />
          <button
            aria-label={paused ? "Play animation" : "Pause animation"}
            className="icon pause"
            onClick={() => pause(!paused)}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        </div>
        <div>
          <h2>
            Clay &amp; <em>glaze</em>
          </h2>
          <p className="multiline">{profile.process}</p>
        </div>
      </section>
      {full && (
        <section className="workbench shell" aria-labelledby="workbench-title">
          <h2 id="workbench-title">
            Before the <em>kiln</em>
          </h2>
          <div>
            {[
              [
                "swirl-1",
                "Deep spiral ridges on a brown clay vase",
                "Carved swirls",
              ],
              [
                "hollow-1",
                "Fine lines and small flowers on the unfired ring vase",
                "Tiny clay flowers",
              ],
              [
                "fluted-2",
                "A fluted terracotta vase on the studio wheel",
                "A rippled rim",
              ],
            ].map(([frame, alt, caption]) => (
              <figure key={frame}>
                <img
                  loading="lazy"
                  src={asset(`/images/pottery/${frame}.webp`)}
                  alt={alt}
                />
                <figcaption>{caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function Storefront({
  page,
  catalog,
  id,
}: {
  page: Page;
  catalog: Catalog;
  id?: string;
}) {
  const { items, profile } = catalog;
  const [panel, open] = useState<Panel | null>(null);
  const [bag, saveBag] = useStored<Bag>(portfolio ? "" : "mc-bag-v1", {});
  const [hearts, saveHearts] = useStored<string[]>(
    portfolio ? "morgan-ceramics-faves" : "mc-faves-v1",
    [],
  );
  const [q, query] = useState("");
  const [filter, setFilter] = useState("All pieces");
  const [sort, setSort] = useState("Newest");
  const [qty, setQty] = useState(1);
  const [slide, setSlide] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState({ id: "", sample: false });
  const product = items.find((p) => p.id === id);
  const saved = items.filter((i) => hearts.includes(i.id));
  const selected = items.filter((i) => !i.stripeUrl && bag[i.id] > 0);
  const unavailable = selected.some((p) => bag[p.id] > p.stock);
  const total = selected.reduce((n, p) => n + bag[p.id] * p.price, 0);
  const count = selected.reduce((n, p) => n + bag[p.id], 0);
  const categories = ["All pieces", ...new Set(items.map((i) => i.category))];
  const found = searchItems(items, q);
  const results = items
    .filter((i) => filter === "All pieces" || i.category === filter)
    .sort((a, b) =>
      sort === "Name, A to Z"
        ? a.name.localeCompare(b.name)
        : sort === "Name, Z to A"
          ? b.name.localeCompare(a.name)
          : sort === "Price, low to high"
            ? a.price - b.price
            : sort === "Price, high to low"
              ? b.price - a.price
              : sort === "Available first"
                ? Number(!a.stock) - Number(!b.stock)
                : 0,
    );
  const nav = links.map(([text, href, key]) => (
    <a
      key={key}
      href={route(href)}
      aria-current={
        key === page || (key === "shop" && page === "piece")
          ? "page"
          : undefined
      }
    >
      {text}
    </a>
  ));
  function heart(p: Piece, big = false) {
    const on = hearts.includes(p.id);
    return (
      <button
        aria-label={(on ? "Unsave " : "Save ") + p.name}
        aria-pressed={on}
        className={"heart icon" + (big ? " big" : "")}
        onClick={() =>
          saveHearts(on ? hearts.filter((x) => x !== p.id) : [...hearts, p.id])
        }
      >
        <Heart fill={on ? "currentColor" : "none"} />
      </button>
    );
  }
  function grid(products: Piece[]) {
    return products.length ? (
      <div className="grid">
        {products.map((p, index) => (
          <article className="product" key={p.id}>
            {page === "shop" && index === Math.min(1, products.length - 1) && (
              <ShelfBugs />
            )}
            <a href={itemLink(p)}>
              <div className="product-image">
                <img loading="lazy" src={asset(p.images[0])} alt="" />
                {p.images[1] && (
                  <img
                    className="alternate"
                    loading="lazy"
                    src={asset(p.images[1])}
                    alt=""
                  />
                )}
                {commerce && !p.stock && <span className="sold">Sold out</span>}
              </div>
              <div className="product-label">
                <h3>{p.name}</h3>
                {commerce && <span>{money(p.price)}</span>}
              </div>
            </a>
            {heart(p)}
          </article>
        ))}
      </div>
    ) : (
      <div className="empty">
        <h3>More pieces are on the way.</h3>
        <p>Check back after the next firing.</p>
      </div>
    );
  }
  function mini(p: Piece, cart = false) {
    return (
      <div className="mini" key={p.id}>
        <a href={itemLink(p)}>
          <img src={asset(p.images[0])} alt={p.name} />
        </a>
        <div>
          <h3>
            <a href={itemLink(p)}>{p.name}</a>
          </h3>
          {portfolio ? (
            <p>{p.category}</p>
          ) : (
            <p>
              {money(p.price)}
              {p.stock === 0
                ? " · Sold out"
                : cart && bag[p.id] > p.stock
                  ? " · Only " + p.stock + " available"
                  : ""}
            </p>
          )}
          {commerce && cart && p.stock > 0 && (
            <Counter
              value={bag[p.id]}
              max={p.stock}
              set={(v) => saveBag({ ...bag, [p.id]: v })}
            />
          )}
        </div>
        {commerce && cart ? (
          <button
            className="underlined small"
            onClick={() => saveBag({ ...bag, [p.id]: 0 })}
          >
            Remove
          </button>
        ) : (
          heart(p, true)
        )}
      </div>
    );
  }
  const heading = {
    search: "Search",
    saved: "Saved pieces",
    bag: commerce ? "Your bag" : "",
    menu: "Menu",
    order: commerce ? "Order request" : "",
    success: commerce ? "Request received" : "",
  };
  const tryOrder = portfolio
    ? undefined
    : async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          const payload = {
            ...Object.fromEntries(new FormData(e.currentTarget)),
            cart: selected.map((p) => ({
              id: p.id,
              quantity: bag[p.id],
              price: p.price,
            })),
          };
          const r = await fetch("/api/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = (await r.json()) as {
            id: string;
            sample: boolean;
            error?: string;
          };
          if (!r.ok) throw Error(data.error);
          setReceipt(data);
          saveBag({});
          open("success");
        } catch (e) {
          setError(
            e instanceof Error
              ? e.message
              : "Couldn’t save your request. Please try again.",
          );
        } finally {
          setBusy(false);
        }
      };
  const browse = (
    <a href={route("/shop")} className="primary">
      {explore}
    </a>
  );
  return (
    <>
      <header className="site-header">
        <div className="shell mast">
          <button
            aria-label="Open menu"
            className="mobile icon"
            onClick={() => open("menu")}
          >
            <Menu />
          </button>
          <Logo />
          <nav>{nav}</nav>
          <div className="utilities">
            <button
              aria-label="Search"
              className="icon"
              onClick={() => {
                query("");
                open("search");
              }}
            >
              <Search />
            </button>
            <button
              aria-label="Saved pieces"
              className="icon saved-link"
              onClick={() => open("saved")}
            >
              <Heart fill={saved.length ? "currentColor" : "none"} />
            </button>
            {commerce && (
              <button
                aria-label={"Bag (" + count + ")"}
                className="bag-link"
                onClick={() => open("bag")}
              >
                <ShoppingBag />
                <span>Bag ({count})</span>
                {count > 0 && <b className="mobile">{count}</b>}
              </button>
            )}
          </div>
        </div>
      </header>
      <main>
        {page === "home" && (
          <>
            <section
              className={
                "cover" +
                (profile.cover.startsWith("/photos/") ? " own-cover" : "") +
                (profile.mobile.startsWith("/photos/") ? " own-mobile" : "")
              }
            >
              <picture>
                <source
                  media="(max-width: 700px)"
                  srcSet={asset(profile.mobile)}
                />
                <img
                  fetchPriority="high"
                  src={asset(profile.cover)}
                  alt={
                    profile.cover.startsWith("/images/") &&
                    profile.mobile.startsWith("/images/")
                      ? "A dark bat mug, a turquoise pot and a textured ring vase with orange and red flowers"
                      : "Handmade pottery from the studio"
                  }
                />
              </picture>
              <CoverBugs />
              <div className="shell cover-content">
                <div className="copy">
                  <div className="eyebrow">Handmade ceramics</div>
                  <h1>
                    Pottery in
                    <br />
                    <em>full color.</em>
                  </h1>
                  <p>{profile.welcome}</p>
                  {browse}
                </div>
              </div>
              <Seal />
            </section>
            <section className="shell feature">
              <div className="section-top">
                <h2>
                  Fresh from the kiln
                  <Glints />
                </h2>
                <a href={route("/shop")} className="underlined">
                  {portfolio ? "All pieces" : "Shop all pieces"}
                </a>
              </div>
              {grid(items.slice(0, 4))}
            </section>
            <About profile={profile} full={false} />
          </>
        )}
        {page === "about" && <About profile={profile} full />}
        {page === "shop" && (
          <section className="shell section shop">
            <div className="eyebrow">Morgan Ceramics</div>
            <div className="shop-title">
              <h1>
                The <em>{portfolio ? "collection" : "shop"}</em>
              </h1>
            </div>
            <p className="shop-intro multiline">{profile.shelf}</p>
            <div className="filter-bar">
              <div>
                {categories.map((cat) => (
                  <button
                    aria-pressed={filter === cat}
                    onClick={() => setFilter(cat)}
                    key={cat}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <label className="select">
                <select
                  aria-label="Sort by"
                  value={sort}
                  onChange={(e) => setSort(e.currentTarget.value)}
                >
                  {(portfolio
                    ? ["Newest", "Name, A to Z", "Name, Z to A"]
                    : [
                        "Newest",
                        "Price, low to high",
                        "Price, high to low",
                        "Available first",
                      ]
                  ).map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </label>
            </div>
            {grid(results)}
            {commerce && items[0]?.sample && (
              <p className="caption">
                From Morgan’s pottery videos · Preview collection with sample
                prices and sizes
              </p>
            )}
          </section>
        )}
        {page === "piece" &&
          (product ? (
            <section className="shell section">
              <nav className="crumbs">
                <a href={route("/shop")}>{portfolio ? "Collection" : "Shop"}</a>{" "}
                / {product.name}
              </nav>
              <div className="detail">
                <div className="gallery">
                  <img
                    src={asset(product.images[slide])}
                    alt={product.name + " view " + (slide + 1)}
                  />
                  {product.images.length > 1 && (
                    <div>
                      {product.images.map((src, i) => (
                        <button
                          aria-label={"View photo " + (i + 1)}
                          key={src}
                          aria-pressed={i === slide}
                          onClick={() => setSlide(i)}
                        >
                          <img src={asset(src)} alt="" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="detail-info">
                  <div className="eyebrow">{product.category}</div>
                  <h1>{product.name}</h1>
                  {commerce && <p className="price">{money(product.price)}</p>}
                  <p className="multiline">{product.description}</p>
                  {(product.dimensions || product.material) && (
                    <dl className="piece-facts">
                      {commerce && product.dimensions && (
                        <div>
                          <dt>Size</dt>
                          <dd>{product.dimensions}</dd>
                        </div>
                      )}
                      {product.material && (
                        <div>
                          <dt>Finish</dt>
                          <dd>{product.material}</dd>
                        </div>
                      )}
                    </dl>
                  )}
                  <div className="detail-actions">
                    {portfolio ? (
                      <a className="primary" href={route("/shop")}>
                        Back to the collection
                      </a>
                    ) : product.stripeUrl && product.stock > 0 ? (
                      <a
                        className="primary"
                        rel="noreferrer"
                        target="_top"
                        href={
                          "/buy/" + product.id + "?revision=" + product.revision
                        }
                      >
                        Buy now
                      </a>
                    ) : (
                      <>
                        {product.stock - (bag[product.id] || 0) > 1 && (
                          <Counter
                            value={qty}
                            max={Math.max(
                              1,
                              product.stock - (bag[product.id] || 0),
                            )}
                            set={setQty}
                          />
                        )}
                        <button
                          disabled={!product.stock}
                          className="primary"
                          onClick={() => {
                            saveBag({
                              ...bag,
                              [product.id]: Math.min(
                                product.stock,
                                (bag[product.id] || 0) + qty,
                              ),
                            });
                            open("bag");
                            setQty(1);
                          }}
                        >
                          {!product.stock
                            ? "Sold out"
                            : bag[product.id] >= product.stock
                              ? "View bag"
                              : "Add to bag"}
                        </button>
                      </>
                    )}
                    {heart(product, true)}
                  </div>
                  {commerce && (
                    <p className="caption">
                      {product.stock === 0
                        ? "This piece is sold out."
                        : product.stripeUrl
                          ? "Checkout for one piece through Stripe."
                          : product.sample
                            ? "Studio preview with a sample price and size. Test requests only."
                            : product.stock === 1
                              ? "One available"
                              : product.stock + " available"}
                    </p>
                  )}
                  {commerce && product.care && (
                    <details>
                      <summary>
                        Care notes <Plus size={17} />
                      </summary>
                      <p className="multiline">{product.care}</p>
                    </details>
                  )}
                  {commerce && product.stock > 0 && (
                    <details>
                      <summary>
                        How to order <Plus size={17} />
                      </summary>
                      <p>
                        {product.stripeUrl
                          ? "Choose Buy now to open Stripe. Review the piece, delivery details and final total there before paying. Each piece is purchased separately."
                          : product.sample
                            ? "This is a sample listing. Add it to your bag to try the request form. No payment or order will be placed."
                            : "Add this piece to your bag and send me a request. I’ll be in touch by email to confirm availability, delivery and the total before you pay."}
                      </p>
                    </details>
                  )}
                </div>
              </div>
              {items.length > 1 && (
                <div className="related">
                  <h2>More from the studio</h2>
                  {grid(items.filter((i) => i.id !== id).slice(0, 4))}
                </div>
              )}
            </section>
          ) : (
            <div className="empty section">
              <h2>This piece is no longer listed.</h2>
              {browse}
            </div>
          ))}
      </main>
      <footer>
        <div className="shell">
          <Logo />
          <nav>
            {nav}
            <button onClick={() => open("saved")}>Saved pieces</button>
          </nav>
          <span>© {new Date().getFullYear()} Morgan Ceramics</span>
        </div>
      </footer>
      {panel && (
        <Drawer key={panel} title={heading[panel]} close={() => open(null)}>
          {panel === "menu" && (
            <nav className="menu-links">
              {nav}
              <button onClick={() => open("saved")}>
                Saved pieces ({saved.length})
              </button>
            </nav>
          )}
          {panel === "search" && (
            <>
              <label className="search">
                <Search />
                <input
                  data-focus
                  value={q}
                  onChange={(e) => query(e.target.value)}
                  aria-label="Search pottery"
                  placeholder="Search mugs, bowls, vases…"
                />
              </label>
              <p className="caption">
                {q.trim() ? found.length + " results" : "All pieces"}
              </p>
              {found.map((p) => mini(p))}
              {!found.length && (
                <p>
                  Try another search or{" "}
                  <a href={route("/shop")} className="underlined">
                    {portfolio ? "browse the collection" : "browse the shop"}
                  </a>
                  .
                </p>
              )}
            </>
          )}
          {panel === "saved" &&
            (saved.length ? (
              saved.map((p) => mini(p))
            ) : (
              <div className="empty">
                <Heart />
                <h3>No saved pieces yet</h3>
                <p>Tap the heart on a piece to save it here.</p>
                {browse}
              </div>
            ))}
          {commerce &&
            panel === "bag" &&
            (count ? (
              <>
                {selected.map((p) => mini(p, true))}
                <div className="bag-end">
                  <div className="subtotal">
                    Subtotal <span>{money(total)}</span>
                  </div>
                  <p>
                    {unavailable
                      ? "Update your bag to match the available quantities."
                      : selected[0].sample
                        ? "Preview pieces only. You can try sending a test request."
                        : "Request an order and arrange delivery and payment directly with Morgan."}
                  </p>
                  <button
                    className="primary"
                    disabled={unavailable}
                    onClick={() => {
                      setError("");
                      open("order");
                    }}
                  >
                    Request order
                  </button>
                  <button className="underlined" onClick={() => open(null)}>
                    Continue shopping
                  </button>
                </div>
              </>
            ) : (
              <div className="empty">
                <ShoppingBag />
                <h3>Your bag is empty</h3>
                <p>Find something for your everyday rituals.</p>
                {browse}
              </div>
            ))}
          {commerce && panel === "order" && (
            <form onSubmit={tryOrder} className="fields">
              {selected.map((p) => (
                <div className="subtotal" key={p.id}>
                  {p.name} × {bag[p.id]}
                  <span>{money(bag[p.id] * p.price)}</span>
                </div>
              ))}
              <div className="subtotal">
                <b>Subtotal</b>
                <b>{money(total)}</b>
              </div>
              <p>
                {selected[0]?.sample
                  ? "This is a preview. You can try sending a request without placing an order or making a payment."
                  : "Morgan will review your request before confirming delivery and payment by email. No payment is taken here."}
              </p>
              <label>
                Name
                <input
                  required
                  name="name"
                  autoComplete="name"
                  maxLength={100}
                />
              </label>
              <label>
                Email
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={200}
                />
              </label>
              <label>
                Note for Morgan (optional)
                <textarea rows={3} name="note" maxLength={900} />
              </label>
              {error && <p role="alert">{error}</p>}
              <button className="primary" disabled={busy}>
                {busy
                  ? "Sending…"
                  : selected[0]?.sample
                    ? "Send test request"
                    : "Send order request"}
              </button>
              <button
                type="button"
                className="underlined"
                disabled={busy}
                onClick={() => open("bag")}
              >
                Back to bag
              </button>
            </form>
          )}
          {commerce && panel === "success" && (
            <div className="empty">
              <Check />
              <h3>{receipt.sample ? "Test request saved" : "Thank you!"}</h3>
              <p>
                Request #{receipt.id.slice(0, 8).toUpperCase()} was received.{" "}
                {receipt.sample
                  ? "This was a preview."
                  : "Morgan can follow up using the email you provided."}{" "}
                No payment was taken.
              </p>
              <button className="primary" onClick={() => open(null)}>
                Done
              </button>
            </div>
          )}
        </Drawer>
      )}
    </>
  );
}
