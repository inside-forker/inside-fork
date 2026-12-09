import { getAdFeed } from "@/lib/ads/store";
import { getImageSize } from "@/lib/images/dimensions";
import type { FeedAd, WebAdPlacement } from "@/lib/ads/types";

/** A booked ad for one website slot: its artwork at its real size, so it is never cropped. */
export interface WebAd {
  id: string;
  partner: string;
  imageUrl: string;
  width: number;
  height: number;
  destination: string | null;
}

/** 1920 × 600, the size every creative is commissioned at, for an image whose size can't be read. */
const DEFAULT_SIZE = { width: 1920, height: 600 };
/** Same 2-day window the app rotates its picks on. */
const ROTATION_WINDOW_MS = 2 * 24 * 60 * 60 * 1000;

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Stable pseudo-random score for an ad in one window (the app's useAdCreative scoring). */
function rotationScore(id: string, bucket: number): number {
  let h = (hashId(id) ^ Math.imul(bucket, 0x9e3779b1)) >>> 0;
  h ^= h << 13;
  h >>>= 0;
  h ^= h >> 17;
  h ^= h << 5;
  return (h >>> 0) / 0xffffffff;
}

function inFlight(ad: FeedAd, now: number): boolean {
  if (ad.startsAt && now < Date.parse(ad.startsAt)) return false;
  if (ad.endsAt && now > Date.parse(ad.endsAt)) return false;
  return true;
}

/**
 * The ad booked for a website slot right now, or null: nothing booked, ads
 * switched off, or the ad book can't be read (a slot never breaks a page).
 * Several ads on one slot take turns by weight, changing every 2 days.
 */
export async function getWebAd(placement: WebAdPlacement, now = Date.now()): Promise<WebAd | null> {
  try {
    const feed = await getAdFeed();
    if (!feed.adsEnabled) return null;
    const eligible = feed.ads.filter((ad) => ad.imageUrl && ad.placements.includes(placement) && inFlight(ad, now));
    if (eligible.length === 0) return null;

    const bucket = Math.floor(now / ROTATION_WINDOW_MS);
    let best = eligible[0];
    let bestScore = Infinity;
    for (const ad of eligible) {
      const score = rotationScore(`${ad.id}:${placement}`, bucket) / Math.max(ad.weight, 0.01);
      if (score < bestScore) {
        bestScore = score;
        best = ad;
      }
    }

    const imageUrl = best.imageUrl as string;
    const size = (await getImageSize(imageUrl)) ?? DEFAULT_SIZE;
    return {
      id: best.id,
      partner: best.partner,
      imageUrl,
      ...size,
      destination: best.destination ?? null,
    };
  } catch (error) {
    console.error(`[ads] ${placement} failed:`, error instanceof Error ? error.message : error);
    return null;
  }
}
