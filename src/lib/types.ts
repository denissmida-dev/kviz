export interface Category {
  id: string;
  name: string;
}

export interface Question {
  id: string;
  category_id: string;
  text: string;
  time_limit_seconds: number;
  points: number;
}

export interface AnswerOption {
  id: string;
  question_id: string;
  text: string;
  is_correct: boolean;
  display_order: number;
}

export type GameStatus = "lobby" | "question" | "reveal" | "finished";

export interface Game {
  id: string;
  join_code: string;
  status: GameStatus;
  current_question_index: number;
  question_started_at: string | null;
  created_at: string;
}

export interface GameQuestion {
  id: string;
  game_id: string;
  question_id: string;
  question_order: number;
}

export interface Player {
  id: string;
  game_id: string;
  name: string;
  created_at: string;
}

export interface PlayerAnswer {
  id: string;
  game_id: string;
  player_id: string;
  game_question_id: string;
  answer_option_id: string;
  is_correct: boolean;
  answered_at: string;
}

export interface GameQuestionWithDetails extends GameQuestion {
  question: Question & {
    answer_options: AnswerOption[];
  };
}

export interface LeaderboardEntry {
  player_id: string;
  player_name: string;
  score: number;
}

export const ANSWER_COLORS = [
  { bg: "bg-red-500", hover: "hover:bg-red-600", text: "text-white" },
  { bg: "bg-blue-500", hover: "hover:bg-blue-600", text: "text-white" },
  { bg: "bg-amber-500", hover: "hover:bg-amber-600", text: "text-white" },
  { bg: "bg-emerald-500", hover: "hover:bg-emerald-600", text: "text-white" },
] as const;
