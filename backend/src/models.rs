use std::collections::HashMap;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Category {
    pub id: String,
    pub name: String,
    pub icon: String,
    pub tagline: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Question {
    pub id: String,
    pub category_id: String,
    pub prompt: String,
    pub choices: [String; 4],
    pub correct_index: usize,
    /// Difficulty tier 1 (easiest) to 5 (hardest)
    pub difficulty: u8,
    #[serde(default)]
    pub explanation: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuizPack {
    pub title: String,
    pub subtitle: String,
    pub categories: Vec<Category>,
    pub questions: Vec<Question>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PublicPackSummary {
    pub title: String,
    pub subtitle: String,
    pub categories: Vec<Category>,
    pub question_counts: HashMap<String, usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HostAuthStatus {
    pub configured: bool,
    pub authenticated: bool,
    pub managed_by_env: bool,
    pub gate_all: bool,
    pub mode: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuthTokenResponse {
    pub token: String,
    pub status: HostAuthStatus,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum WrongAnswerPenalty {
    None,
    Half,
    Full,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum TurnRotationMode {
    AlwaysNext,
    WinnerKeepsTurn,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlayerSetup {
    pub name: String,
    pub avatar: String,
    pub color: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GameConfig {
    pub selected_category_ids: Vec<String>,
    pub questions_per_category: usize,
    pub point_values: Vec<i32>,
    pub players: Vec<PlayerSetup>,
    pub timer_seconds: Option<u32>,
    pub wrong_penalty: WrongAnswerPenalty,
    pub turn_rotation: TurnRotationMode,
    pub allow_steal: bool,
    pub steal_points_fraction: f32,
    pub shuffle_questions: bool,
    pub shuffle_choices: bool,
}

impl GameConfig {
    pub fn default_for_pack(pack: &QuizPack) -> Self {
        Self {
            selected_category_ids: pack.categories.iter().map(|c| c.id.clone()).collect(),
            questions_per_category: 5,
            point_values: vec![100, 200, 300, 400, 500],
            players: vec![
                PlayerSetup {
                    name: "Player 1".to_string(),
                    avatar: "🎅".to_string(),
                    color: "#B93848".to_string(),
                },
                PlayerSetup {
                    name: "Player 2".to_string(),
                    avatar: "🦌".to_string(),
                    color: "#2D6A4F".to_string(),
                },
                PlayerSetup {
                    name: "Player 3".to_string(),
                    avatar: "⛄".to_string(),
                    color: "#B6862C".to_string(),
                },
                PlayerSetup {
                    name: "Player 4".to_string(),
                    avatar: "🎁".to_string(),
                    color: "#3A6B8C".to_string(),
                },
            ],
            timer_seconds: Some(30),
            wrong_penalty: WrongAnswerPenalty::None,
            turn_rotation: TurnRotationMode::AlwaysNext,
            allow_steal: true,
            steal_points_fraction: 0.5,
            shuffle_questions: true,
            shuffle_choices: true,
        }
    }

    pub fn points_for_row(&self, row_index: usize) -> i32 {
        if let Some(&val) = self.point_values.get(row_index) {
            val
        } else if let Some(&last) = self.point_values.last() {
            let step = if self.point_values.len() >= 2 {
                (last - self.point_values[self.point_values.len() - 2]).max(50)
            } else {
                100
            };
            last + step * ((row_index + 1 - self.point_values.len()) as i32)
        } else {
            ((row_index + 1) as i32) * 100
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlayerState {
    pub id: String,
    pub name: String,
    pub avatar: String,
    pub color: String,
    pub score: i32,
    pub correct_count: usize,
    pub wrong_count: usize,
    pub steals_count: usize,
    pub current_streak: usize,
    pub best_streak: usize,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum CellStatus {
    Available,
    Answered,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BoardCellView {
    pub cell_id: String,
    pub category_id: String,
    pub row_index: usize,
    pub points: i32,
    pub status: CellStatus,
    pub answered_by_player_id: Option<String>,
    pub was_correct: Option<bool>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum GamePhase {
    Lobby,
    Board,
    Question,
    Finished,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActiveQuestionView {
    pub cell_id: String,
    pub category_id: String,
    pub category_name: String,
    pub category_icon: String,
    pub points: i32,
    pub steal_points: i32,
    pub prompt: String,
    pub choices: [String; 4],
    pub answering_player_id: String,
    pub is_steal_phase: bool,
    pub awaiting_steal_pick: bool,
    pub eliminated_choices: Vec<usize>,
    pub attempted_player_ids: Vec<String>,
    pub resolved: bool,
    pub correct_index: Option<usize>,
    pub selected_index: Option<usize>,
    pub was_correct: Option<bool>,
    pub explanation: Option<String>,
    pub outcome_message: Option<String>,
    pub points_delta: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HistoryEntry {
    pub cell_id: String,
    pub category_name: String,
    pub points: i32,
    pub player_name: String,
    pub was_correct: bool,
    pub was_steal: bool,
    pub points_delta: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GameStateView {
    pub phase: GamePhase,
    pub config: GameConfig,
    pub categories: Vec<Category>,
    pub board: Vec<BoardCellView>,
    pub players: Vec<PlayerState>,
    pub current_player_index: usize,
    pub active_question: Option<ActiveQuestionView>,
    pub total_cells: usize,
    pub answered_cells: usize,
    pub history: Vec<HistoryEntry>,
}

// --- API Request Payloads ---

#[derive(Debug, Deserialize)]
pub struct CreateCategoryRequest {
    pub name: String,
    pub icon: String,
    pub tagline: String,
}

#[derive(Debug, Deserialize)]
pub struct UpdateCategoryRequest {
    pub name: String,
    pub icon: String,
    pub tagline: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateQuestionRequest {
    pub category_id: String,
    pub prompt: String,
    pub choices: [String; 4],
    pub correct_index: usize,
    pub difficulty: u8,
    pub explanation: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateQuestionRequest {
    pub category_id: String,
    pub prompt: String,
    pub choices: [String; 4],
    pub correct_index: usize,
    pub difficulty: u8,
    pub explanation: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct SelectCellRequest {
    pub cell_id: String,
}

#[derive(Debug, Deserialize)]
pub struct SubmitAnswerRequest {
    /// None indicates timer expired without selection
    pub choice_index: Option<usize>,
}

#[derive(Debug, Deserialize)]
pub struct PickStealerRequest {
    pub player_id: String,
}

#[derive(Debug, Deserialize)]
pub struct AdjustScoreRequest {
    pub player_id: String,
    pub delta: i32,
}

#[derive(Debug, Deserialize)]
pub struct SetTurnRequest {
    pub player_index: usize,
}

#[derive(Debug, Deserialize)]
pub struct PasscodeRequest {
    pub passcode: String,
}

#[derive(Debug, Deserialize)]
pub struct ChangePasscodeRequest {
    pub new_passcode: String,
}

#[derive(Debug, Deserialize)]
pub struct SetGateAllRequest {
    pub gate_all: bool,
}
