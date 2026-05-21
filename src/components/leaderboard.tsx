"use client";

import type { LeaderboardEntry } from "@/lib/types";

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  totalQuestions: number;
  highlightPlayerId?: string;
}

export function Leaderboard({ entries, totalQuestions, highlightPlayerId }: LeaderboardProps) {
  if (!entries.length) {
    return <p className="text-center text-white/40">Žádní hráči</p>;
  }

  return (
    <div className="space-y-2">
      {entries.map((entry, i) => {
        const isHighlighted = entry.player_id === highlightPlayerId;
        const isTop3 = i < 3;

        return (
          <div
            key={entry.player_id}
            className={`flex items-center gap-4 rounded-xl px-4 py-3 animate-pop-in ${
              isHighlighted
                ? "bg-brand/30 ring-2 ring-brand"
                : "bg-white/5"
            }`}
            style={{ animationDelay: `${i * 60}ms`, animationFillMode: "backwards" }}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold ${
                isTop3
                  ? i === 0
                    ? "bg-amber-400 text-black"
                    : i === 1
                    ? "bg-gray-300 text-black"
                    : "bg-amber-700 text-white"
                  : "bg-white/10 text-white/60"
              }`}
            >
              {i + 1}
            </span>
            <span className="flex-1 truncate font-semibold text-lg">
              {entry.player_name}
            </span>
            <span className="text-xl font-bold tabular-nums">
              {entry.score}
              <span className="text-sm text-white/40">/{totalQuestions}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
