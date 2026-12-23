"use client";

import TeamLogo from "./TeamLogo";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Player, Team, Coach } from "@/lib/types";
import { useLanguage } from "./language-provider";
import { getDisplayRealName } from "@/lib/korean-romanization";

const positions: Array<Player["position"]> = [
  "TOP",
  "JGL",
  "MID",
  "BOT",
  "SPT",
];

export default function TeamCard({
  team,
  allTeams = [],
  teamRoster,
  expectedRoster,
  coaches = [],
  expectedCoaches = [],
}: {
  team: Team;
  allTeams?: Team[];
  teamRoster: Player[];
  expectedRoster: Player[];
  coaches?: Coach[];
  expectedCoaches?: Coach[];
}) {
  const { t, getTeamName } = useLanguage();
  const [isPrevRoster, setPrevRoster] = useState(false); // 기본 Expected (예측)

  const activeRoster = isPrevRoster ? teamRoster : expectedRoster;

  const starterIds = new Set<number>();
  const getExpectedPriority = (p: Player) => {
    const s = p.status || "STAY";
    const isIncomingMove =
      p.current_team_id !== team.id && (s === "CONFIRMED" || s === "RUMORED");
    if (s === "CONFIRMED" && (p.is_starter || isIncomingMove)) return 4;
    if (s === "RUMORED" && (p.is_starter || isIncomingMove)) return 3;
    if (p.is_starter) return 2;
    return isIncomingMove ? 1 : 0;
  };
  const sortRoster = (a: Player, b: Player) => {
    if (isPrevRoster) {
      return (b.is_starter ? 1 : 0) - (a.is_starter ? 1 : 0);
    }
    const rankDiff = getExpectedPriority(b) - getExpectedPriority(a);
    if (rankDiff !== 0) return rankDiff;
    const confDiff = (b.confidence ?? 0) - (a.confidence ?? 0);
    if (confDiff !== 0) return confDiff;
    return (b.is_starter ? 1 : 0) - (a.is_starter ? 1 : 0);
  };
  const playersByPos = new Map<string, Player[]>();
  const startersByPos = new Map<string, Player | undefined>();
  for (const pos of positions) {
    const sorted = activeRoster
      .filter((p) => p.position === pos)
      .sort(sortRoster);
    playersByPos.set(pos, sorted);
    startersByPos.set(pos, sorted[0]);
    if (sorted[0]) starterIds.add(sorted[0].id);
  }
  const subPlayers = activeRoster.filter((p) => !starterIds.has(p.id));
  const activeCoaches = isPrevRoster
    ? coaches
    : expectedCoaches && expectedCoaches.length > 0
      ? expectedCoaches
      : coaches;
  const headCoaches = activeCoaches.filter((c) => c.role === "HEAD_COACH");
  const subCoaches = activeCoaches.filter((c) => c.role === "COACH");

  return (
    <div className='relative w-full h-full rounded-xl bg-[#1e2329] border border-[#2b3139] hover:border-[#FCD535]/50 transition-all duration-200 overflow-visible shadow-sm flex flex-col justify-between'>
      {/* Top Header Card */}
      <div className='p-3.5 sm:p-5 border-b border-[#2b3139] flex items-center justify-between gap-2.5'>
        {/* Left: Logo & Team Name */}
        <div className='flex items-center gap-2.5 sm:gap-3 min-w-0'>
          <div className='w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-white border border-[#2b3139] flex items-center justify-center p-1 sm:p-1.5 shrink-0 shadow-sm'>
            <TeamLogo team={team} />
          </div>
          <div className='min-w-0 truncate'>
            <div className='flex items-center gap-1.5 sm:gap-2'>
              <h3 className='text-sm sm:text-base font-black tracking-tight text-white uppercase truncate'>
                {getTeamName(team.short_name, team.name)}
              </h3>
              <span className='text-[9px] sm:text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#0b0e11] text-[#707a8a] border border-[#2b3139] shrink-0'>
                {team.short_name}
              </span>
            </div>
            <p className='text-[10px] sm:text-[11px] text-[#707a8a] mt-0.5 truncate'>
              {isPrevRoster ? t("officialSubtitle") : t("predictedSubtitle")}
            </p>
          </div>
        </div>

        {/* Right: Roster Toggle Button */}
        <button
          onClick={() => setPrevRoster(!isPrevRoster)}
          className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold rounded-md transition-all shrink-0 min-h-[36px] sm:min-h-[40px] flex items-center justify-center ${
            isPrevRoster
              ? "bg-[#2b3139] text-[#eaecef] hover:bg-[#3b414a]"
              : "bg-[#FCD535] text-[#181a20] hover:bg-[#f0b90b]"
          }`}
        >
          {isPrevRoster ? t("predictedRoster") : t("officialRoster")}
        </button>
      </div>

      {/* Coaches Strip (2 fixed rows: HC + COACH, hidden horizontal scrollbar) */}
      {activeCoaches && activeCoaches.length > 0 && (
        <div className='px-3.5 sm:px-4 py-1.5 sm:py-2 bg-[#0b0e11]/60 border-b border-[#2b3139] text-xs flex flex-col gap-1'>
          {/* Row 1: Head Coach */}
          <div className='flex items-center gap-2 min-w-0 h-5'>
            <span className='w-11 text-center text-[9px] font-mono font-bold px-1 py-0.5 rounded bg-[#2b3139] text-[#FCD535] shrink-0'>
              HC
            </span>
            <div className='flex items-center gap-1.5 text-[#eaecef] text-[11px] sm:text-xs min-w-0 flex-nowrap overflow-x-auto whitespace-nowrap [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]'>
              {headCoaches.length > 0 ? (
                headCoaches.map((hc, idx) => {
                  const color =
                    !isPrevRoster && hc.status === "CONFIRMED"
                      ? "text-[#0ecb81]"
                      : !isPrevRoster && hc.status === "RUMORED"
                        ? "text-[#FCD535]"
                        : "text-white";
                  const cls = `font-semibold ${color}`;
                  return (
                    <span key={hc.id} className='inline-flex items-center gap-1 shrink-0'>
                      {idx > 0 && (
                        <span className='text-[#707a8a] text-xs font-bold'>·</span>
                      )}
                      {!isPrevRoster && hc.source_url ? (
                        <a
                          href={hc.source_url}
                          target='_blank'
                          rel='noopener noreferrer'
                          className={`${cls} hover:underline`}
                          title={hc.name}
                        >
                          {hc.name}
                        </a>
                      ) : (
                        <span className={cls}>{hc.name}</span>
                      )}
                    </span>
                  );
                })
              ) : (
                <span className='text-[#707a8a] font-mono text-[10px]'>-</span>
              )}
            </div>
          </div>

          {/* Row 2: Coaches */}
          <div className='flex items-center gap-2 min-w-0 h-5'>
            <span className='w-11 text-center text-[9px] font-mono font-bold px-1 py-0.5 rounded bg-[#2b3139]/70 text-[#929aa5] shrink-0'>
              COACH
            </span>
            <div className='flex items-center gap-1.5 text-[#eaecef] text-[11px] sm:text-xs min-w-0 flex-nowrap overflow-x-auto whitespace-nowrap [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]'>
              {subCoaches.length > 0 ? (
                subCoaches.map((sc, idx) => {
                  const color =
                    !isPrevRoster && sc.status === "CONFIRMED"
                      ? "text-[#0ecb81]"
                      : !isPrevRoster && sc.status === "RUMORED"
                        ? "text-[#FCD535]"
                        : "text-[#929aa5]";
                  const cls = `font-medium ${color}`;
                  return (
                    <span key={sc.id} className='inline-flex items-center gap-1 shrink-0'>
                      {idx > 0 && (
                        <span className='text-[#707a8a] text-xs font-bold'>·</span>
                      )}
                      {!isPrevRoster && sc.source_url ? (
                        <a
                          href={sc.source_url}
                          target='_blank'
                          rel='noopener noreferrer'
                          className={`${cls} hover:underline`}
                          title={sc.name}
                        >
                          {sc.name}
                        </a>
                      ) : (
                        <span className={cls}>{sc.name}</span>
                      )}
                    </span>
                  );
                })
              ) : (
                <span className='text-[#707a8a] font-mono text-[10px]'>-</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Roster Positions Grid (5 Positions Row) */}
      <div className='p-2.5 sm:p-4 divide-y divide-[#2b3139]/60'>
        <AnimatePresence mode='wait'>
          {positions.map((pos) => {
            const posPlayers = playersByPos.get(pos) || [];
            const player = posPlayers[0];

            const getStatusTextColor = (p: Player) => {
              if (isPrevRoster) return "text-white";
              if (p.status === "CONFIRMED") return "text-[#0ecb81]";
              if (p.status === "RUMORED") return "text-[#FCD535]";
              return "text-white";
            };

            return (
              <motion.div
                key={pos + (player?.id || "empty")}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className='py-2 sm:py-2.5 flex items-center justify-between gap-2'
              >
                {/* Position Badge & Player Names (Starter · Sub...) */}
                <div className='flex items-center gap-2 sm:gap-2.5 min-w-0 w-full'>
                  <span className='w-7 sm:w-8 text-[10px] sm:text-[11px] font-mono font-bold text-[#707a8a] px-1 py-0.5 rounded bg-[#0b0e11] text-center border border-[#2b3139] shrink-0'>
                    {pos}
                  </span>

                  {posPlayers.length > 0 ? (
                    <div className='flex items-center gap-1.5 min-w-0 flex-1'>
                      <div className='flex items-center gap-1 min-w-0 overflow-x-auto whitespace-nowrap [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]'>
                        {posPlayers.map((p, idx) => {
                          const className = `tracking-tight ${
                            idx === 0
                              ? "font-bold text-xs sm:text-sm"
                              : "font-semibold text-[11px] sm:text-xs opacity-85"
                          } ${getStatusTextColor(p)}`;
                          const title = p.real_name
                            ? `${p.name} (${getDisplayRealName(p.real_name)})`
                            : p.name;

                          return (
                            <span key={p.id} className='inline-flex items-center gap-1 shrink-0'>
                              {idx > 0 && (
                                <span className='text-[#707a8a] text-xs font-bold'>·</span>
                              )}
                              {!isPrevRoster && p.source_url ? (
                                <a
                                  href={p.source_url}
                                  target='_blank'
                                  rel='noopener noreferrer'
                                  className={`${className} hover:underline`}
                                  title={title}
                                >
                                  {p.name}
                                </a>
                              ) : (
                                <span className={className} title={title}>
                                  {p.name}
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <span className='text-xs text-[#707a8a] italic font-mono'>
                      {t("vacant")}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
