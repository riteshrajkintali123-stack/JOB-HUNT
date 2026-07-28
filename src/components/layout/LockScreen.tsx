"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Eye, EyeOff, Lock, Swords } from "lucide-react";

/**
 * SHA-256 hash of the app password. The plaintext password is never stored.
 * Note: this is a lightweight client-side lock, not real security — the data
 * still lives in this browser's localStorage.
 */
const PASSWORD_HASH =
  "670f1de8531cd42f4c596c29cf5f6d1fe496652b9e137c2523c8728292329fb8";

const UNLOCK_KEY = "jobduel_unlocked";

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function LockScreen({ children }: { children: ReactNode }) {
  // null = still checking sessionStorage (avoids flashing the lock screen).
  const [unlocked, setUnlocked] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    try {
      setUnlocked(sessionStorage.getItem(UNLOCK_KEY) === "1");
    } catch {
      setUnlocked(false);
    }
  }, []);

  if (unlocked === null) {
    return <div className="min-h-dvh bg-slate-50 dark:bg-slate-950" />;
  }

  if (unlocked) return <>{children}</>;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    setError("");
    try {
      const hash = await sha256Hex(password);
      if (hash === PASSWORD_HASH) {
        try {
          sessionStorage.setItem(UNLOCK_KEY, "1");
        } catch {
          // Session storage unavailable; unlock for this render anyway.
        }
        setUnlocked(true);
      } else {
        setError("Incorrect password. Try again.");
        setPassword("");
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Swords className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            JobDuel
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Enter the password to open the tracker.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="app-password"
              className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="app-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                autoComplete="current-password"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-2 focus:outline-blue-500/40 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                placeholder="••••••••"
                aria-invalid={!!error}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:text-slate-600 focus:outline-2 focus:outline-blue-500 dark:hover:text-slate-200"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-1.5 text-xs text-red-600">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={checking || password.length === 0}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-2 focus:outline-offset-2 focus:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {checking ? "Checking…" : "Unlock"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400 dark:text-slate-500">
          Stays unlocked until you close this browser.
        </p>
      </div>
    </div>
  );
}
