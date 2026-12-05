import { query } from "@/lib/db";
import Image from "next/image";
import { requireSessionUser } from "@/lib/auth/require-session";
import { AccountEmpty, AccountPageHeader } from "@/components/account/AccountPage";

const awardedLabel = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
};

export default async function AchievementsPage() {
  const { user } = await requireSessionUser({ withProfile: false });

  let userBadges: {
    badge: {
      id?: number;
      name?: string | null;
      description?: string | null;
      icon_url?: string | null;
      min_points_required?: number | null;
    } | null;
    awarded_at: string;
  }[] = [];

  try {
    const { rows } = await query(
      `SELECT
         json_build_object(
           'id', b.id,
           'name', b.name,
           'description', b.description,
           'icon_url', b.icon_url,
           'min_points_required', b.min_points_required
         ) AS badge,
         to_json(ub.awarded_at) #>> '{}' AS awarded_at
       FROM public.user_badges ub
       JOIN public.badges b ON b.id = ub.badge_id
       WHERE ub.user_id = $1
       ORDER BY ub.awarded_at DESC`,
      [user.id],
    );
    userBadges = rows as typeof userBadges;
  } catch (error) {
    console.error("Failed to load user badges:", error);
  }

  const count = userBadges.length;

  return (
    <>
      <AccountPageHeader
        title="Achievements"
        meta={count > 0 ? `${count.toLocaleString("en-US")} badge${count === 1 ? "" : "s"} earned` : undefined}
      />

      {count > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {userBadges.map((ub, idx) => (
            <li
              key={String(ub.badge?.id ?? idx) + ub.awarded_at}
              className="flex items-start gap-4 rounded-media border border-border p-4"
            >
              <span className="relative block h-14 w-14 shrink-0">
                <Image
                  src={ub.badge?.icon_url || "/assets/icons/rank-insider.png"}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-contain"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold">{ub.badge?.name || "Badge"}</span>
                <span className="mt-0.5 line-clamp-2 block text-small text-muted-foreground">
                  {ub.badge?.description || "Awarded for your contribution."}
                </span>
                <span className="mt-1.5 block text-data text-muted-foreground">
                  {[
                    awardedLabel(ub.awarded_at),
                    typeof ub.badge?.min_points_required === "number"
                      ? `${ub.badge.min_points_required.toLocaleString("en-US")} XP`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <AccountEmpty
          icon="rank-insider"
          title="No badges yet"
          body="Book events, save places and write reviews to earn your first badge."
          href="/events"
          action="Find an event"
        />
      )}
    </>
  );
}
