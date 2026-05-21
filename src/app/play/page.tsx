"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { getGameByJoinCode } from "@/actions/game";

export default function JoinPage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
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
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-4xl font-black text-brand">KVÍZ</h1>
      <p className="text-white/60">Zadej kód hry</p>

      <input
        type="text"
        value={joinCode}
        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
        onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
        placeholder="KÓD"
        maxLength={4}
        autoFocus
        className="w-full max-w-xs rounded-2xl bg-white/10 px-6 py-4 text-center
                   text-3xl font-bold tracking-[0.3em] placeholder:text-white/30
                   outline-none focus:ring-2 focus:ring-brand"
      />

      <button
        onClick={handleSubmit}
        disabled={isPending}
        className="w-full max-w-xs rounded-2xl bg-brand px-6 py-4 text-xl
                   font-bold transition hover:bg-brand-dark disabled:opacity-50"
      >
        {isPending ? "Hledám..." : "Připojit se"}
      </button>

      {error && <p className="text-red-400 animate-pop-in">{error}</p>}

      <a href="/" className="text-white/40 transition hover:text-white/60">
        Zpět
      </a>
    </main>
  );
}
