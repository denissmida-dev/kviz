"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createGame, getGameByJoinCode } from "@/actions/game";

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"home" | "join">("home");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleCreate() {
    setError("");
    startTransition(async () => {
      try {
        const { gameId } = await createGame();
        router.push(`/host/${gameId}`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Chyba při vytváření hry");
      }
    });
  }

  function handleJoin() {
    if (joinCode.trim().length < 4) {
      setError("Zadej 4písmenný kód");
      return;
    }
    setError("");
    startTransition(async () => {
      try {
        const game = await getGameByJoinCode(joinCode.trim());
        if (!game) {
          setError("Hra nenalezena");
          return;
        }
        router.push(`/play/${game.join_code}`);
      } catch {
        setError("Hra nenalezena");
      }
    });
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8 text-center">
        <h1 className="text-6xl font-black tracking-tight text-brand">
          KVÍZ
        </h1>
        <p className="text-lg text-white/60">Živý pub kvíz na mobilu</p>

        {mode === "home" ? (
          <div className="space-y-4">
            <button
              onClick={handleCreate}
              disabled={isPending}
              className="w-full rounded-2xl bg-brand px-6 py-4 text-xl font-bold
                         transition hover:bg-brand-dark disabled:opacity-50"
            >
              {isPending ? "Vytvářím..." : "Vytvořit nový kvíz"}
            </button>
            <button
              onClick={() => setMode("join")}
              className="w-full rounded-2xl border-2 border-white/20 px-6 py-4
                         text-xl font-bold transition hover:border-white/40"
            >
              Připojit se
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && handleJoin()}
              placeholder="KÓD HRY"
              maxLength={4}
              autoFocus
              className="w-full rounded-2xl bg-white/10 px-6 py-4 text-center
                         text-3xl font-bold tracking-[0.3em] placeholder:text-white/30
                         outline-none focus:ring-2 focus:ring-brand"
            />
            <button
              onClick={handleJoin}
              disabled={isPending}
              className="w-full rounded-2xl bg-brand px-6 py-4 text-xl font-bold
                         transition hover:bg-brand-dark disabled:opacity-50"
            >
              {isPending ? "Hledám..." : "Připojit se"}
            </button>
            <button
              onClick={() => {
                setMode("home");
                setError("");
              }}
              className="text-white/40 transition hover:text-white/60"
            >
              Zpět
            </button>
          </div>
        )}

        {error && (
          <p className="text-red-400 animate-pop-in">{error}</p>
        )}
      </div>
    </main>
  );
}
