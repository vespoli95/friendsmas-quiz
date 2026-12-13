export interface Category {
  id: string;
  name: string;
  icon: string;
  tagline: string;
}

export interface Question {
  id: string;
  category_id: string;
  prompt: string;
  choices: [string, string, string, string];
  correct_index: number;
  difficulty: number;
  explanation?: string | null;
}

export interface QuizPack {
  title: string;
  subtitle: string;
  categories: Category[];
  questions: Question[];
}

export interface PublicPackSummary {
  title: string;
  subtitle: string;
  categories: Category[];
  question_counts: Record<string, number>;
}

export interface HostAuthStatus {
  configured: boolean;
  authenticated: boolean;
  managed_by_env: boolean;
  gate_all: boolean;
  mode: 'backend' | 'browser';
}

export interface AuthTokenResponse {
  token: string;
  status: HostAuthStatus;
}

export type WrongAnswerPenalty = 'none' | 'half' | 'full';
export type TurnRotationMode = 'always_next' | 'winner_keeps_turn';
export type GamePhase = 'lobby' | 'board' | 'question' | 'finished';
export type CellStatus = 'available' | 'answered';

export interface PlayerSetup {
  name: string;
  avatar: string;
  color: string;
}

export interface GameConfig {
  selected_category_ids: string[];
  questions_per_category: number;
  point_values: number[];
  players: PlayerSetup[];
  timer_seconds: number | null;
  wrong_penalty: WrongAnswerPenalty;
  turn_rotation: TurnRotationMode;
  allow_steal: boolean;
  steal_points_fraction: number;
  shuffle_questions: boolean;
  shuffle_choices: boolean;
}

export interface PlayerState {
  id: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  correct_count: number;
  wrong_count: number;
  steals_count: number;
  current_streak: number;
  best_streak: number;
}

export interface BoardCellView {
  cell_id: string;
  category_id: string;
  row_index: number;
  points: number;
  status: CellStatus;
  answered_by_player_id: string | null;
  was_correct: boolean | null;
}

export interface ActiveQuestionView {
  cell_id: string;
  category_id: string;
  category_name: string;
  category_icon: string;
  points: number;
  steal_points: number;
  prompt: string;
  choices: [string, string, string, string];
  answering_player_id: string;
  is_steal_phase: boolean;
  awaiting_steal_pick: boolean;
  eliminated_choices: number[];
  attempted_player_ids: string[];
  resolved: boolean;
  correct_index: number | null;
  selected_index: number | null;
  was_correct: boolean | null;
  explanation: string | null;
  outcome_message: string | null;
  points_delta: number | null;
}

export interface HistoryEntry {
  cell_id: string;
  category_name: string;
  points: number;
  player_name: string;
  was_correct: boolean;
  was_steal: boolean;
  points_delta: number;
}

export interface GameStateView {
  phase: GamePhase;
  config: GameConfig;
  categories: Category[];
  board: BoardCellView[];
  players: PlayerState[];
  current_player_index: number;
  active_question: ActiveQuestionView | null;
  total_cells: number;
  answered_cells: number;
  history: HistoryEntry[];
}
