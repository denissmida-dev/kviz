"use server";

import { getSupabaseServer } from "@/lib/supabase-server";
import type { Game, Player, GameQuestionWithDetails, LeaderboardEntry } from "@/lib/types";

function generateJoinCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function createGame(): Promise<{ gameId: string; joinCode: string }> {
  const sb = getSupabaseServer();

  const joinCode = generateJoinCode();

  const { data: game, error: gameError } = await sb
    .from("games")
    .insert({ join_code: joinCode })
    .select("id")
    .single();

  if (gameError || !game) throw new Error("Nepodařilo se vytvořit hru");

  const { data: questions, error: qError } = await sb
    .from("questions")
    .select("id")
    .order("id")
    .limit(5);

  if (qError || !questions?.length) throw new Error("Žádné otázky v databázi");

  const shuffled = questions.sort(() => Math.random() - 0.5).slice(0, 5);

  const gameQuestions = shuffled.map((q, i) => ({
    game_id: game.id,
    question_id: q.id,
    question_order: i,
  }));

  const { error: gqError } = await sb.from("game_questions").insert(gameQuestions);
  if (gqError) throw new Error("Nepodařilo se přiřadit otázky");

  return { gameId: game.id, joinCode };
}

export async function getGameByJoinCode(joinCode: string): Promise<Game | null> {
  const sb = getSupabaseServer();

  const { data } = await sb
    .from("games")
    .select("*")
    .eq("join_code", joinCode.toUpperCase())
    .single();

  return data as Game | null;
}

export async function getGame(gameId: string): Promise<Game | null> {
  const sb = getSupabaseServer();
  const { data } = await sb.from("games").select("*").eq("id", gameId).single();
  return data as Game | null;
}

export async function joinGame(
  joinCode: string,
  playerName: string
): Promise<{ playerId: string; gameId: string }> {
  const sb = getSupabaseServer();

  const { data: game } = await sb
    .from("games")
    .select("id, status")
    .eq("join_code", joinCode.toUpperCase())
    .single();

  if (!game) throw new Error("Hra nenalezena");
  if (game.status !== "lobby") throw new Error("Hra už začala");

  const { data: existing } = await sb
    .from("players")
    .select("id")
    .eq("game_id", game.id)
    .eq("name", playerName)
    .single();

  if (existing) {
    return { playerId: existing.id, gameId: game.id };
  }

  const { data: player, error } = await sb
    .from("players")
    .insert({ game_id: game.id, name: playerName })
    .select("id")
    .single();

  if (error || !player) throw new Error("Nepodařilo se připojit");

  return { playerId: player.id, gameId: game.id };
}

export async function getPlayers(gameId: string): Promise<Player[]> {
  const sb = getSupabaseServer();
  const { data } = await sb
    .from("players")
    .select("*")
    .eq("game_id", gameId)
    .order("created_at");
  return (data ?? []) as Player[];
}

export async function getGameQuestions(gameId: string): Promise<GameQuestionWithDetails[]> {
  const sb = getSupabaseServer();

  const { data } = await sb
    .from("game_questions")
    .select(`
      id,
      game_id,
      question_id,
      question_order,
      question:questions (
        id,
        category_id,
        text,
        time_limit_seconds,
        points,
        answer_options (
          id,
          question_id,
          text,
          is_correct,
          display_order
        )
      )
    `)
    .eq("game_id", gameId)
    .order("question_order");

  if (!data) return [];

  return data.map((row) => ({
    id: row.id,
    game_id: row.game_id,
    question_id: row.question_id,
    question_order: row.question_order,
    question: row.question as unknown as GameQuestionWithDetails["question"],
  }));
}

export async function startGame(gameId: string): Promise<void> {
  const sb = getSupabaseServer();

  const { error } = await sb
    .from("games")
    .update({
      status: "question",
      current_question_index: 0,
      question_started_at: new Date().toISOString(),
    })
    .eq("id", gameId)
    .eq("status", "lobby");

  if (error) throw new Error("Nepodařilo se spustit hru");
}

export async function submitAnswer(
  gameId: string,
  playerId: string,
  gameQuestionId: string,
  answerOptionId: string
): Promise<{ isCorrect: boolean }> {
  const sb = getSupabaseServer();

  const { data: option } = await sb
    .from("answer_options")
    .select("is_correct")
    .eq("id", answerOptionId)
    .single();

  if (!option) throw new Error("Neplatná odpověď");

  const { error } = await sb.from("player_answers").insert({
    game_id: gameId,
    player_id: playerId,
    game_question_id: gameQuestionId,
    answer_option_id: answerOptionId,
    is_correct: option.is_correct,
  });

  if (error) {
    if (error.code === "23505") throw new Error("Už jsi odpověděl/a");
    throw new Error("Nepodařilo se uložit odpověď");
  }

  return { isCorrect: option.is_correct };
}

export async function revealAnswer(gameId: string): Promise<void> {
  const sb = getSupabaseServer();

  const { error } = await sb
    .from("games")
    .update({ status: "reveal" })
    .eq("id", gameId)
    .eq("status", "question");

  if (error) throw new Error("Nepodařilo se zobrazit odpověď");
}

export async function nextQuestion(gameId: string): Promise<{ finished: boolean }> {
  const sb = getSupabaseServer();

  const { data: game } = await sb
    .from("games")
    .select("current_question_index")
    .eq("id", gameId)
    .single();

  if (!game) throw new Error("Hra nenalezena");

  const { count } = await sb
    .from("game_questions")
    .select("id", { count: "exact", head: true })
    .eq("game_id", gameId);

  const totalQuestions = count ?? 5;
  const nextIndex = game.current_question_index + 1;

  if (nextIndex >= totalQuestions) {
    await sb
      .from("games")
      .update({ status: "finished" })
      .eq("id", gameId);
    return { finished: true };
  }

  const { error } = await sb
    .from("games")
    .update({
      status: "question",
      current_question_index: nextIndex,
      question_started_at: new Date().toISOString(),
    })
    .eq("id", gameId);

  if (error) throw new Error("Nepodařilo se přejít na další otázku");

  return { finished: false };
}

export async function getLeaderboard(gameId: string): Promise<LeaderboardEntry[]> {
  const sb = getSupabaseServer();

  const { data: players } = await sb
    .from("players")
    .select("id, name")
    .eq("game_id", gameId);

  if (!players?.length) return [];

  const { data: answers } = await sb
    .from("player_answers")
    .select("player_id, is_correct")
    .eq("game_id", gameId);

  const scoreMap = new Map<string, number>();
  for (const p of players) {
    scoreMap.set(p.id, 0);
  }

  for (const a of answers ?? []) {
    if (a.is_correct) {
      scoreMap.set(a.player_id, (scoreMap.get(a.player_id) ?? 0) + 1);
    }
  }

  return players
    .map((p) => ({
      player_id: p.id,
      player_name: p.name,
      score: scoreMap.get(p.id) ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
}

export async function getAnswerCount(
  gameId: string,
  gameQuestionId: string
): Promise<number> {
  const sb = getSupabaseServer();

  const { count } = await sb
    .from("player_answers")
    .select("id", { count: "exact", head: true })
    .eq("game_id", gameId)
    .eq("game_question_id", gameQuestionId);

  return count ?? 0;
}
