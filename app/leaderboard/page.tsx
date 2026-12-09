import { Metadata } from "next";
import { EarnXp, LeaderboardBoard } from "@/components/leaderboard/LeaderboardBoard";
import { PageIntro, SupportPage } from "@/components/support/SupportKit";
import { getSessionFromCookies } from "@/lib/auth/session";
import { loadPublicLeaderboard } from "@/lib/gamification/public-leaderboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "XP Leaderboard | Inside Karachi",
  description:
    "View the top ranked members of the Inside Karachi community by experience points (XP). Join the competition and climb the ranks!",
};

export default async function LeaderboardPage() {
  const [data, session] = await Promise.all([loadPublicLeaderboard(), getSessionFromCookies()]);

  return (
    <SupportPage>
      <PageIntro
        image="/assets/icons/leaderboard-1.png"
        title="Leaderboard"
        subtitle="See who’s leading the Inside Karachi community by XP. Review places, attend events, and climb the rankings."
      />
      <LeaderboardBoard data={data} />
      <EarnXp signedIn={session != null} />
    </SupportPage>
  );
}
