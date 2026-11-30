/**
 * The /listings guide: "What's the plan?" (INSID-285, direction Q of the
 * INSID-279 mockups). Plans are occasions people go out for; each one maps to
 * categories and Peekaboo tags on the server (lib/listings/guide.ts). This
 * module is client-safe: definitions, the view a URL describes, and its query.
 */
import { EVENT_AREAS } from "@/lib/events/areas";

export type PlanGroup = "eat" | "out";

export interface Plan {
  slug: string;
  /** Full name, used for the section title and on desktop circles. */
  name: string;
  /** Short circle label for phones. */
  short: string;
  /** Desktop circle label (the full name when it fits). */
  label: string;
  group: PlanGroup;
  /** A real place photo for the circle. */
  image: string;
  /** The app icon shown when a place has no photo. */
  icon: string;
  /** "1,266 places open past 12 tonight" */
  describe: (count: string) => string;
}

const CDN = "https://insidekhi.sgp1.cdn.digitaloceanspaces.com";

export const PLANS: readonly Plan[] = [
  {
    slug: "late-night",
    name: "Late-night bite",
    short: "Late-night",
    label: "Late-night bite",
    group: "eat",
    image: `${CDN}/listing-images/22818/22818-1791977919982.png`,
    icon: "food-and-drink",
    describe: (n) => `${n} places open past 12 tonight`,
  },
  {
    slug: "coffee",
    name: "Coffee & catch-up",
    short: "Coffee",
    label: "Coffee",
    group: "eat",
    image: `${CDN}/listing-images/peekaboo/73363/e9967d221da45feb1a96bf596a36775d.jpeg`,
    icon: "food-and-drink",
    describe: (n) => `${n} cafés and tea spots`,
  },
  {
    slug: "bbq-desi",
    name: "BBQ & desi dinner",
    short: "BBQ & desi",
    label: "BBQ & desi",
    group: "eat",
    image: `${CDN}/peekaboo/13/fb85e8da340ca8e6e779dce95448cf5b.jpeg`,
    icon: "food-and-drink",
    describe: (n) => `${n} BBQ, biryani and desi spots`,
  },
  {
    slug: "sweet",
    name: "Something sweet",
    short: "Sweet",
    label: "Something sweet",
    group: "eat",
    image: `${CDN}/listing-images/peekaboo/2206/3c7b15aaacd071ca6dd806965a68807f.jpeg`,
    icon: "food-and-drink",
    describe: (n) => `${n} dessert, ice cream and cake spots`,
  },
  {
    slug: "shopping",
    name: "Shopping day",
    short: "Shopping",
    label: "Shopping",
    group: "out",
    image: `${CDN}/peekaboo/224/3e6b2dd98f988727b689cc4322bf6c05.jpeg`,
    icon: "shopping",
    describe: (n) => `${n} shops and malls`,
  },
  {
    slug: "fit",
    name: "Get fit",
    short: "Get fit",
    label: "Get fit",
    group: "out",
    image: `${CDN}/peekaboo/83422/70d79db5707a127569abc71ed244def6.jpeg`,
    icon: "fitness",
    describe: (n) => `${n} gyms, pools and clubs`,
  },
  {
    slug: "pamper",
    name: "Pamper day",
    short: "Pamper",
    label: "Pamper day",
    group: "out",
    image: `${CDN}/listing-images/peekaboo/69126/78e4484f1db8da65707667d671444fe9.jpeg`,
    icon: "salons",
    describe: (n) => `${n} salons, spas and barbers`,
  },
  {
    slug: "day-out",
    name: "Day out",
    short: "Day out",
    label: "Day out",
    group: "out",
    image: `${CDN}/peekaboo/59827/914afb1944fdad9ce20cd27f932d2db9.jpeg`,
    icon: "things-to-do",
    describe: (n) => `${n} beaches, parks and things to do`,
  },
  {
    slug: "stay",
    name: "Stay the night",
    short: "Stay",
    label: "Stay the night",
    group: "out",
    image: `${CDN}/peekaboo/207/d765029f1c283ea86bbcc9ec63b999e2.jpeg`,
    icon: "hotels",
    describe: (n) => `${n} hotels and farmhouses`,
  },
];

export function findPlan(slug: string | null | undefined): Plan | undefined {
  return PLANS.find((p) => p.slug === slug);
}

/** The top-level categories, as chips inside the band. */
export const PLACE_CATEGORIES: readonly { slug: string; name: string; icon: string }[] = [
  { slug: "food-drinks", name: "Food & Drinks", icon: "food-and-drink" },
  { slug: "shopping", name: "Shopping", icon: "shopping" },
  { slug: "things-to-do", name: "Things to do", icon: "things-to-do" },
  { slug: "fitness", name: "Fitness", icon: "fitness" },
  { slug: "salons", name: "Salons", icon: "salons" },
  { slug: "hotels", name: "Hotels", icon: "hotels" },
  { slug: "healthcare", name: "Healthcare", icon: "healthcare" },
  { slug: "education-learning", name: "Education", icon: "education" },
];

export const FOOD_CATEGORY_SLUG = "food-drinks";

export function iconSrc(icon: string): string {
  return `/assets/icons/${icon}.png`;
}

/** Areas come from the /events list: matched against a place's address. */
export const PLACE_AREAS = EVENT_AREAS;

const AREA_MATCHERS = PLACE_AREAS.map((a) => ({
  key: a.key,
  re: new RegExp(`(?:^|[^a-z])(?:${a.aliases.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![a-z])`),
}));

/**
 * The area of a place's address. Aliases match whole words only, so
 * "Jalandhari Rd" isn't DHA; the first area in the list that matches wins.
 */
export function placeAreaKey(address: string | null | undefined): string | null {
  const text = address?.toLowerCase();
  if (!text) return null;
  return AREA_MATCHERS.find((m) => m.re.test(text))?.key ?? null;
}

export function areaLabel(key: string | null | undefined): string | null {
  if (!key) return null;
  return PLACE_AREAS.find((a) => a.key === key)?.label ?? null;
}

export type Till = 2 | 4;

export interface PlacesView {
  plan: string;
  area: string | null;
  /** "now" keeps places open right now. */
  open: "now" | null;
  /** Late-night only: still open at 2 am or 4 am. */
  till: Till | null;
  /** Places with an active card offer. */
  offers: boolean;
  /** Name search; when set it replaces the plan's list. */
  search: string;
}

/**
 * The old grid's filters. A URL with any of these still opens the old
 * /listings grid, so links from elsewhere keep working.
 */
export const LEGACY_PARAMS = [
  "category",
  "sub",
  "deals",
  "bank",
  "card",
  "rating",
  "open_now",
  "near",
  "sort",
  "lat",
  "lng",
] as const;

type Params = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function isLegacyQuery(params: Params): boolean {
  return LEGACY_PARAMS.some((key) => first(params[key]) !== undefined);
}

/** Karachi has no daylight saving, so UTC+5 is exact. */
function karachiNow(now = new Date()): Date {
  return new Date(now.getTime() + 5 * 60 * 60 * 1000);
}

/** Late-night from 6 pm to 5 am, coffee the rest of the day. */
export function defaultPlanSlug(now = new Date()): string {
  const hour = karachiNow(now).getUTCHours();
  return hour >= 18 || hour < 5 ? "late-night" : "coffee";
}

/**
 * The day whose night it is in Karachi (0 = Sunday): before 5 am the night
 * still belongs to yesterday, so "open past 12 tonight" reads yesterday's hours.
 */
export function karachiNightDow(now = new Date()): number {
  const local = karachiNow(now);
  const dow = local.getUTCDay();
  return local.getUTCHours() < 5 ? (dow + 6) % 7 : dow;
}

export function parsePlacesView(params: Params, fallbackPlan: string): PlacesView {
  const plan = findPlan(first(params.plan))?.slug ?? fallbackPlan;
  const areaKey = first(params.area);
  const area = PLACE_AREAS.some((a) => a.key === areaKey) ? (areaKey as string) : null;
  const tillRaw = first(params.till);
  const till: Till | null = plan === "late-night" && (tillRaw === "2" || tillRaw === "4") ? (Number(tillRaw) as Till) : null;
  const search = (first(params.search) ?? "").trim().slice(0, 80);
  return {
    plan,
    area,
    open: first(params.open) === "now" ? "now" : null,
    till,
    offers: first(params.offers) === "1",
    search,
  };
}

/** "?plan=late-night&area=dha", with unset filters left out. */
export function placesQuery(view: PlacesView): string {
  const q = new URLSearchParams();
  q.set("plan", view.plan);
  if (view.area) q.set("area", view.area);
  if (view.open) q.set("open", view.open);
  if (view.till) q.set("till", String(view.till));
  if (view.offers) q.set("offers", "1");
  if (view.search) q.set("search", view.search);
  return `?${q.toString()}`;
}

/** Ready-made lists: a plan with its filters set, kept up to date. */
export interface ReadyListDef {
  title: string;
  view: Partial<PlacesView> & { plan: string };
}

export const READY_LISTS: readonly ReadyListDef[] = [
  { title: "Open past 2 am in DHA", view: { plan: "late-night", area: "dha", till: 2 } },
  { title: "BBQ & desi in Gulshan", view: { plan: "bbq-desi", area: "gulshan" } },
  { title: "Coffee in Clifton", view: { plan: "coffee", area: "clifton" } },
  { title: "Gyms in DHA", view: { plan: "fit", area: "dha" } },
];

export function readyListView(def: ReadyListDef): PlacesView {
  return { area: null, open: null, till: null, offers: false, search: "", ...def.view };
}

/** "3 am", "11:30 pm" or "midnight" (also for 11:59 pm) from minutes after midnight. */
export function clockLabel(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  if (m === 0 || m === 1439) return "midnight";
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  const suffix = h24 < 12 ? "am" : "pm";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return mm ? `${h12}:${String(mm).padStart(2, "0")} ${suffix}` : `${h12} ${suffix}`;
}

export interface PlaceRow {
  id: number;
  slug: string;
  name: string;
  image: string | null;
  /** "Restaurants · DHA" */
  meta: string;
  /** "Open till 3 am · Card offers" */
  line: string | null;
}

export interface MenuOption {
  value: string;
  label: string;
  count: number;
}

export interface ReadyList {
  title: string;
  query: string;
  count: number;
  image: string | null;
}

export interface PlacesResult {
  view: PlacesView;
  total: number;
  rows: PlaceRow[];
  page: number;
  hasMore: boolean;
  menus: {
    area: MenuOption[];
    areaAny: number;
    open: MenuOption[];
    openAny: number;
  };
  lists: ReadyList[];
}

export const PLACES_PAGE_SIZE = 12;
