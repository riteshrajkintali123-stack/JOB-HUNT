"use client";

import type { ReactNode } from "react";
import { SidebarNav, BottomNav } from "./Navigation";
import LockScreen from "./LockScreen";
import { JobDuelProvider } from "@/context/JobDuelContext";
import { ToastProvider } from "@/context/ToastContext";

/** Client shell: password lock + providers + responsive navigation around every page. */
export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <LockScreen>
      <ToastProvider>
      <JobDuelProvider>
        <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
          <SidebarNav />
          {/* Mobile header with logo */}
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/95">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
              JD
            </span>
            <span className="text-base font-bold tracking-tight">JobDuel</span>
          </header>
          <main className="px-4 pb-24 pt-6 sm:px-6 md:ml-60 md:pb-10 lg:ml-64 lg:px-8">
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
          <BottomNav />
        </div>
      </JobDuelProvider>
      </ToastProvider>
    </LockScreen>
  );
}
