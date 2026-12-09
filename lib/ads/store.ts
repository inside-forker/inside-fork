import { unstable_cache, revalidateTag } from "next/cache";
import { query } from "@/lib/db";
import type { Ad, AdFeed, AdFormat, AdInput, FeedAd } from "@/lib/ads/types";

/** Cache tag for the ad feed; every admin write clears it. */
export const ADS_CACHE_TAG = "ads";
const ADS_ENABLED_KEY = "ads.enabled";

const AD_COLUMNS = `id, partner, format, placements, eyebrow, headline, subline, cta_label,
  destination, image_url, brand_color, on_brand_color, weight,
  to_json(starts_at) #>> '{}' AS starts_at, to_json(ends_at) #>> '{}' AS ends_at,
  is_active, to_json(updated_at) #>> '{}' AS updated_at`;

function toAd(row: Record<string, unknown>): Ad {
  const str = (v: unknown) => (typeof v === "string" && v ? v : null);
  return {
    id: Number(row.id),
    partner: String(row.partner ?? ""),
    format: row.format as AdFormat,
    placements: Array.isArray(row.placements) ? (row.placements as string[]) : [],
    eyebrow: str(row.eyebrow),
    headline: str(row.headline),
    subline: str(row.subline),
    ctaLabel: str(row.cta_label),
    destination: str(row.destination),
    imageUrl: str(row.image_url),
    brandColor: str(row.brand_color),
    onBrandColor: str(row.on_brand_color),
    weight: Number(row.weight) || 1,
    startsAt: str(row.starts_at),
    endsAt: str(row.ends_at),
    isActive: row.is_active !== false,
    updatedAt: String(row.updated_at ?? ""),
  };
}

function inputParams(ad: AdInput) {
  return [
    ad.partner,
    ad.format,
    ad.placements,
    ad.eyebrow,
    ad.headline,
    ad.subline,
    ad.ctaLabel,
    ad.destination,
    ad.imageUrl,
    ad.brandColor,
    ad.onBrandColor,
    ad.weight,
    ad.startsAt,
    ad.endsAt,
    ad.isActive,
  ];
}

/** Every ad, newest change first, for the admin page. */
export async function listAds(): Promise<Ad[]> {
  const { rows } = await query(`SELECT ${AD_COLUMNS} FROM ad_creatives ORDER BY is_active DESC, updated_at DESC, id DESC`);
  return (rows as Record<string, unknown>[]).map(toAd);
}

export async function createAd(ad: AdInput, userId: string): Promise<Ad> {
  const { rows } = await query(
    `INSERT INTO ad_creatives (partner, format, placements, eyebrow, headline, subline, cta_label, destination,
                      image_url, brand_color, on_brand_color, weight, starts_at, ends_at, is_active,
                      created_by, updated_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $16)
     RETURNING ${AD_COLUMNS}`,
    [...inputParams(ad), userId],
  );
  revalidateTag(ADS_CACHE_TAG);
  return toAd(rows[0]);
}

/** Null when no ad has that id. */
export async function updateAd(id: number, ad: AdInput, userId: string): Promise<Ad | null> {
  const { rows } = await query(
    `UPDATE ad_creatives SET partner = $1, format = $2, placements = $3, eyebrow = $4, headline = $5, subline = $6,
                    cta_label = $7, destination = $8, image_url = $9, brand_color = $10, on_brand_color = $11,
                    weight = $12, starts_at = $13, ends_at = $14, is_active = $15,
                    updated_by = $16, updated_at = now()
     WHERE id = $17
     RETURNING ${AD_COLUMNS}`,
    [...inputParams(ad), userId, id],
  );
  revalidateTag(ADS_CACHE_TAG);
  return rows[0] ? toAd(rows[0]) : null;
}

/** False when no ad has that id. */
export async function deleteAd(id: number): Promise<boolean> {
  const { rowCount } = await query(`DELETE FROM ad_creatives WHERE id = $1`, [id]);
  revalidateTag(ADS_CACHE_TAG);
  return (rowCount ?? 0) > 0;
}

/** The global switch. A missing row means on. */
export async function getAdsEnabled(): Promise<boolean> {
  const { rows } = await query(`SELECT config_value FROM system_config WHERE config_key = $1 LIMIT 1`, [ADS_ENABLED_KEY]);
  if (rows.length === 0) return true;
  const value = rows[0].config_value;
  return !(value === false || value === "false");
}

export async function setAdsEnabled(enabled: boolean, userId: string): Promise<void> {
  await query(
    `INSERT INTO system_config (config_key, config_value, config_type, description, is_public, updated_by)
     VALUES ($1, $2::jsonb, 'setting', 'Global switch for every ad slot in the app and on the website.', false, $3)
     ON CONFLICT (config_key)
     DO UPDATE SET config_value = EXCLUDED.config_value, updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
    [ADS_ENABLED_KEY, JSON.stringify(enabled), userId],
  );
  revalidateTag(ADS_CACHE_TAG);
}

function toFeedAd(ad: Ad): FeedAd {
  return {
    id: String(ad.id),
    partner: ad.partner,
    format: ad.format,
    placements: ad.placements,
    weight: ad.weight,
    ...(ad.eyebrow ? { eyebrow: ad.eyebrow } : {}),
    ...(ad.headline ? { headline: ad.headline } : {}),
    ...(ad.subline ? { subline: ad.subline } : {}),
    ...(ad.ctaLabel ? { ctaLabel: ad.ctaLabel } : {}),
    ...(ad.destination ? { destination: ad.destination } : {}),
    ...(ad.imageUrl ? { imageUrl: ad.imageUrl } : {}),
    ...(ad.brandColor ? { brandColor: ad.brandColor } : {}),
    ...(ad.onBrandColor ? { onBrandColor: ad.onBrandColor } : {}),
    ...(ad.startsAt ? { startsAt: ad.startsAt } : {}),
    ...(ad.endsAt ? { endsAt: ad.endsAt } : {}),
  };
}

/**
 * The live ad book: active ads that haven't ended. Ads that start later are
 * included so a cached copy (the app keeps one for a day) starts them on time;
 * readers check the dates themselves. Switched off → no ads at all.
 * Throws when the database can't be read, so callers can keep what they had.
 */
async function readAdFeed(): Promise<AdFeed> {
  const enabled = await getAdsEnabled();
  if (!enabled) return { adsEnabled: false, ads: [] };
  const { rows } = await query(
    `SELECT ${AD_COLUMNS} FROM ad_creatives
     WHERE is_active AND cardinality(placements) > 0 AND (ends_at IS NULL OR ends_at > now())
     ORDER BY id`,
  );
  return { adsEnabled: true, ads: (rows as Record<string, unknown>[]).map((r) => toFeedAd(toAd(r))) };
}

/** The ad book, cached for a minute and cleared by every admin change. */
export const getAdFeed = unstable_cache(readAdFeed, ["ads-feed-v1"], {
  revalidate: 60,
  tags: [ADS_CACHE_TAG],
});
