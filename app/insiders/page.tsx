import type { Metadata } from "next";
import { createPublicClient } from "@/utils/supabase/public";
import { hasEnvVars } from "@/utils/supabase/check-env-vars";
import { Coach, Player, Rumor, Team } from "@/lib/types";
import { computeInsiderReport } from "@/lib/insiders";
import InsidersClient from "@/components/InsidersClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Insider Accuracy | HotStoveLeague",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function InsidersPage() {
  if (!hasEnvVars) {
    const empty = computeInsiderReport({
      rumors: [],
      teams: [],
      players: [],
      coaches: [],
    });
    return <InsidersClient report={empty} />;
  }

  const supabase = createPublicClient();

  const [
    { data: rumorsData },
    { data: teamsData },
    { data: playersData },
    { data: coachesData },
  ] = await Promise.all([
    supabase
      .from("rumors")
      .select("*")
      .order("published_at", { ascending: false }),
    supabase.from("teams").select("*").order("id", { ascending: true }),
    supabase.from("players").select("*"),
    supabase.from("coaches").select("*"),
  ]);

  const report = computeInsiderReport({
    rumors: (rumorsData as Rumor[]) || [],
    teams: (teamsData as Team[]) || [],
    players: (playersData as Player[]) || [],
    coaches: (coachesData as Coach[]) || [],
  });

  return <InsidersClient report={report} />;
}
