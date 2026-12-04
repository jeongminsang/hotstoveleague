import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function fetchRealStats(supabase: ReturnType<typeof getSupabase>, today: string) {
  if (!supabase) return null;
  const { data: rows, error } = await supabase
    .from("site_visits")
    .select("date, page_views, unique_visitors");

  if (error || !rows || rows.length === 0) return null;

  const todayRow = rows.find((r: any) => r.date === today);
  const totalUniques = rows.reduce(
    (acc: number, cur: any) => acc + (cur.unique_visitors || 0),
    0
  );

  return {
    today_uniques: todayRow?.unique_visitors || 0,
    today_views: todayRow?.page_views || 0,
    total_uniques: totalUniques,
  };
}

export async function GET() {
  try {
    const supabase = getSupabase();
    const today = new Date().toISOString().slice(0, 10);
    const stats = await fetchRealStats(supabase, today);

    if (stats) {
      return NextResponse.json(stats);
    }

    return NextResponse.json({
      today_uniques: 0,
      today_views: 0,
      total_uniques: 0,
      unavailable: true,
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        today_uniques: 0,
        today_views: 0,
        total_uniques: 0,
        unavailable: true,
        error: err.message,
      },
      { status: 200 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const isUnique = Boolean(body.isUnique);
    const today = new Date().toISOString().slice(0, 10);

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({
        today_uniques: 0,
        today_views: 0,
        total_uniques: 0,
        unavailable: true,
      });
    }

    const { error: rpcError } = await supabase.rpc("record_site_visit", {
      is_unique: isUnique,
    });

    if (rpcError) {
      const { data: existing } = await supabase
        .from("site_visits")
        .select("date, page_views, unique_visitors")
        .eq("date", today)
        .maybeSingle();

      if (existing) {
        await supabase
          .from("site_visits")
          .update({
            page_views: (existing.page_views || 0) + 1,
            unique_visitors: (existing.unique_visitors || 0) + (isUnique ? 1 : 0),
            updated_at: new Date().toISOString(),
          })
          .eq("date", today);
      } else {
        await supabase.from("site_visits").insert({
          date: today,
          page_views: 1,
          unique_visitors: isUnique ? 1 : 0,
        });
      }
    }

    // Read real SUM(unique_visitors) directly from site_visits with 0 offset
    const realStats = await fetchRealStats(supabase, today);
    if (realStats) {
      return NextResponse.json(realStats);
    }

    return NextResponse.json({
      today_uniques: 0,
      today_views: 0,
      total_uniques: 0,
      unavailable: true,
    });
  } catch {
    return NextResponse.json(
      {
        today_uniques: 0,
        today_views: 0,
        total_uniques: 0,
        unavailable: true,
      },
      { status: 200 }
    );
  }
}
