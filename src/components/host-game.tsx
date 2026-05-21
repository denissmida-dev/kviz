"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import {
  startGame,
  revealAnswer,
  nextQuestion,
  getPlayers,
  getLeaderboard,
  getAnswerCount,
} from "@/actions/game";
import type {
  Game,
  Player,
  GameQuestionWithDetails,
  LeaderboardEntry,
} from "@/lib/types";
import { ANSWER_COLORS } from "@/lib/types";
import { Timer } from "./timer";
import { Leaderboard } from "./leaderboard";

interface HostGameProps {
  initialGame: Game;
  gameQuestions: GameQuestionWithDetails[];
  initialPlayers: Player[];
}

export function HostGame({
  initialGame,
  gameQuestions,
  initialPlayers,
}: HostGameProps) {
  const [game, setGame] = useState<Game>(initialGame);
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [answerCount, setAnswerCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const currentGQ = game.current_question_index >= 0
    ? gameQuestions[game.current_question_index]
    : null;

  const refreshLeaderboard = useCallback(async () => {
    const lb = await getLeaderboard(game.id);
    setLeaderboard(lb);
  }, [game.id]);

  const refreshAnswerCount = useCallback(async () => {
    if (!currentGQ) return;
    const count = await getAnswerCount(game.id, currentGQ.id);
    setAnswerCount(count);
  }, [game.id, currentGQ]);

  useEffect(() => {
    const sb = getSupabaseBrowser();

    const channel = sb
      .channel(`host-${game.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "games", filter: `id=eq.${game.id}` },
        (payload) => {
          setGame(payload.new as Game);
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "players", filter: `game_id=eq.${game.id}` },
        (payload) => {
          setPlayers((prev) => [...prev, payload.new as Player]);
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "player_answers", filter: `game_id=eq.${game.id}` },
        () => {
          setAnswerCount((prev) => prev + 1);
        }
      )
      .subscribe();

    return () => {
      sb.removeChannel(channel);
    };
  }, [game.id]);

  useEffect(() => {
    if (game.status === "reveal" || game.status === "finished") {
      refreshLeaderboard();
    }
    if (game.status === "question") {
      setAnswerCount(0);
    }
  }, [game.status, game.current_question_index, refreshLeaderboard]);

  async function handleStart() {
    setLoading(true);
    try {
      await startGame(game.id);
    } finally {
      setLoading(false);
    }
  }

  async function handleReveal() {
    setLoading(true);
    try {
      await revealAnswer(game.id);
    } finally {
      setLoading(false);
    }
  }

  async function handleNext() {
    setLoading(true);
    try {
      await nextQuestion(game.id);
    } finally {
      setLoading(false);
    }
  }

  if (game.status === "lobby") {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-8 p-8">
        <h1 className="text-4xl font-black text-brand">KVÍZ</h1>

        <div className="rounded-3xl bg-white/5 p-8 text-center">
          <p className="mb-2 text-lg text-white/60">Kód pro připojení:</p>
          <p className="text-7xl font-black tracking-[0.3em] text-white">
            {game.join_code}
          </p>
        </div>

        <div className="w-full max-w-md">
          <h2 className="mb-4 text-center text-xl font-semibold text-white/60">
            Hráči ({players.length})
          </h2>
          {players.length === 0 ? (
            <p className="text-center text-white/30 animate-pulse-slow">
              Čekám na hráče...
            </p>
          ) : (
            <div className="flex flex-wrap justify-center gap-3">
              {players.map((p) => (
                <span
                  key={p.id}
                  className="rounded-full bg-white/10 px-4 py-2 font-semibold animate-pop-in"
                >
                  {p.name}
                </span>
              ))}
            </div>
          )}
        </div>

        {players.length > 0 && (
          <button
            onClick={handleStart}
            disabled={loading}
            className="rounded-2xl bg-brand px-10 py-4 text-2xl font-bold
                       transition hover:bg-brand-dark disabled:opacity-50"
          >
            {loading ? "Startuji..." : "Začít kvíz"}
          </button>
        )}
      </main>
    );
  }

  if (game.status === "question" && currentGQ) {
    const q = currentGQ.question;
    const sorted = [...q.answer_options].sort(
      (a, b) => a.display_order - b.display_order
    );

    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-8">
        <div className="flex w-full max-w-4xl items-center justify-between">
          <span className="rounded-full bg-white/10 px-4 py-2 font-semibold">
            Otázka {game.current_question_index + 1}/{gameQuestions.length}
          </span>
          {game.question_started_at && (
            <Timer
              startedAt={game.question_started_at}
              durationSeconds={q.time_limit_seconds}
              large
              onExpired={() => {}}
            />
          )}
          <span className="rounded-full bg-white/10 px-4 py-2 font-semibold">
            {answerCount}/{players.length} odpovědí
          </span>
        </div>

        <h2 className="max-w-4xl text-center text-4xl font-bold leading-tight">
          {q.text}
        </h2>

        <div className="grid w-full max-w-4xl grid-cols-2 gap-4 mt-4">
          {sorted.map((opt, i) => (
            <div
              key={opt.id}
              className={`flex items-center gap-4 rounded-2xl p-6 text-2xl font-bold ${ANSWER_COLORS[i].bg}`}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-black/20 text-lg">
                {String.fromCharCode(65 + i)}
              </span>
              {opt.text}
            </div>
          ))}
        </div>

        <button
          onClick={handleReveal}
          disabled={loading}
          className="mt-4 rounded-2xl border-2 border-white/20 px-8 py-3 text-xl
                     font-bold transition hover:border-white/40 disabled:opacity-50"
        >
          Zobrazit odpověď
        </button>
      </main>
    );
  }

  if (game.status === "reveal" && currentGQ) {
    const q = currentGQ.question;
    const sorted = [...q.answer_options].sort(
      (a, b) => a.display_order - b.display_order
    );
    const isLast = game.current_question_index >= gameQuestions.length - 1;

    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-8">
        <span className="rounded-full bg-white/10 px-4 py-2 font-semibold">
          Otázka {game.current_question_index + 1}/{gameQuestions.length}
        </span>

        <h2 className="max-w-4xl text-center text-3xl font-bold">{q.text}</h2>

        <div className="grid w-full max-w-4xl grid-cols-2 gap-4">
          {sorted.map((opt, i) => (
            <div
              key={opt.id}
              className={`flex items-center gap-4 rounded-2xl p-6 text-2xl font-bold transition ${
                opt.is_correct
                  ? `${ANSWER_COLORS[i].bg} ring-4 ring-white scale-105`
                  : "bg-white/5 opacity-40"
              }`}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-black/20 text-lg">
                {String.fromCharCode(65 + i)}
              </span>
              {opt.text}
            </div>
          ))}
        </div>

        <div className="w-full max-w-md mt-4">
          <h3 className="mb-3 text-center text-xl font-semibold text-white/60">
            Pořadí
          </h3>
          <Leaderboard
            entries={leaderboard}
            totalQuestions={game.current_question_index + 1}
          />
        </div>

        <button
          onClick={handleNext}
          disabled={loading}
          className="mt-4 rounded-2xl bg-brand px-10 py-4 text-2xl font-bold
                     transition hover:bg-brand-dark disabled:opacity-50"
        >
          {isLast ? "Zobrazit výsledky" : "Další otázka"}
        </button>
      </main>
    );
  }

  if (game.status === "finished") {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-8 p-8">
        <h1 className="text-5xl font-black text-brand">Výsledky</h1>
        <div className="w-full max-w-md">
          <Leaderboard
            entries={leaderboard}
            totalQuestions={gameQuestions.length}
          />
        </div>
        <a
          href="/"
          className="mt-4 rounded-2xl border-2 border-white/20 px-8 py-3 text-xl
                     font-bold transition hover:border-white/40"
        >
          Nový kvíz
        </a>
      </main>
    );
  }

  return null;
}
