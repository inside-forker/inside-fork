import { query } from "@/lib/db";
import { areaLabel, placeAreaKey } from "@/lib/listings/plans";

export interface ReviewPrompt {
  id: number;
  name: string;
  href: string;
  area: string | null;
  image: string | null;
  savedAt: string;
}

/**
 * Places the member saved but hasn't reviewed yet, newest first: the "Waiting
 * for your review" list on My reviews. Empty on any failure.
 */
export async function loadReviewPrompts(userId: string, limit = 3): Promise<ReviewPrompt[]> {
  try {
    const { rows } = await query(
      `SELECT l.id, l.name, l.slug, l.address,
              to_json(fl.created_at) #>> '{}' AS saved_at,
              (SELECT li.url FROM public.listing_images li WHERE li.listing_id = l.id
                ORDER BY li.is_primary DESC NULLS LAST, li.display_order ASC
                LIMIT 1) AS image
       FROM public.favorite_listings fl
       JOIN public.listings l ON l.id = fl.listing_id
       WHERE fl.user_id = $1
         AND NOT EXISTS (SELECT 1 FROM public.reviews r WHERE r.user_id = $1 AND r.listing_id = l.id)
       ORDER BY fl.created_at DESC
       LIMIT $2`,
      [userId, limit],
    );
    return rows.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      href: `/listing/${r.slug}#reviews`,
      area: areaLabel(placeAreaKey(r.address as string | null)),
      image: (r.image as string | null) || null,
      savedAt: String(r.saved_at ?? ""),
    }));
  } catch (error) {
    console.error("[account] review prompts failed:", error instanceof Error ? error.message : error);
    return [];
  }
}
