export type Details = {
  name: string;
  category: string;
  description: string;
  price: number;
  dimensions: string;
  material?: string;
  care?: string;
  images: string[];
  stripeUrl?: string;
};
export type Piece = Details & {
  id: string;
  stock: number;
  published: boolean;
  revision: number;
  sample?: boolean;
};
export type Profile = {
  story: string;
  bugsPhoto: string;
  bugsNote: string;
  welcome: string;
  shelf: string;
  process: string;
  image: string;
  cover: string;
  mobile: string;
  samples: boolean;
  manager: string;
};
export type Line = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};
export type OrderState = "New" | "Accepted" | "Declined" | "Fulfilled";
export type Order = {
  id: string;
  name: string;
  email: string;
  note: string;
  status: OrderState;
  lines: Line[];
  sample: boolean;
  created: number;
};
export type Catalog = {
  items: Piece[];
  profile: Omit<Profile, "manager">;
};
export type StudioData = { pieces: Piece[]; orders: Order[]; manager: string };
export const categories = [
  "Mugs",
  "Bowls",
  "Vases",
  "Pitchers",
  "Plates",
  "Dishes",
  "Other",
];
export function money(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
}
export const initialProfile: Profile = {
  welcome:
    "I’m Morgan. I make mugs, bowls and sculptural vases in small batches.",
  shelf:
    "A few pieces from my latest kiln loads. Look closely for little clay flowers, a curl of pumpkin vine and a bat with its wings spread wide.",
  process:
    "The same glaze can turn deep teal inside a pot and pale green along the rim. I like to leave a ridge here and there for the glaze to catch on. Opening the kiln is how I find out what worked.",
  story:
    "Sometimes I make a mug just because I want to draw a bat with wings long enough to wrap around it.\n\nOther days I start with a shape. For the ring vase, I left a little window in the middle, ran fine lines around it and added tiny roses, one petal at a time.\n\nI’m still figuring out what clay can do. If you bring a piece home, I’d love to see what you put in it.",
  image: "/images/morgan-making.webp",
  bugsPhoto: "/images/bugs.webp",
  bugsNote:
    "I wear clay. Bugs wears pearls. Only one of us dressed up on purpose.",
  cover: "/images/pottery/cover-window.webp",
  mobile: "/images/pottery/phone-window.webp",
  samples: true,
  manager: "",
};

export const samples: Piece[] = [
  [
    "bat",
    "Midnight Bat Mug",
    "Mugs",
    4800,
    "I drew this little bat one wing at a time. Turn the mug around and you’ll find a spiderweb on the other side. A fine red line runs along the rim.",
    "12 fl oz · 3½ in high",
    "Glossy espresso glaze with fine ivory linework",
  ],
  [
    "lagoon",
    "Lagoon Pot",
    "Vases",
    5600,
    "A round, open pot with a pool of dark turquoise inside. I love the way the blue breaks into tiny flecks where it meets the pale green.",
    "4 in high · 5 in wide",
    "Layered turquoise and seafoam glazes",
  ],
  [
    "blue-ash",
    "Blue Ash Bowl",
    "Bowls",
    6400,
    "I could turn this bowl around all afternoon. Little ochre branches spread out from the center, with a deeper band of blue just under the rim.",
    "8½ in wide · 2 in high",
    "Mottled blue glaze with golden flecks",
  ],
  [
    "hollow",
    "Rose Ring Vase",
    "Vases",
    9600,
    "I combed lines all the way around the opening, then made each of the tiny flowers by hand. Here it is on the studio wheel, before firing.",
    "8 in high · 6 in wide",
    "Unfired ivory clay with sculpted flowers",
  ],
  [
    "ribbon",
    "Ribbon Mug",
    "Mugs",
    4400,
    "A speckled ribbon of rust dips into soft blue and curls back up into bright yellow. I tucked a whole swirl of pink and red inside.",
    "10 fl oz · 3½ in high",
    "Lemon yellow and blue glaze with a russet wave",
  ],
  [
    "ember",
    "Ember Bowl",
    "Bowls",
    5200,
    "The little foot lifts this bowl just off the table. The flecked orange outside gives way to a ring of violet and a pool of blue inside.",
    "6 in wide · 3 in high",
    "Spiced orange glaze with violet flecks",
  ],
  [
    "pumpkin",
    "Pumpkin Mug",
    "Mugs",
    4600,
    "I wanted the handle to curl back on itself like a pumpkin vine. The red glaze settles into the grooves between the rounded ribs, with deep blue just inside the wavy rim.",
    "12 fl oz · 3 in high",
    "Copper red glaze with an olive green handle",
  ],
  [
    "sprig",
    "Little Twig Dish",
    "Dishes",
    2800,
    "A small dish for the rings I take off before I sit down at the wheel. I kept the edges wavy and left a single branch in the middle.",
    "4 in wide · 4½ in long",
    "Warm brown glaze with a moss green edge",
  ],
].map(([id, name, category, price, description, dimensions, material]) => ({
  id: String(id),
  name: String(name),
  category: String(category),
  description: String(description),
  dimensions: String(dimensions),
  price: Number(price),
  stock: 1,
  images: [1, 2, 3].map((view) => `/images/pottery/${id}-${view}.webp`),
  revision: 0,
  published: true,
  sample: true,
  material: String(material),
  care: "Wash gently by hand with a soft sponge and dry with a tea towel.",
}));
