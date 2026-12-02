import { Coach, Player, Rumor, Team } from "./types";

export type RumorOutcome = "HIT" | "MISS" | "PENDING";
export type InsiderTier = 1 | 2 | 3 | 99;

export interface InsiderIdentity {
  slug: string;
  name: string;
  tier: InsiderTier;
  isLegacy?: boolean;
}

export interface EvaluatedRumor {
  id: number;
  postId: string;
  insiderSlug: string;
  insiderName: string;
  tier: InsiderTier;
  league: string;
  entityType: "PLAYER" | "COACH";
  entityName: string;
  fromTeamShort: string | null;
  targetTeamShort: string | null;
  actualTeamShort: string | null;
  actualStatus: string | null;
  outcome: RumorOutcome;
  leadDays: number | null;
  publishedAt: string;
  postUrl: string | null;
  summary: string | null;
}

export interface InsiderLeaderboardRow {
  slug: string;
  name: string;
  tier: InsiderTier;
  isLegacy: boolean;
  hit: number;
  miss: number;
  pending: number;
  total: number;
  accuracy: number | null;
  avgLeadDays: number | null;
  leagues: string[];
  items: EvaluatedRumor[];
}

export interface InsiderReport {
  rows: InsiderLeaderboardRow[];
  summary: {
    trackedInsiders: number;
    resolvedRumors: number;
    overallAccuracy: number | null;
    pendingRumors: number;
  };
}

const OFFICIAL_CLUB_AUTHORS = new Set([
  "dplus kia",
  "t1",
  "g2",
  "mdk",
  "hle",
  "kt",
  "dk",
  "ns",
  "bfx",
  "wbg",
  "jdg",
  "c9",
  "gx",
  "gam",
  "tsw",
  "shf",
  "mvk",
  "kc",
  "fnc",
  "vit",
  "sk",
  "th",
  "navi",
  "tl",
  "fly",
  "sen",
  "sr",
  "dsg",
  "lyn",
  "opt",
  "gen",
  "krx",
  "drx",
  "blg",
  "tes",
  "al",
  "ig",
  "edg",
  "lng",
  "we",
  "lgd",
  "omg",
  "up",
  "tt",
  "nip",
  "fpx",
  "rng",
]);

export function normalizeInsider(rumor: Rumor): InsiderIdentity | null {
  const sk = (rumor.source_key || "").toLowerCase().trim();
  const au = (rumor.author || "").toLowerCase().trim();
  const pu = (rumor.post_url || "").toLowerCase().trim();

  if (
    (rumor.confidence ?? 0) >= 100 ||
    sk === "team_official_x" ||
    sk === "leaguepedia_official" ||
    OFFICIAL_CLUB_AUTHORS.has(au) ||
    au.includes("official")
  ) {
    return null;
  }

  if (
    sk === "sheep_esports" ||
    au.includes("sheep") ||
    au.includes("wooloo") ||
    au.includes("brieuc") ||
    pu.includes("sheepesports.com") ||
    pu.includes("x.com/sheep_esports")
  ) {
    return { slug: "sheep_esports", name: "Sheep Esports", tier: 1 };
  }

  if (
    sk === "kukmin_ilbo" ||
    au.includes("kukmin") ||
    au.includes("국민일보") ||
    pu.includes("kmib.co.kr")
  ) {
    return { slug: "kukmin_ilbo", name: "Kukmin Ilbo", tier: 1 };
  }

  if (
    sk === "inven" ||
    au.includes("inven") ||
    au.includes("인벤") ||
    pu.includes("inven.co.kr")
  ) {
    return { slug: "inven", name: "Inven", tier: 1 };
  }

  if (
    sk === "xportsnews" ||
    au.includes("xports") ||
    au.includes("엑스포츠") ||
    pu.includes("xportsnews.com")
  ) {
    return { slug: "xportsnews", name: "Xportsnews", tier: 1 };
  }

  if (au.includes("osen") || pu.includes("osen.co.kr")) {
    return { slug: "osen", name: "OSEN", tier: 1 };
  }

  if (
    au.includes("red tea") ||
    au.includes("恋恋红茶") ||
    pu.includes("2266865584")
  ) {
    return { slug: "weibo_red_tea", name: "Red Tea (Weibo)", tier: 2 };
  }

  if (
    au.includes("park") ||
    au.includes("召唤师") ||
    pu.includes("2522098777")
  ) {
    return {
      slug: "weibo_summoner_park",
      name: "Summoner Park (Weibo)",
      tier: 2,
    };
  }

  if (
    au.includes("hanyi") ||
    au.includes("涵艺") ||
    pu.includes("1992350413")
  ) {
    return { slug: "weibo_hanyi", name: "Hanyi (Weibo)", tier: 2 };
  }

  if (
    au.includes("weichen") ||
    au.includes("77号") ||
    pu.includes("5386924056")
  ) {
    return {
      slug: "weibo_wang_weichen",
      name: "Wang Weichen (Weibo)",
      tier: 2,
    };
  }

  if (
    au.includes("xichan") ||
    au.includes("细蝉") ||
    pu.includes("2600241232")
  ) {
    return { slug: "weibo_xichan", name: "Xichan Agent (Weibo)", tier: 2 };
  }

  if (sk === "community" || au.includes("arca") || pu.includes("arca.live")) {
    return { slug: "community_arca", name: "Community (Arca)", tier: 3 };
  }

  const rawLabel = (rumor.author || rumor.source_key || "Unknown").trim();
  const sanitized = rawLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return {
    slug: `other_${sanitized || "unknown"}`,
    name: rawLabel,
    tier: 99,
    isLegacy: true,
  };
}

export function computeInsiderReport({
  rumors,
  teams,
  players,
  coaches,
}: {
  rumors: Rumor[];
  teams: Team[];
  players: Player[];
  coaches: Coach[];
}): InsiderReport {
  const teamById = new Map<number, Team>(teams.map((t) => [t.id, t]));
  const teamByShort = new Map<string, Team>(
    teams.map((t) => [t.short_name.toUpperCase(), t])
  );

  const playerById = new Map<number, Player>(players.map((p) => [p.id, p]));
  const playerByKey = new Map<string, Player>();
  for (const p of players) {
    if (p.slug) playerByKey.set(p.slug.toLowerCase(), p);
    if (p.name) playerByKey.set(p.name.toLowerCase(), p);
  }

  const coachById = new Map<number, Coach>(coaches.map((c) => [c.id, c]));
  const coachByKey = new Map<string, Coach>();
  for (const c of coaches) {
    if (c.name) coachByKey.set(c.name.toLowerCase(), c);
  }

  // Record earliest Tier 0 official publication timestamp per entity+target
  const officialTimeMap = new Map<string, number>();
  const setEarliest = (key: string, ms: number) => {
    if (!Number.isFinite(ms)) return;
    const prev = officialTimeMap.get(key);
    if (prev === undefined || ms < prev) {
      officialTimeMap.set(key, ms);
    }
  };

  for (const r of rumors) {
    if ((r.confidence ?? 0) < 100) continue;
    const entityKey = (r.player_slug || r.player_name || "")
      .toLowerCase()
      .trim();
    if (!entityKey) continue;
    const ms = Date.parse(r.published_at);
    const targetId =
      r.target_team_id ??
      (r.target_team_short && r.target_team_short.toUpperCase() !== "FA"
        ? teamByShort.get(r.target_team_short.toUpperCase())?.id ?? null
        : null);

    if (r.target_team_short?.toUpperCase() === "FA" || targetId === null) {
      setEarliest(`${entityKey}|FA`, ms);
      setEarliest(`${entityKey}|ANY_EXIT`, ms);
    } else {
      setEarliest(`${entityKey}|${targetId}`, ms);
      setEarliest(`${entityKey}|ANY_EXIT`, ms);
    }
  }

  // Sort non-official rumors oldest-first so deduplication keeps the earliest first-to-break report
  const sortedRumors = [...rumors].sort(
    (a, b) => Date.parse(a.published_at) - Date.parse(b.published_at)
  );

  const seen = new Set<string>();
  const buckets = new Map<
    string,
    {
      identity: InsiderIdentity;
      items: EvaluatedRumor[];
    }
  >();

  for (const r of sortedRumors) {
    const identity = normalizeInsider(r);
    if (!identity) continue;

    const entityKey = (r.player_slug || r.player_name || "")
      .toLowerCase()
      .trim();
    if (!entityKey) continue;

    const targetKey =
      r.target_team_short?.toUpperCase() ||
      (r.target_team_id ? String(r.target_team_id) : "FA");
    const dedupeKey = `${identity.slug}|${entityKey}|${targetKey}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const isCoachHint = r.entity_type === "COACH";
    const resolvedCoach = isCoachHint
      ? (r.coach_id ? coachById.get(r.coach_id) : undefined) ||
        coachByKey.get(entityKey)
      : undefined;
    const resolvedPlayer = !isCoachHint
      ? (r.player_id ? playerById.get(r.player_id) : undefined) ||
        playerByKey.get(entityKey)
      : undefined;
    const fallbackCoach =
      !resolvedPlayer && !resolvedCoach ? coachByKey.get(entityKey) : undefined;

    const entityType: "PLAYER" | "COACH" =
      resolvedCoach || fallbackCoach ? "COACH" : "PLAYER";
    const coachEntity = resolvedCoach || fallbackCoach;
    const playerEntity = resolvedPlayer;

    const targetUpper = (r.target_team_short || "").toUpperCase();
    const isExitRumor =
      targetUpper === "FA" || (r.target_team_id === null && !targetUpper);

    const rumorTargetTeamId =
      r.target_team_id ??
      (targetUpper && targetUpper !== "FA"
        ? teamByShort.get(targetUpper)?.id ?? null
        : null);

    let outcome: RumorOutcome = "PENDING";
    let actualTeamShort: string | null = null;
    let actualStatus: string | null = null;
    let leadDays: number | null = null;

    if (playerEntity) {
      actualStatus = playerEntity.status || "STAY";
      actualTeamShort = playerEntity.predicted_team_id
        ? teamById.get(playerEntity.predicted_team_id)?.short_name ?? null
        : actualStatus === "FA"
        ? "FA"
        : null;

      if (isExitRumor) {
        if (actualStatus === "FA") {
          outcome = "HIT";
        } else if (actualStatus === "CONFIRMED") {
          if (
            playerEntity.current_team_id !== null &&
            playerEntity.predicted_team_id !== playerEntity.current_team_id
          ) {
            outcome = "HIT";
          } else if (
            playerEntity.current_team_id !== null &&
            playerEntity.predicted_team_id === playerEntity.current_team_id
          ) {
            outcome = "MISS";
          }
        }
      } else if (actualStatus === "CONFIRMED" && rumorTargetTeamId !== null) {
        outcome =
          playerEntity.predicted_team_id === rumorTargetTeamId
            ? "HIT"
            : "MISS";
      }
    } else if (coachEntity) {
      actualStatus = coachEntity.status || "STAY";
      actualTeamShort = coachEntity.predicted_team_id
        ? teamById.get(coachEntity.predicted_team_id)?.short_name ?? null
        : actualStatus === "FA"
        ? "FA"
        : null;

      if (isExitRumor) {
        if (actualStatus === "FA") {
          outcome = "HIT";
        } else if (actualStatus === "CONFIRMED") {
          if (
            coachEntity.team_id &&
            coachEntity.predicted_team_id !== coachEntity.team_id
          ) {
            outcome = "HIT";
          } else if (
            coachEntity.team_id &&
            coachEntity.predicted_team_id === coachEntity.team_id
          ) {
            outcome = "MISS";
          }
        }
      } else if (actualStatus === "CONFIRMED" && rumorTargetTeamId !== null) {
        outcome =
          coachEntity.predicted_team_id === rumorTargetTeamId ? "HIT" : "MISS";
      }
    }

    if (outcome === "HIT") {
      const rumorMs = Date.parse(r.published_at);
      const officialMs = isExitRumor
        ? officialTimeMap.get(`${entityKey}|FA`) ??
          officialTimeMap.get(`${entityKey}|ANY_EXIT`)
        : rumorTargetTeamId !== null
        ? officialTimeMap.get(`${entityKey}|${rumorTargetTeamId}`)
        : undefined;

      if (officialMs !== undefined && Number.isFinite(rumorMs) && officialMs >= rumorMs) {
        leadDays = Math.round(((officialMs - rumorMs) / 86400000) * 10) / 10;
      }
    }

    const fromTeamShort =
      r.current_team_short ||
      (playerEntity?.current_team_id
        ? teamById.get(playerEntity.current_team_id)?.short_name ?? null
        : coachEntity?.team_id
        ? teamById.get(coachEntity.team_id)?.short_name ?? null
        : null);

    const targetTeamShort =
      r.target_team_short ||
      (rumorTargetTeamId !== null
        ? teamById.get(rumorTargetTeamId)?.short_name ?? null
        : isExitRumor
        ? "FA"
        : null);

    const league =
      r.league ||
      (rumorTargetTeamId !== null
        ? (teamById.get(rumorTargetTeamId)?.league as string | undefined)
        : undefined) ||
      "LCK";

    const item: EvaluatedRumor = {
      id: r.id,
      postId: r.post_id,
      insiderSlug: identity.slug,
      insiderName: identity.name,
      tier: identity.tier,
      league,
      entityType,
      entityName:
        r.player_name || playerEntity?.name || coachEntity?.name || entityKey,
      fromTeamShort,
      targetTeamShort,
      actualTeamShort,
      actualStatus,
      outcome,
      leadDays,
      publishedAt: r.published_at,
      postUrl: r.post_url,
      summary: r.summary_en || r.summary || r.raw_text || null,
    };

    const bucket = buckets.get(identity.slug);
    if (bucket) {
      bucket.items.push(item);
    } else {
      buckets.set(identity.slug, { identity, items: [item] });
    }
  }

  const rows: InsiderLeaderboardRow[] = [];
  for (const { identity, items } of Array.from(buckets.values())) {
    const sortedItems = [...items].sort(
      (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
    );
    const hit = sortedItems.filter((i) => i.outcome === "HIT").length;
    const miss = sortedItems.filter((i) => i.outcome === "MISS").length;
    const pending = sortedItems.filter((i) => i.outcome === "PENDING").length;
    const resolved = hit + miss;
    const accuracy =
      resolved > 0 ? Math.round((hit / resolved) * 1000) / 10 : null;

    const leads = sortedItems
      .map((i) => i.leadDays)
      .filter((d): d is number => d !== null);
    const avgLeadDays =
      leads.length > 0
        ? Math.round((leads.reduce((s, v) => s + v, 0) / leads.length) * 10) /
          10
        : null;

    const leagues = Array.from(new Set(sortedItems.map((i) => i.league))).sort();

    rows.push({
      slug: identity.slug,
      name: identity.name,
      tier: identity.tier,
      isLegacy: Boolean(identity.isLegacy),
      hit,
      miss,
      pending,
      total: sortedItems.length,
      accuracy,
      avgLeadDays,
      leagues,
      items: sortedItems,
    });
  }

  rows.sort((a, b) => {
    const aHas = a.accuracy !== null ? 1 : 0;
    const bHas = b.accuracy !== null ? 1 : 0;
    if (bHas !== aHas) return bHas - aHas;
    if (a.accuracy !== null && b.accuracy !== null && b.accuracy !== a.accuracy) {
      return b.accuracy - a.accuracy;
    }
    if (b.hit !== a.hit) return b.hit - a.hit;
    return b.total - a.total;
  });

  const nonLegacy = rows.filter((r) => !r.isLegacy);
  const totalHit = nonLegacy.reduce((s, r) => s + r.hit, 0);
  const totalMiss = nonLegacy.reduce((s, r) => s + r.miss, 0);
  const totalResolved = totalHit + totalMiss;

  return {
    rows,
    summary: {
      trackedInsiders: nonLegacy.length,
      resolvedRumors: totalResolved,
      overallAccuracy:
        totalResolved > 0
          ? Math.round((totalHit / totalResolved) * 1000) / 10
          : null,
      pendingRumors: nonLegacy.reduce((s, r) => s + r.pending, 0),
    },
  };
}
