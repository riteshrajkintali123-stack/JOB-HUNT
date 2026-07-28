"use client";

import Link from "next/link";
import { Briefcase, Plus } from "lucide-react";
import { useJobDuel } from "@/context/JobDuelContext";
import BattleSection from "@/components/dashboard/BattleSection";
import StatCards from "@/components/dashboard/StatCards";
import {
  WeeklyChallenge,
  Leaderboard,
} from "@/components/dashboard/ChallengeAndRanking";
import {
  ApplicationsComparisonChart,
  StatusDistributionChart,
  ApplicationsOverTimeChart,
} from "@/components/charts/DashboardCharts";
import EmptyState from "@/components/ui/EmptyState";

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-hidden="true">
      <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-56 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-56 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { hydrated, jobs } = useJobDuel();

  if (!hydrated) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Job Hunt Battle
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Track the competition and stay ahead.
        </p>
      </div>

      {jobs.length === 0 ? (
        <>
          <BattleSection />
          <StatCards />
          <EmptyState
            icon={Briefcase}
            title="No jobs yet"
            description="Add your first opportunity and start the competition."
            action={
              <Link
                href="/jobs?add=1"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-2 focus:outline-offset-2 focus:outline-blue-500"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First Job
              </Link>
            }
          />
        </>
      ) : (
        <>
          <BattleSection />
          <StatCards />
          <div className="grid gap-4 lg:grid-cols-2">
            <WeeklyChallenge />
            <Leaderboard />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <ApplicationsComparisonChart />
            <StatusDistributionChart />
          </div>
          <ApplicationsOverTimeChart />
        </>
      )}
    </div>
  );
}
