/**
 * Category pages (/listings/[slug], INSID-287, direction R of the INSID-286
 * mockups): the category's types as photo circles, the picked type's places
 * as rows. Client-safe: labels, the view a URL describes, and its query.
 */
import type { MenuOption, PlaceRow, ReadyList } from "@/lib/listings/plans";

/** Short circle labels for the long subcategory names. */
const TYPE_LABELS: Record<string, string> = {
  "colleges-universities-institutes": "Colleges & universities",
  "schools-pre-schools": "Schools",
  "language-learning-centers": "Languages",
  "skill-vocational-training": "Skills training",
  "test-prep": "Test prep",
  "tutoring-coaching-centers": "Tutoring",
  "gyms-fitness-centers": "Gyms",
  "swimming-pools-clubs": "Pools & clubs",
  "fast-food": "Fast food",
  icecream: "Ice cream",
  "clinics-hospitals": "Clinics & hospitals",
  "dental-eye-care": "Dental & eye care",
  "diagnostic-labs-imaging": "Labs & imaging",
  "pharmacies-medical-stores": "Pharmacies",
  "specialised-labs": "Specialised labs",
  "hotels-accommodations": "Hotels",
  "barbershops-mens-grooming": "Men's grooming",
  "salons-spas": "Salons & spas",
  "apparel-clothing": "Clothing",
  "books-stationery": "Books",
  "e-commerce-online-stores": "Online stores",
  "electronics-gadgets": "Electronics",
  "footwear-bags": "Footwear & bags",
  "home-living": "Home & living",
  "jewelry-watches": "Jewelry & watches",
  "kids-baby-products": "Kids & baby",
  "second-hand-thrift": "Thrift",
  "shopping-malls-outlets": "Malls & outlets",
  "sports-outdoor-gear": "Sports gear",
  "indoor-activities": "Indoor activities",
  "parks-outdoor-spaces": "Parks",
};

export function typeLabel(slug: string, name: string): string {
  return TYPE_LABELS[slug] ?? name;
}

export interface CategoryView {
  /** A subcategory slug, or null for the whole category. */
  type: string | null;
  area: string | null;
  open: "now" | null;
  /** Closing after midnight tonight. */
  late: boolean;
  offers: boolean;
  /** Name or address search within the category. */
  search: string;
}

/**
 * The old grid's filters on category pages. A URL with any of these still
 * opens the old grid, so links from elsewhere keep working. `sub` and
 * `search` are handled by the new page.
 */
export const CATEGORY_LEGACY_PARAMS = ["deals", "bank", "card", "rating", "sort", "near", "lat", "lng", "open_now"] as const;

type Params = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function isCategoryLegacyQuery(params: Params): boolean {
  return CATEGORY_LEGACY_PARAMS.some((key) => first(params[key]) !== undefined);
}

export function parseCategoryView(params: Params, typeFromPath: string | null): CategoryView {
  return {
    type: first(params.sub)?.trim() || typeFromPath,
    area: first(params.area)?.trim() || null,
    open: first(params.open) === "now" ? "now" : null,
    late: first(params.late) === "1",
    offers: first(params.offers) === "1",
    search: (first(params.search) ?? "").trim().slice(0, 80),
  };
}

/** "?sub=coffee&area=dha", with unset filters left out ("" when nothing is set). */
export function categoryQuery(view: CategoryView): string {
  const q = new URLSearchParams();
  if (view.type) q.set("sub", view.type);
  if (view.area) q.set("area", view.area);
  if (view.open) q.set("open", view.open);
  if (view.late) q.set("late", "1");
  if (view.offers) q.set("offers", "1");
  if (view.search) q.set("search", view.search);
  const s = q.toString();
  return s ? `?${s}` : "";
}

export interface CategoryType {
  slug: string;
  label: string;
  count: number;
  image: string | null;
}

export interface CategoryPageResult {
  category: { slug: string; name: string; icon: string };
  view: CategoryView;
  types: CategoryType[];
  /** Places in the category with the filters but any type, for the "All" circle. */
  allCount: number;
  total: number;
  rows: PlaceRow[];
  page: number;
  hasMore: boolean;
  /** Whether the Open late / Card offers toggles have anything to show. */
  hasLate: boolean;
  hasOffers: boolean;
  menus: { area: MenuOption[]; areaAny: number; open: MenuOption[]; openAny: number };
  lists: ReadyList[];
}
