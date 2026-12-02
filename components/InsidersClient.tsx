"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { LEAGUES, useLanguage } from "./language-provider";
import type {
  InsiderLeaderboardRow,
  InsiderReport,
  RumorOutcome,
} from "@/lib/insiders";

const UI_TEXT = {
  ko: {
    back: "← 로스터 뷰어로 돌아가기",
    title: "인사이더 적중률 트래커",
    subtitle:
      "각 소식통(매체·인사이더)의 루머 보도와 공식 확정 결과를 자동 대조해 적중률과 선행 보도일을 집계합니다.",
    previewBadge: "INTERNAL PREVIEW",
    kpiInsiders: "추적 소식통",
    kpiResolved: "판정 완료",
    kpiAccuracy: "전체 적중률",
    kpiPending: "발표 대기",
    allLeagues: "전체 리그",
    allTiers: "전체 티어",
    showLegacy: "미분류/레거시 출처 포함",
    colRank: "#",
    colInsider: "소식통",
    colAccuracy: "적중률",
    colRecord: "적중 / 빗나감 / 대기",
    colLead: "평균 선행일",
    colLeagues: "주요 리그",
    noData: "선택한 조건에 해당하는 인사이더 기록이 없습니다.",
    actualLabel: "확정 결과",
    leadPrefix: "공식 발표보다",
    leadUnit: "일 빠름",
    filterAll: "전체",
    filterHit: "적중",
    filterMiss: "빗나감",
    filterPending: "대기",
  },
  en: {
    back: "← Back to Rosters",
    title: "Insider Accuracy Tracker",
    subtitle:
      "Automatically grades each insider and media outlet against confirmed official roster moves, including lead time before announcement.",
    previewBadge: "INTERNAL PREVIEW",
    kpiInsiders: "Tracked Insiders",
    kpiResolved: "Resolved Rumors",
    kpiAccuracy: "Overall Accuracy",
    kpiPending: "Pending Rumors",
    allLeagues: "ALL LEAGUES",
    allTiers: "ALL TIERS",
    showLegacy: "Show Legacy / Unmapped",
    colRank: "#",
    colInsider: "Insider",
    colAccuracy: "Accuracy",
    colRecord: "HIT / MISS / PEND",
    colLead: "Avg Lead",
    colLeagues: "Leagues",
    noData: "No insider records match the selected filters.",
    actualLabel: "Actual",
    leadPrefix: "",
    leadUnit: "d early",
    filterAll: "ALL",
    filterHit: "HIT",
    filterMiss: "MISS",
    filterPending: "PENDING",
  },
  zh: {
    back: "← 返回阵容看板",
    title: "爆料人准确率追踪",
    subtitle:
      "将各媒体与爆料人的流言自动与官方官宣结果进行比对，统计命中率及领先官宣天数。",
    previewBadge: "INTERNAL PREVIEW",
    kpiInsiders: "追踪消息源",
    kpiResolved: "已结算流言",
    kpiAccuracy: "总体准确率",
    kpiPending: "待官宣",
    allLeagues: "全部赛区",
    allTiers: "全部梯队",
    showLegacy: "显示未归类/历史来源",
    colRank: "#",
    colInsider: "消息源",
    colAccuracy: "准确率",
    colRecord: "命中 / 失误 / 待定",
    colLead: "平均提前",
    colLeagues: "涉及赛区",
    noData: "没有符合当前筛选条件的消息源记录。",
    actualLabel: "官宣结果",
    leadPrefix: "早于官宣",
    leadUnit: "天",
    filterAll: "全部",
    filterHit: "命中",
    filterMiss: "失误",
    filterPending: "待定",
  },
} as const;

export default function InsidersClient({ report }: { report: InsiderReport }) {
  const { language } = useLanguage();
  const labels = UI_TEXT[language] || UI_TEXT.en;

  const [selectedLeague, setSelectedLeague] = useState<string>("ALL");
  const [selectedTier, setSelectedTier] = useState<string>("ALL");
  const [showLegacy, setShowLegacy] = useState<boolean>(false);
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const [outcomeTab, setOutcomeTab] = useState<"ALL" | RumorOutcome>("ALL");

  const filteredRows: InsiderLeaderboardRow[] = useMemo(() => {
    const out: InsiderLeaderboardRow[] = [];

    for (const row of report.rows) {
      if (!showLegacy && row.isLegacy) continue;
      if (selectedTier !== "ALL" && String(row.tier) !== selectedTier) continue;

      const items =
        selectedLeague === "ALL"
          ? row.items
          : row.items.filter((i) => i.league === selectedLeague);

      if (items.length === 0) continue;

      const hit = items.filter((i) => i.outcome === "HIT").length;
      const miss = items.filter((i) => i.outcome === "MISS").length;
      const pending = items.filter((i) => i.outcome === "PENDING").length;
      const resolved = hit + miss;
      const accuracy =
        resolved > 0 ? Math.round((hit / resolved) * 1000) / 10 : null;

      const leads = items
        .map((i) => i.leadDays)
        .filter((d): d is number => d !== null);
      const avgLeadDays =
        leads.length > 0
          ? Math.round((leads.reduce((s, v) => s + v, 0) / leads.length) * 10) /
            10
          : null;

      out.push({
        ...row,
        hit,
        miss,
        pending,
        total: items.length,
        accuracy,
        avgLeadDays,
        leagues: Array.from(new Set(items.map((i) => i.league))).sort(),
        items,
      });
    }

    return out.sort((a, b) => {
      const aHas = a.accuracy !== null ? 1 : 0;
      const bHas = b.accuracy !== null ? 1 : 0;
      if (bHas !== aHas) return bHas - aHas;
      if (a.accuracy !== null && b.accuracy !== null && b.accuracy !== a.accuracy) {
        return b.accuracy - a.accuracy;
      }
      if (b.hit !== a.hit) return b.hit - a.hit;
      return b.total - a.total;
    });
  }, [report.rows, selectedLeague, selectedTier, showLegacy]);

  const kpi = useMemo(() => {
    const totalHit = filteredRows.reduce((s, r) => s + r.hit, 0);
    const totalMiss = filteredRows.reduce((s, r) => s + r.miss, 0);
    const resolved = totalHit + totalMiss;
    return {
      tracked: filteredRows.length,
      resolved,
      accuracy:
        resolved > 0 ? Math.round((totalHit / resolved) * 1000) / 10 : null,
      pending: filteredRows.reduce((s, r) => s + r.pending, 0),
    };
  }, [filteredRows]);

  const tierBadge = (tier: number) => {
    if (tier === 1)
      return "bg-[#0ecb81]/15 text-[#0ecb81] border-[#0ecb81]/30";
    if (tier === 2)
      return "bg-[#FCD535]/15 text-[#FCD535] border-[#FCD535]/30";
    if (tier === 3)
      return "bg-[#f6465d]/15 text-[#f6465d] border-[#f6465d]/30";
    return "bg-[#2b3139] text-[#929aa5] border-[#3a414c]";
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#929aa5] hover:text-[#FCD535] transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{labels.back}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            {labels.title}
          </h1>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#FCD535]/15 text-[#FCD535] border border-[#FCD535]/30">
            <ShieldCheck className="w-3 h-3" />
            {labels.previewBadge}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[#929aa5] mt-1">
          {labels.subtitle}
        </p>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="rounded-xl bg-[#1e2329] border border-[#2b3139] p-3.5">
          <div className="text-[11px] font-mono text-[#707a8a]">
            {labels.kpiInsiders}
          </div>
          <div className="text-xl sm:text-2xl font-black text-white font-mono mt-1">
            {kpi.tracked}
          </div>
        </div>
        <div className="rounded-xl bg-[#1e2329] border border-[#2b3139] p-3.5">
          <div className="text-[11px] font-mono text-[#707a8a]">
            {labels.kpiResolved}
          </div>
          <div className="text-xl sm:text-2xl font-black text-white font-mono mt-1">
            {kpi.resolved}
          </div>
        </div>
        <div className="rounded-xl bg-[#1e2329] border border-[#2b3139] p-3.5">
          <div className="text-[11px] font-mono text-[#707a8a]">
            {labels.kpiAccuracy}
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#0ecb81] font-mono mt-1">
            {kpi.accuracy !== null ? `${kpi.accuracy}%` : "N/A"}
          </div>
        </div>
        <div className="rounded-xl bg-[#1e2329] border border-[#2b3139] p-3.5">
          <div className="text-[11px] font-mono text-[#707a8a]">
            {labels.kpiPending}
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#FCD535] font-mono mt-1">
            {kpi.pending}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl bg-[#1e2329] border border-[#2b3139] p-3.5 mb-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedLeague("ALL")}
            className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition-colors ${
              selectedLeague === "ALL"
                ? "bg-[#FCD535] text-[#181a20]"
                : "bg-[#0b0e11] text-[#929aa5] hover:text-white border border-[#2b3139]"
            }`}
          >
            {labels.allLeagues}
          </button>
          {LEAGUES.map((l) => (
            <button
              key={l.key}
              type="button"
              onClick={() => setSelectedLeague(l.key)}
              className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition-colors ${
                selectedLeague === l.key
                  ? "bg-[#FCD535] text-[#181a20]"
                  : "bg-[#0b0e11] text-[#929aa5] hover:text-white border border-[#2b3139]"
              }`}
            >
              {l.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#2b3139]/70">
          <div className="flex flex-wrap items-center gap-1.5">
            {["ALL", "1", "2", "3"].map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setSelectedTier(tier)}
                className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold transition-colors ${
                  selectedTier === tier
                    ? "bg-[#2b3139] text-[#FCD535] border border-[#FCD535]/40"
                    : "bg-[#0b0e11] text-[#707a8a] hover:text-white border border-[#2b3139]"
                }`}
              >
                {tier === "ALL" ? labels.allTiers : `Tier ${tier}`}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-mono text-[#929aa5] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showLegacy}
              onChange={(e) => setShowLegacy(e.target.checked)}
              className="rounded border-[#2b3139] bg-[#0b0e11] accent-[#FCD535]"
            />
            <span>{labels.showLegacy}</span>
          </label>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="rounded-xl bg-[#1e2329] border border-[#2b3139] overflow-hidden">
        {filteredRows.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#707a8a] font-mono">
            {labels.noData}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#2b3139] bg-[#0b0e11]/60 text-[11px] font-mono text-[#707a8a] uppercase">
                  <th className="py-3 px-4 w-12">{labels.colRank}</th>
                  <th className="py-3 px-4">{labels.colInsider}</th>
                  <th className="py-3 px-4 min-w-[160px]">{labels.colAccuracy}</th>
                  <th className="py-3 px-4">{labels.colRecord}</th>
                  <th className="py-3 px-4">{labels.colLead}</th>
                  <th className="py-3 px-4">{labels.colLeagues}</th>
                  <th className="py-3 px-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2b3139]/70 text-xs sm:text-sm">
                {filteredRows.map((row, idx) => {
                  const isExpanded = expandedSlug === row.slug;
                  const accColor =
                    row.accuracy === null
                      ? "text-[#707a8a]"
                      : row.accuracy >= 85
                      ? "text-[#0ecb81]"
                      : row.accuracy >= 60
                      ? "text-[#FCD535]"
                      : "text-[#f6465d]";
                  const barColor =
                    row.accuracy === null
                      ? "bg-[#2b3139]"
                      : row.accuracy >= 85
                      ? "bg-[#0ecb81]"
                      : row.accuracy >= 60
                      ? "bg-[#FCD535]"
                      : "bg-[#f6465d]";

                  const drawerItems =
                    outcomeTab === "ALL"
                      ? row.items
                      : row.items.filter((i) => i.outcome === outcomeTab);

                  return (
                    <Fragment key={row.slug}>
                      <tr
                        onClick={() => {
                          setExpandedSlug(isExpanded ? null : row.slug);
                          setOutcomeTab("ALL");
                        }}
                        className="hover:bg-[#2b3139]/35 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono font-bold text-[#707a8a]">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white">
                              {row.name}
                            </span>
                            <span
                              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${tierBadge(
                                row.tier
                              )}`}
                            >
                              {row.tier === 99 ? "LEGACY" : `T${row.tier}`}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`font-mono font-bold w-14 ${accColor}`}
                            >
                              {row.accuracy !== null
                                ? `${row.accuracy}%`
                                : "N/A"}
                            </span>
                            <div className="w-24 h-1.5 rounded-full bg-[#0b0e11] overflow-hidden hidden sm:block">
                              <div
                                className={`h-full rounded-full ${barColor}`}
                                style={{
                                  width: `${row.accuracy ?? 0}%`,
                                }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs">
                          <span className="text-[#0ecb81] font-bold">
                            {row.hit}
                          </span>
                          <span className="text-[#707a8a]"> / </span>
                          <span className="text-[#f6465d] font-bold">
                            {row.miss}
                          </span>
                          <span className="text-[#707a8a]"> / </span>
                          <span className="text-[#FCD535] font-bold">
                            {row.pending}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#eaecef]">
                          {row.avgLeadDays !== null
                            ? `-${row.avgLeadDays}d`
                            : "-"}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1">
                            {row.leagues.map((lg) => (
                              <span
                                key={lg}
                                className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0b0e11] border border-[#2b3139] text-[#929aa5]"
                              >
                                {lg}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#707a8a]">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#0b0e11]/70">
                          <td colSpan={7} className="p-4">
                            <div className="flex flex-wrap items-center gap-1.5 mb-3">
                              {(
                                [
                                  ["ALL", labels.filterAll, row.items.length],
                                  ["HIT", labels.filterHit, row.hit],
                                  ["MISS", labels.filterMiss, row.miss],
                                  ["PENDING", labels.filterPending, row.pending],
                                ] as const
                              ).map(([key, text, count]) => (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOutcomeTab(key);
                                  }}
                                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold transition-colors ${
                                    outcomeTab === key
                                      ? "bg-[#FCD535] text-[#181a20]"
                                      : "bg-[#1e2329] text-[#929aa5] border border-[#2b3139] hover:text-white"
                                  }`}
                                >
                                  {text} ({count})
                                </button>
                              ))}
                            </div>

                            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                              {drawerItems.map((item) => {
                                const outcomeStyle =
                                  item.outcome === "HIT"
                                    ? "bg-[#0ecb81]/15 text-[#0ecb81] border-[#0ecb81]/30"
                                    : item.outcome === "MISS"
                                    ? "bg-[#f6465d]/15 text-[#f6465d] border-[#f6465d]/30"
                                    : "bg-[#FCD535]/15 text-[#FCD535] border-[#FCD535]/30";

                                return (
                                  <div
                                    key={item.id}
                                    className="rounded-lg bg-[#1e2329] border border-[#2b3139] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                                      <span
                                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border shrink-0 ${outcomeStyle}`}
                                      >
                                        {item.outcome}
                                      </span>
                                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0b0e11] border border-[#2b3139] text-[#929aa5] shrink-0">
                                        {item.league}
                                      </span>
                                      <span className="font-bold text-white">
                                        {item.entityName}
                                      </span>
                                      <span className="font-mono text-[#929aa5]">
                                        {item.fromTeamShort || "?"} →{" "}
                                        <span className="text-white font-semibold">
                                          {item.targetTeamShort || "FA"}
                                        </span>
                                      </span>
                                      {item.actualStatus && (
                                        <span className="text-[11px] font-mono text-[#707a8a]">
                                          ({labels.actualLabel}:{" "}
                                          {item.actualTeamShort || "FA"}{" "}
                                          {item.actualStatus})
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0 font-mono text-[11px] text-[#707a8a]">
                                      {item.leadDays !== null && (
                                        <span className="text-[#0ecb81]">
                                          {labels.leadPrefix
                                            ? `${labels.leadPrefix} `
                                            : ""}
                                          {item.leadDays}
                                          {labels.leadUnit}
                                        </span>
                                      )}
                                      <span>
                                        {item.publishedAt.slice(0, 10)}
                                      </span>
                                      {item.postUrl && (
                                        <a
                                          href={item.postUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={(e) => e.stopPropagation()}
                                          className="text-[#929aa5] hover:text-[#FCD535] transition-colors"
                                          title="Source Link"
                                        >
                                          <ExternalLink className="w-3.5 h-3.5" />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
