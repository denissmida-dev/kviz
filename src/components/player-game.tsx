"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import {
  joinGame,
  getGameQuestions,
  getLeaderboard,
  submitAnswer,
} from "@/actions/game";
import type {
  Game,
  GameQuestionWithDetails,
  LeaderboardEntry,
} from "@/lib/types";
import { ANSWER_COLORS } from "@/lib/types";
import { Timer } from "./timer";
import { Leaderboard } from "./leaderboard";

interface PlayerGameProps {
  joinCode: string;
  initialGame: Game;
}

const LS_KEY_PREFIX = "kviz_player_";

export function PlayerGame({ joinCode, initialGame }: PlayerGameProps) {
  const [game, setGame] = useState<Game>(initialGame);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [gameQuestions, setGameQuestions] = useState<GameQuestionWithDetails[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answerResult, setAnswerResult] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const lsKey = `${LS_KEY_PREFIX}${joinCode}`;

  useEffect(() => {
    try {
      const stored = localStorage.getItem(lsKey);
      if (stored) {
        const data = JSON.parse(stored) as { playerId: string; playerName: string };
        setPlayerId(data.playerId);
        setPlayerName(data.playerName);
      }
    } catch {
      // ignore
    }
  }, [lsKey]);

  useEffect(() => {
    const sb = getSupabaseBrowser();

    const channel = sb
      .channel(`player-${game.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "games", filter: `id=eq.${game.id}` },
        (payload) => {
          const updated = payload.new as Game;
          setGame(updated);

          if (updated.status === "question") {
            setSelectedAnswer(null);
            setAnswerResult(null);
          }
        }
      )
      .subscribe();

    return () => {
      sb.removeChannel(channel);
    };
  }, [game.id]);

  const loadQuestions = useCallback(async () => {
    const gq = await getGameQuestions(game.id);
    setGameQuestions(gq);
  }, [game.id]);

  useEffect(() => {
    if (game.status !== "lobby" && gameQuestions.length === 0) {
      loadQuestions();
    }
  }, [game.status, gameQuestions.length, loadQuestions]);

  const refreshLeaderboard = useCallback(async () => {
    const lb = await getLeaderboard(game.id);
    setLeaderboard(lb);
  }, [game.id]);

  useEffect(() => {
    if (game.status === "reveal" || game.status === "finished") {
      refreshLeaderboard();
    }
  }, [game.status, game.current_question_index, refreshLeaderboard]);

  async function handleJoin() {
    const name = nameInput.trim();
    if (!name) {
      setError("Zadej své jméno");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const result = await joinGame(joinCode, name);
      setPlayerId(result.playerId);
      setPlayerName(name);
      localStorage.setItem(lsKey, JSON.stringify({ playerId: result.playerId, playerName: name }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nepodařilo se připojit");
    } finally {
      setLoading(false);
    }
  }

  async function handleAnswer(answerOptionId: string) {
    if (!playerId || !currentGQ || selectedAnswer) return;

    setSelectedAnswer(answerOptionId);
    try {
      const { isCorrect } = await submitAnswer(
        game.id,
        playerId,
        currentGQ.id,
        answerOptionId
      );
      setAnswerResult(isCorrect);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chyba");
    }
  }

  const currentGQ = game.current_question_index >= 0
    ? gameQuestions[game.current_question_index]
    : null;

  // ---- JOIN SCREEN ----
  if (!playerId) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
        <h1 className="text-4xl font-black text-brand">KVÍZ</h1>
        <p className="text-white/60">
          Hra: <span className="font-bold text-white">{joinCode}</span>
        </p>

        <input
          type="text"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleJoin()}
          placeholder="Tvoje jméno"
          maxLength={20}
          autoFocus
          className="w-full max-w-xs rounded-2xl bg-white/10 px-6 py-4 text-center
                     text-xl font-bold placeholder:text-white/30
                     outline-none focus:ring-2 focus:ring-brand"
        />

        <button
          onClick={handleJoin}
          disabled={loading}
          className="w-full max-w-xs rounded-2xl bg-brand px-6 py-4 text-xl
                     font-bold transition hover:bg-brand-dark disabled:opacity-50"
        >
          {loading ? "Připojuji..." : "Připojit se"}
        </button>

        {error && <p className="text-red-400 animate-pop-in">{error}</p>}
      </main>
    );
  }

  // ---- LOBBY / WAITING ----
  if (game.status === "lobby") {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
        <h1 className="text-3xl font-black text-brand">KVÍZ</h1>
        <div className="rounded-2xl bg-white/5 px-8 py-6 text-center">
          <p className="text-white/60 mb-1">Připojeno jako</p>
          <p className="text-2xl font-bold">{playerName}</p>
        </div>
        <p className="text-white/40 animate-pulse-slow">
          Čekám na start hry...
        </p>
      </main>
    );
  }

  // ---- QUESTION ----
  if (game.status === "question" && currentGQ) {
    const q = currentGQ.question;
    const sorted = [...q.answer_options].sort(
      (a, b) => a.display_order - b.display_order
    );

    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4">
        <div className="flex w-full items-center justify-between">
          <span className="text-sm text-white/40">
            {game.current_question_index + 1}/{gameQuestions.length}
          </span>
          {game.question_started_at && (
            <Timer
              startedAt={game.question_started_at}
              durationSeconds={q.time_limit_seconds}
            />
          )}
        </div>

        <h2 className="text-center text-xl font-bold leading-snug">
          {q.text}
        </h2>

        {selectedAnswer ? (
          <div className="flex flex-col items-center gap-3 mt-4">
            {answerResult === null ? (
              <p className="text-white/40 animate-pulse-slow">Odesílám...</p>
            ) : answerResult ? (
              <div className="animate-pop-in text-center">
                <p className="text-5xl mb-2">&#10003;</p>
                <p className="text-xl font-bold text-emerald-400">Správně!</p>
              </div>
            ) : (
              <div className="animate-pop-in text-center">
                <p className="text-5xl mb-2">&#10007;</p>
                <p className="text-xl font-bold text-red-400">Špatně</p>
              </div>
            )}
          </div>
        ) : (
          <div className="grid w-full grid-cols-1 gap-3 mt-2">
            {sorted.map((opt, i) => (
              <button
                key={opt.id}
                onClick={() => handleAnswer(opt.id)}
                className={`rounded-2xl p-5 text-left text-lg font-bold
                           transition active:scale-95
                           ${ANSWER_COLORS[i].bg} ${ANSWER_COLORS[i].hover}`}
              >
                <span className="mr-3 inline-flex h-8 w-8 items-center justify-center
                               rounded-lg bg-black/20 text-sm">
                  {String.fromCharCode(65 + i)}
                </span>
                {opt.text}
              </button>
            ))}
          </div>
        )}

        {error && <p className="text-red-400 text-sm">{error}</p>}
      </main>
    );
  }

  // ---- REVEAL ----
  if (game.status === "reveal" && currentGQ) {
    const q = currentGQ.question;
    const correctOption = q.answer_options.find((o) => o.is_correct);

    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
        <span className="text-sm text-white/40">
          Otázka {game.current_question_index + 1}/{gameQuestions.length}
        </span>
        <h2 className="text-center text-xl font-bold">{q.text}</h2>

        <div className="rounded-2xl bg-emerald-500/20 border border-emerald-500/40 px-6 py-4 text-center">
          <p className="text-sm text-emerald-300 mb-1">Správná odpověď</p>
          <p className="text-2xl font-bold text-emerald-400">
            {correctOption?.text}
          </p>
        </div>

        {answerResult !== null && (
          <p className={`text-lg font-semibold ${answerResult ? "text-emerald-400" : "text-red-400"}`}>
            {answerResult ? "Odpověděl/a jsi správně!" : "Bohužel špatně"}
          </p>
        )}

        <div className="w-full max-w-sm">
          <Leaderboard
            entries={leaderboard}
            totalQuestions={game.current_question_index + 1}
            highlightPlayerId={playerId}
          />
        </div>
      </main>
    );
  }

  // ---- FINISHED ----
  if (game.status === "finished") {
    const myEntry = leaderboard.find((e) => e.player_id === playerId);
    const myRank = leaderboard.findIndex((e) => e.player_id === playerId) + 1;

    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
        <h1 className="text-4xl font-black text-brand">Konec!</h1>

        {myEntry && (
          <div className="rounded-2xl bg-white/5 px-8 py-6 text-center animate-pop-in">
            <p className="text-white/60 mb-1">{playerName}</p>
            <p className="text-5xl font-black">{myEntry.score}/{gameQuestions.length}</p>
            <p className="text-white/40 mt-1">{myRank}. místo</p>
          </div>
        )}

        <div className="w-full max-w-sm">
          <Leaderboard
            entries={leaderboard}
            totalQuestions={gameQuestions.length}
            highlightPlayerId={playerId}
          />
        </div>

        <a
          href="/"
          className="mt-4 rounded-2xl border-2 border-white/20 px-6 py-3
                     font-bold transition hover:border-white/40"
        >
          Nová hra
        </a>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center">
      <p className="text-white/40 animate-pulse-slow">Načítám...</p>
    </main>
  );
}
