"use client";

import { Crown, Swords } from "lucide-react";
import { useJobDuel } from "@/context/JobDuelContext";
import {
  getApplicationCount,
  getLeader,
  getPlayerScore,
  getStatusCount,
} from "@/lib/calculations";
import type { PlayerId } from "@/types/job";

const PLAYER_ACCENTS: Record<PlayerId, { ring: string; text: string; chip: string }> = {
  player1: {
    ring: "ring-blue-200 dark:ring-blue-900",
    text: "text-blue-600 dark:text-blue-400",
    chip: "bg-blue-600",
  },
  player2: {
    ring: "ring-amber-200 dark:ring-amber-900",
    text: "text-amber-600 dark:text-amber-400",
    chip: "bg-amber-500",
  },
};

function PlayerCard({ player, isLeader }: { player: PlayerId; isLeader: boolean }) {
  const { jobs, playerName } = useJobDuel();
  const accent = PLAYER_ACCENTS[player];
  const name = playerName(player);
  const applications = getApplicationCount(jobs, player);
  const assessments = getStatusCount(jobs, player, "Assessment");
  const interviews = getStatusCount(jobs, player, "Interview");
  const offers = getStatusCount(jobs, player, "Offer");
  const score = getPlayerScore(jobs, player);

  return (
    <div
      className={`relative flex-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ring-2 dark:border-slate-800 dark:bg-slate-900 ${accent.ring}`}
    >
      {isLeader && (
        <span className="absolute -top-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow">
          <Crown className="h-3 w-3" aria-hidden="true" /> Leader
        </span>
      )}
      <div className="flex items-center gap-3">
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-full text-base font-bold text-white ${accent.chip}`}
          aria-hidden="true"
        >
          {name.charAt(0).toUpperCase()}
        </span>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {name}
          </p>
          <p className={`text-xs font-medium ${accent.text}`}>
            Score: {score} pts
          </p>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
          {applications}
        </p>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Applications
        </p>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          { label: "Assessments", value: assessments },
          { label: "Interviews", value: interviews },
          { label: "Offers", value: offers },
        ].map(({ label, value }) => (
          <div
            key={label}
            className="rounded-xl bg-slate-50 px-2 py-2.5 dark:bg-slate-800"
          >
            <dd className="text-lg font-semibold text-slate-900 dark:text-white">
              {value}
            </dd>
            <dt className="text-[11px] text-slate-500 dark:text-slate-400">
              {label}
            </dt>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function BattleSection() {
  const { jobs, playerName } = useJobDuel();
  const { leader, margin } = getLeader(jobs);

  const leaderText =
    leader === null
      ? "It's a Tie"
      : `${playerName(leader)} Leads by ${margin} Point${margin === 1 ? "" : "s"}`;

  return (
    <section aria-label="Player battle comparison">
      <div className="flex flex-col items-stretch gap-4 md:flex-row md:items-center">
        <PlayerCard player="player1" isLeader={leader === "player1"} />

        <div className="flex items-center justify-center md:flex-col md:px-2">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-sm font-black text-white shadow-md dark:bg-white dark:text-slate-900">
            VS
          </span>
        </div>

        <PlayerCard player="player2" isLeader={leader === "player2"} />
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-800 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <Swords className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        {leaderText}
      </p>
    </section>
  );
}
