"use client";

import { Target, Medal } from "lucide-react";
import { useJobDuel } from "@/context/JobDuelContext";
import { getPlayerScore, getWeeklyProgress } from "@/lib/calculations";
import type { PlayerId } from "@/types/job";

const BAR_COLORS: Record<PlayerId, string> = {
  player1: "bg-blue-600",
  player2: "bg-amber-500",
};

function ChallengeRow({ player }: { player: PlayerId }) {
  const { jobs, settings, playerName } = useJobDuel();
  const { count, target, percent } = getWeeklyProgress(
    jobs,
    player,
    settings.weeklyTarget
  );

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
          {playerName(player)}
        </p>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {count} / {target} · {percent}%
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${playerName(player)} weekly progress`}
        className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${BAR_COLORS[player]}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function WeeklyChallenge() {
  const { settings } = useJobDuel();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center gap-2">
        <span className="rounded-lg bg-blue-50 p-1.5 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
          <Target className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Weekly Challenge
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {settings.weeklyTarget} applications per person this week
          </p>
        </div>
      </div>
      <div className="space-y-4">
        <ChallengeRow player="player1" />
        <ChallengeRow player="player2" />
      </div>
    </section>
  );
}

export function Leaderboard() {
  const { jobs, playerName } = useJobDuel();
  const scores: { player: PlayerId; score: number }[] = [
    { player: "player1", score: getPlayerScore(jobs, "player1") },
    { player: "player2", score: getPlayerScore(jobs, "player2") },
  ].sort((a, b) => b.score - a.score) as { player: PlayerId; score: number }[];

  const tied = scores[0].score === scores[1].score;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center gap-2">
        <span className="rounded-lg bg-amber-50 p-1.5 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
          <Medal className="h-4 w-4" aria-hidden="true" />
        </span>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Competition Ranking
        </h3>
      </div>
      <ol className="space-y-2">
        {scores.map(({ player, score }, index) => (
          <li
            key={player}
            className={`flex items-center justify-between rounded-xl px-4 py-3 ${
              index === 0 && !tied
                ? "bg-amber-50 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:ring-amber-900"
                : "bg-slate-50 dark:bg-slate-800"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-slate-400 dark:text-slate-500">
                {tied ? "—" : `#${index + 1}`}
              </span>
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                {playerName(player)}
              </span>
              {tied && (
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                  Tied
                </span>
              )}
            </div>
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              {score} pts
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
