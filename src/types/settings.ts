import type { PlayerId } from "./job";

export type ThemePreference = "light" | "dark" | "system";

export interface Settings {
  playerNames: Record<PlayerId, string>;
  /** Weekly application target per person. */
  weeklyTarget: number;
  theme: ThemePreference;
}

export const DEFAULT_SETTINGS: Settings = {
  playerNames: {
    player1: "Ritesh",
    player2: "Friend",
  },
  weeklyTarget: 10,
  theme: "system",
};
