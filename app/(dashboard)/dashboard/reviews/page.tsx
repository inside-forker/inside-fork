import { PremiumReviewsGrid } from "@/components/dashboard/PremiumReviewsGrid";
import { requireSessionUser } from "@/lib/auth/require-session";
import { loadReviewPrompts } from "@/lib/account/reviews";

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  const { user } = await requireSessionUser({ withProfile: false });
  const prompts = await loadReviewPrompts(user.id);

  return <PremiumReviewsGrid userId={user.id} prompts={prompts} />;
}
