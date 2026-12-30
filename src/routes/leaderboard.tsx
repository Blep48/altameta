import { createFileRoute } from "@tanstack/react-router";
import { Screen, TopBar } from "@/components/duel/Screen";
import { useEffect, useState } from "react";
import type { LeaderboardEntry } from "@/lib/duel/types";
import { fetchLeaderboard } from "@/lib/duel/leaderboard";
import { AvatarIcon } from "@/components/duel/icons";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title: "Global leaderboard — DUEL" },
      {
        name: "description",
        content: "The top DUEL duelists by rating. See where you rank.",
      },
      { property: "og:title", content: "Global leaderboard — DUEL" },
      {
        property: "og:description",
        content: "The top DUEL duelists by rating.",
      },
    ],
  }),
  component: Leaderboard,
});

function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    void fetchLeaderboard()
      .then((rows) => {
        if (live) setEntries(rows);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, []);
  const myRank = entries.findIndex((e) => e.isPlayer) + 1;

  return (
    <Screen>
      <TopBar title="LEADERBOARD" back="/" />
      <p className="text-center font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-gold">
        {error ||
          (myRank
            ? `You are #${myRank} in the top ${entries.length}`
            : "Top 100 · server-verified results")}
      </p>

      <ul className="mt-5 space-y-2">
        {entries.map((e, i) => (
          <li
            key={e.id}
            className={`grid grid-cols-[2.4rem_auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-3 ${
              e.isPlayer ? "jackpot-banner" : "panel-inset"
            }`}
          >
            <span
              className={`text-center font-pixel text-[11px] tabular-nums ${
                i < 3 ? "text-gold" : "text-muted-foreground"
              }`}
            >
              {i + 1}
            </span>
            <AvatarIcon avatar={e.avatar} className="h-6 w-6 text-cyan" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                {e.username}
                {e.isPlayer && (
                  <span className="ml-2 rounded bg-primary px-1.5 py-0.5 font-pixel text-[7px] text-primary-foreground">YOU</span>
                )}
              </span>
              <span className="block text-[11px] text-muted-foreground tabular-nums">
                {e.wins} wins
              </span>
            </span>
            <span className="shrink-0 font-display text-sm font-bold tabular-nums text-primary">
              {e.rating}
            </span>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
