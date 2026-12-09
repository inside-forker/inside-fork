import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { getOptionalSessionUser } from "@/lib/auth/require-session";
import { getListingCategoryIds } from "@/lib/listings/sync-listing-categories";
import { loadPlacePage } from "@/lib/listings/place-page";
import { PlaceView } from "@/components/listing/place/PlaceView";
import { getWebAd } from "@/lib/ads/web";

/** Public listing shell is cacheable; favorites live in client islands. */
export const revalidate = 300;

interface ListingPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ListingPage({ params }: ListingPageProps) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const { rows: listingRows } = await query(
    `SELECT * FROM listings_with_details WHERE slug = $1 OR slug = $2 LIMIT 1`,
    [slug, decodedSlug],
  );
  const listing = listingRows[0];

  if (!listing || !listing.id) {
    console.error("[listing-page] Failed to fetch listing:", { slug });
    notFound();
  }

  if (listing.status !== "published") {
    const sessionResult = await getOptionalSessionUser();
    const role = sessionResult?.profile?.role;
    const canPreviewUnpublished = role === "admin" || role === "super_admin";

    if (!canPreviewUnpublished) {
      console.error("[listing-page] Listing not published:", { slug });
      notFound();
    }
  }

  const listingId = Number(listing.id);
  const categoryIds = await getListingCategoryIds(listingId).catch((err) => {
    console.error("[listing-page] categoryIds query error:", err);
    return [] as number[];
  });
  const [place, ad] = await Promise.all([
    loadPlacePage(
      listing,
      categoryIds.length > 0 ? categoryIds : listing.category_id ? [Number(listing.category_id)] : [],
    ),
    getWebAd("web_place"),
  ]);

  return <PlaceView place={place} ad={ad} />;
}

// Generate metadata for SEO
export async function generateMetadata({ params }: ListingPageProps) {
  const { slug } = await params;

  try {
    const { rows } = await query(
      `SELECT name, description FROM listings_with_details
       WHERE slug = $1
       LIMIT 1`,
      [slug],
    );
    const listing = rows[0];

    if (!listing) {
      return { title: "Listing Not Found" };
    }

    return {
      title: `${listing.name} - Inside Karachi`,
      description:
        (listing.description as string | null)?.substring(0, 160) ||
        `Discover ${listing.name} on Inside Karachi`,
    };
  } catch {
    return { title: "Inside Karachi" };
  }
}

// Favorites / session are client-side. Unpublished preview still calls
// getOptionalSessionUser() (cookies) for that request only — published pages
// stay on the revalidate window above.
