/**
 * Data for the web /discounts page and GET /api/discounts.
 *
 * Reads the same compiled deals catalog as the app's Discounts tab
 * (lib/mobile/deals-catalog) plus the banks and the reader's saved cards,
 * then hands them to computeDiscounts (./compute) for matching, grouping and
 * the three sections.
 */
import { query } from "@/lib/db";
import { getCompiledCatalog } from "@/lib/mobile/deals-catalog";
import {
  computeDiscountDetail,
  computeDiscounts,
  prepareDeal,
  type ComputeDiscountsInput,
  type BankCard,
  type Prepared,
  type SavedCard,
} from "@/lib/discounts/compute";
import {
  shortBankName,
  type DiscountBank,
  type DiscountDetail,
  type DiscountTier,
  type DiscountView,
  type DiscountsResult,
} from "@/lib/discounts/types";

const CACHE_TTL_MS = 5 * 60 * 1000;

type PreparedCatalog = { compiledAt: number; list: Prepared[]; offers: number; banks: number };
/** Per city id. */
const preparedCache = new Map<number, PreparedCatalog>();
let banksCache: { at: number; banks: DiscountBank[] } | null = null;
let bankCardsCache: { at: number; cards: BankCard[] } | null = null;

async function getPrepared(cityId: number): Promise<PreparedCatalog> {
  const catalog = await getCompiledCatalog(cityId);
  const cached = preparedCache.get(cityId);
  if (cached && cached.compiledAt === catalog.compiledAt) return cached;
  const list = catalog.deals.map(prepareDeal);
  const bankIds = new Set<number>();
  for (const p of list) for (const id of p.banks) bankIds.add(id);
  const prepared = { compiledAt: catalog.compiledAt, list, offers: list.length, banks: bankIds.size };
  preparedCache.set(cityId, prepared);
  return prepared;
}

async function getBanks(): Promise<DiscountBank[]> {
  if (banksCache && Date.now() - banksCache.at < CACHE_TTL_MS) return banksCache.banks;
  const { rows } = await query(`SELECT id, name, logo_url FROM banks ORDER BY name ASC`);
  const banks = rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    short: shortBankName(String(r.name)),
    logo: (r.logo_url as string | null) || null,
  }));
  banksCache = { at: Date.now(), banks };
  return banks;
}

/** Every active card product, for the Card filter under a picked bank. */
async function getBankCards(): Promise<BankCard[]> {
  if (bankCardsCache && Date.now() - bankCardsCache.at < CACHE_TTL_MS) return bankCardsCache.cards;
  const { rows } = await query(
    `SELECT id, bank_id, card_name FROM card_variants
     WHERE is_active = true
     ORDER BY card_tier ASC, card_name ASC`,
  );
  const cards = rows.map((r) => ({
    id: Number(r.id),
    bankId: Number(r.bank_id),
    name: String(r.card_name ?? "Card"),
  }));
  bankCardsCache = { at: Date.now(), cards };
  return cards;
}

async function getSavedCards(userId: string): Promise<SavedCard[]> {
  const { rows } = await query(
    `SELECT uc.id, uc.card_variant_id, uc.nickname, cv.card_name, cv.image_filename,
            b.id AS bank_id, b.name AS bank_name
     FROM user_cards uc
     JOIN card_variants cv ON cv.id = uc.card_variant_id
     JOIN banks b ON b.id = cv.bank_id
     WHERE uc.user_id = $1
     ORDER BY uc.is_primary DESC, uc.created_at ASC`,
    [userId],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    cardVariantId: Number(r.card_variant_id),
    bankId: Number(r.bank_id),
    cardName: String(r.card_name ?? "Card"),
    bankName: String(r.bank_name ?? ""),
    nickname: (r.nickname as string | null) || null,
    image: (r.image_filename as string | null) || null,
  }));
}

export interface LoadDiscountsOptions {
  /** Only deals at places in this city (lib/cities). */
  cityId: number;
  userId: string | null;
  /** Page of the tier being paged (`view.tier`, or `pageTier`). */
  page?: number;
  /** Page this tier instead of `view.tier` (Show more on the three-section page). */
  pageTier?: DiscountTier | null;
}

async function computeInput(
  view: DiscountView,
  { cityId, userId, page = 1, pageTier = null }: LoadDiscountsOptions,
): Promise<ComputeDiscountsInput> {
  const [prepared, banks, bankCards, savedCards] = await Promise.all([
    getPrepared(cityId),
    getBanks(),
    view.filters.bank ? getBankCards() : Promise.resolve([] as BankCard[]),
    userId ? getSavedCards(userId) : Promise.resolve([] as SavedCard[]),
  ]);
  return {
    list: prepared.list,
    banks,
    bankCards,
    savedCards,
    signedIn: Boolean(userId),
    stats: { offers: prepared.offers, banks: prepared.banks },
    view,
    page,
    pageTier,
  };
}

export async function loadDiscounts(
  view: DiscountView,
  options: LoadDiscountsOptions,
): Promise<DiscountsResult> {
  return computeDiscounts(await computeInput(view, options));
}

/** One place's offers and branches for the deal sheet, scoped like the page. */
export async function loadDiscountDetail(
  view: DiscountView,
  key: string,
  options: LoadDiscountsOptions,
): Promise<DiscountDetail | null> {
  return computeDiscountDetail(await computeInput(view, options), key);
}

/** Every bank with its logo, for the page's logos and the add-card picker. */
export async function loadDiscountBanks(cityId: number): Promise<DiscountBank[]> {
  const [prepared, banks] = await Promise.all([getPrepared(cityId), getBanks()]);
  const withDeals = new Set<number>();
  for (const p of prepared.list) for (const id of p.banks) withDeals.add(id);
  return banks.filter((b) => withDeals.has(b.id));
}
