use rand::seq::SliceRandom;
use rand::rng;

use crate::models::{
    ActiveQuestionView, BoardCellView, Category, CellStatus, GameConfig, GamePhase, GameStateView,
    HistoryEntry, PlayerState, Question, QuizPack, TurnRotationMode, WrongAnswerPenalty,
};

#[derive(Debug, Clone)]
struct BoardCellInternal {
    cell_id: String,
    category_id: String,
    category_name: String,
    category_icon: String,
    row_index: usize,
    points: i32,
    prompt: String,
    choices: [String; 4],
    correct_index: usize,
    explanation: Option<String>,
    status: CellStatus,
    answered_by_player_id: Option<String>,
    was_correct: Option<bool>,
}

#[derive(Debug, Clone)]
struct ActiveQuestionInternal {
    cell_index: usize,
    original_picker_index: usize,
    answering_player_id: String,
    resolved: bool,
    selected_index: Option<usize>,
    was_correct: Option<bool>,
    outcome_message: Option<String>,
    points_delta: Option<i32>,
}

pub struct GameEngine {
    phase: GamePhase,
    config: GameConfig,
    categories: Vec<Category>,
    board: Vec<BoardCellInternal>,
    players: Vec<PlayerState>,
    current_player_index: usize,
    active_question: Option<ActiveQuestionInternal>,
    history: Vec<HistoryEntry>,
}

impl GameEngine {
    pub fn new_lobby(pack: &QuizPack) -> Self {
        Self {
            phase: GamePhase::Lobby,
            config: GameConfig::default_for_pack(pack),
            categories: pack.categories.clone(),
            board: Vec::new(),
            players: Vec::new(),
            current_player_index: 0,
            active_question: None,
            history: Vec::new(),
        }
    }

    pub fn start_game(&mut self, pack: &QuizPack, mut config: GameConfig) -> Result<(), String> {
        if config.players.is_empty() {
            return Err("Add at least 1 player to start the game.".to_string());
        }
        if config.selected_category_ids.is_empty() {
            return Err("Select at least 1 category to build the board.".to_string());
        }
        if config.questions_per_category == 0 {
            config.questions_per_category = 1;
        }
        if config.points_per_question <= 0 {
            config.points_per_question = 100;
        }

        let active_categories: Vec<Category> = config
            .selected_category_ids
            .iter()
            .filter_map(|id| pack.categories.iter().find(|c| &c.id == id).cloned())
            .collect();

        if active_categories.is_empty() {
            return Err("None of the selected categories exist in the quiz pack.".to_string());
        }

        let mut rng = rng();
        let mut board = Vec::new();

        for cat in &active_categories {
            let mut cat_questions: Vec<Question> = pack
                .questions
                .iter()
                .filter(|q| q.category_id == cat.id)
                .cloned()
                .collect();

            if config.shuffle_questions {
                cat_questions.shuffle(&mut rng);
            }

            cat_questions.truncate(config.questions_per_category);

            for (row_index, q) in cat_questions.into_iter().enumerate() {
                let (choices, correct_index) = if config.shuffle_choices {
                    shuffle_question_choices(&q.choices, q.correct_index, &mut rng)
                } else {
                    (q.choices.clone(), q.correct_index.min(3))
                };

                let points = config.points_per_question;
                board.push(BoardCellInternal {
                    cell_id: format!("{}:{}", cat.id, row_index),
                    category_id: cat.id.clone(),
                    category_name: cat.name.clone(),
                    category_icon: cat.icon.clone(),
                    row_index,
                    points,
                    prompt: q.prompt,
                    choices,
                    correct_index,
                    explanation: q.explanation,
                    status: CellStatus::Available,
                    answered_by_player_id: None,
                    was_correct: None,
                });
            }
        }

        if board.is_empty() {
            return Err("Selected categories have no questions yet. Add questions in the Studio first.".to_string());
        }

        let players: Vec<PlayerState> = config
            .players
            .iter()
            .enumerate()
            .map(|(i, p)| {
                let clean_name = p.name.trim();
                PlayerState {
                    id: format!("player-{}", i + 1),
                    name: if clean_name.is_empty() {
                        format!("Player {}", i + 1)
                    } else {
                        clean_name.to_string()
                    },
                    avatar: if p.avatar.trim().is_empty() {
                        "🎄".to_string()
                    } else {
                        p.avatar.clone()
                    },
                    color: if p.color.trim().is_empty() {
                        "#B93848".to_string()
                    } else {
                        p.color.clone()
                    },
                    score: 0,
                    correct_count: 0,
                    wrong_count: 0,
                    current_streak: 0,
                    best_streak: 0,
                }
            })
            .collect();

        self.phase = GamePhase::Board;
        self.config = config;
        self.categories = active_categories;
        self.board = board;
        self.players = players;
        self.current_player_index = 0;
        self.active_question = None;
        self.history.clear();
        Ok(())
    }

    pub fn select_cell(&mut self, cell_id: &str) -> Result<(), String> {
        if self.phase != GamePhase::Board {
            return Err("Cannot select a question right now.".to_string());
        }

        let cell_index = self
            .board
            .iter()
            .position(|c| c.cell_id == cell_id)
            .ok_or_else(|| format!("Board cell '{cell_id}' not found."))?;

        if self.board[cell_index].status != CellStatus::Available {
            return Err("That question has already been played.".to_string());
        }

        let current_player_id = self
            .players
            .get(self.current_player_index)
            .ok_or_else(|| "No active player found.".to_string())?
            .id
            .clone();

        self.active_question = Some(ActiveQuestionInternal {
            cell_index,
            original_picker_index: self.current_player_index,
            answering_player_id: current_player_id,
            resolved: false,
            selected_index: None,
            was_correct: None,
            outcome_message: None,
            points_delta: None,
        });
        self.phase = GamePhase::Question;
        Ok(())
    }

    pub fn select_category(&mut self, category_id: &str) -> Result<(), String> {
        if self.phase != GamePhase::Board {
            return Err("Cannot select a question right now.".to_string());
        }
        if !self.categories.iter().any(|c| c.id == category_id) {
            return Err(format!("Category '{category_id}' not found."));
        }
        let cell_id = self
            .board
            .iter()
            .find(|c| c.category_id == category_id && c.status == CellStatus::Available)
            .map(|c| c.cell_id.clone())
            .ok_or_else(|| "No questions left in that category.".to_string())?;

        self.select_cell(&cell_id)
    }

    pub fn submit_answer(&mut self, choice_index: Option<usize>) -> Result<(), String> {
        if self.phase != GamePhase::Question {
            return Err("No active question to answer.".to_string());
        }

        let active = self
            .active_question
            .as_mut()
            .ok_or_else(|| "No active question state.".to_string())?;

        if active.resolved {
            return Err("This question is already resolved.".to_string());
        }

        if let Some(idx) = choice_index {
            if idx > 3 {
                return Err("Choice index must be between 0 and 3.".to_string());
            }
        }

        let cell = &mut self.board[active.cell_index];
        let player_idx = self
            .players
            .iter()
            .position(|p| p.id == active.answering_player_id)
            .ok_or_else(|| "Answering player not found.".to_string())?;

        let is_correct = choice_index == Some(cell.correct_index);
        let value_at_stake = cell.points;

        active.selected_index = choice_index;

        if is_correct {
            let player = &mut self.players[player_idx];
            player.score += value_at_stake;
            player.correct_count += 1;
            player.current_streak += 1;
            if player.current_streak > player.best_streak {
                player.best_streak = player.current_streak;
            }

            let player_name = player.name.clone();
            let player_id = player.id.clone();

            cell.status = CellStatus::Answered;
            cell.answered_by_player_id = Some(player_id);
            cell.was_correct = Some(true);

            active.resolved = true;
            active.was_correct = Some(true);
            active.points_delta = Some(value_at_stake);
            active.outcome_message = Some(format!("{player_name} nailed it for +{value_at_stake} pts!"));

            self.history.push(HistoryEntry {
                cell_id: cell.cell_id.clone(),
                category_name: cell.category_name.clone(),
                points: value_at_stake,
                player_name,
                was_correct: true,
                points_delta: value_at_stake,
            });

            // Update next turn according to rotation mode
            self.current_player_index = match self.config.turn_rotation {
                TurnRotationMode::AlwaysNext => {
                    (active.original_picker_index + 1) % self.players.len()
                }
                TurnRotationMode::WinnerKeepsTurn => player_idx,
            };
        } else {
            let penalty = match self.config.wrong_penalty {
                WrongAnswerPenalty::None => 0,
                WrongAnswerPenalty::Half => -((value_at_stake as f32 * 0.5).round() as i32),
                WrongAnswerPenalty::Full => -value_at_stake,
            };

            let player = &mut self.players[player_idx];
            player.score += penalty;
            player.wrong_count += 1;
            player.current_streak = 0;
            let player_name = player.name.clone();

            self.history.push(HistoryEntry {
                cell_id: cell.cell_id.clone(),
                category_name: cell.category_name.clone(),
                points: value_at_stake,
                player_name: player_name.clone(),
                was_correct: false,
                points_delta: penalty,
            });

            cell.status = CellStatus::Answered;
            cell.answered_by_player_id = None;
            cell.was_correct = Some(false);

            active.resolved = true;
            active.was_correct = Some(false);
            active.points_delta = Some(penalty);
            active.outcome_message = Some(if choice_index.is_none() {
                format!("Time's up for {player_name}!")
            } else if penalty < 0 {
                format!("{player_name} missed ({penalty} pts).")
            } else {
                format!("{player_name} missed! Better luck next round.")
            });

            self.current_player_index = (active.original_picker_index + 1) % self.players.len();
        }

        Ok(())
    }

    pub fn continue_after_question(&mut self) -> Result<(), String> {
        if self.phase != GamePhase::Question {
            return Err("No active question to close.".to_string());
        }
        let active = self
            .active_question
            .as_ref()
            .ok_or_else(|| "No active question.".to_string())?;

        if !active.resolved {
            return Err("Resolve the current question before continuing.".to_string());
        }

        self.active_question = None;
        let all_done = self.board.iter().all(|c| c.status == CellStatus::Answered);
        self.phase = if all_done {
            GamePhase::Finished
        } else {
            GamePhase::Board
        };
        Ok(())
    }

    pub fn adjust_score(&mut self, player_id: &str, delta: i32) -> Result<(), String> {
        let player = self
            .players
            .iter_mut()
            .find(|p| p.id == player_id)
            .ok_or_else(|| "Player not found.".to_string())?;
        player.score += delta;
        Ok(())
    }

    pub fn set_turn(&mut self, player_index: usize) -> Result<(), String> {
        if player_index >= self.players.len() {
            return Err("Player index out of range.".to_string());
        }
        self.current_player_index = player_index;
        Ok(())
    }

    pub fn finish_early(&mut self) {
        self.active_question = None;
        if !self.players.is_empty() {
            self.phase = GamePhase::Finished;
        }
    }

    pub fn reset_to_lobby(&mut self, pack: &QuizPack) {
        // Preserve player names/rules where valid, sync categories from pack
        let mut next_config = self.config.clone();
        next_config
            .selected_category_ids
            .retain(|id| pack.categories.iter().any(|c| &c.id == id));
        if next_config.selected_category_ids.is_empty() {
            next_config.selected_category_ids =
                pack.categories.iter().map(|c| c.id.clone()).collect();
        }
        self.phase = GamePhase::Lobby;
        self.config = next_config;
        self.categories = pack.categories.clone();
        self.board.clear();
        self.active_question = None;
        self.history.clear();
    }

    pub fn sync_lobby_categories(&mut self, pack: &QuizPack) {
        if self.phase == GamePhase::Lobby {
            self.categories = pack.categories.clone();
            self.config
                .selected_category_ids
                .retain(|id| pack.categories.iter().any(|c| &c.id == id));
            if self.config.selected_category_ids.is_empty() {
                self.config.selected_category_ids =
                    pack.categories.iter().map(|c| c.id.clone()).collect();
            }
        }
    }

    pub fn view(&self) -> GameStateView {
        let board = self
            .board
            .iter()
            .map(|c| BoardCellView {
                cell_id: c.cell_id.clone(),
                category_id: c.category_id.clone(),
                row_index: c.row_index,
                points: c.points,
                status: c.status,
                answered_by_player_id: c.answered_by_player_id.clone(),
                was_correct: c.was_correct,
            })
            .collect::<Vec<_>>();

        let answered_cells = self
            .board
            .iter()
            .filter(|c| c.status == CellStatus::Answered)
            .count();

        let active_question = self.active_question.as_ref().map(|aq| {
            let cell = &self.board[aq.cell_index];
            ActiveQuestionView {
                cell_id: cell.cell_id.clone(),
                category_id: cell.category_id.clone(),
                category_name: cell.category_name.clone(),
                category_icon: cell.category_icon.clone(),
                points: cell.points,
                prompt: cell.prompt.clone(),
                choices: cell.choices.clone(),
                answering_player_id: aq.answering_player_id.clone(),
                resolved: aq.resolved,
                correct_index: if aq.resolved {
                    Some(cell.correct_index)
                } else {
                    None
                },
                selected_index: aq.selected_index,
                was_correct: aq.was_correct,
                explanation: if aq.resolved {
                    cell.explanation.clone()
                } else {
                    None
                },
                outcome_message: aq.outcome_message.clone(),
                points_delta: aq.points_delta,
            }
        });

        GameStateView {
            phase: self.phase,
            config: self.config.clone(),
            categories: self.categories.clone(),
            board,
            players: self.players.clone(),
            current_player_index: self.current_player_index,
            active_question,
            total_cells: self.board.len(),
            answered_cells,
            history: self.history.clone(),
        }
    }
}

fn shuffle_question_choices<R: rand::Rng + ?Sized>(
    choices: &[String; 4],
    correct_index: usize,
    rng: &mut R,
) -> ([String; 4], usize) {
    let mut indices = [0usize, 1, 2, 3];
    indices.shuffle(rng);
    let new_choices = [
        choices[indices[0]].clone(),
        choices[indices[1]].clone(),
        choices[indices[2]].clone(),
        choices[indices[3]].clone(),
    ];
    let new_correct = indices
        .iter()
        .position(|&orig| orig == correct_index.min(3))
        .unwrap_or(0);
    (new_choices, new_correct)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::default_data::default_quiz_pack;

    #[test]
    fn builds_board_with_configurable_categories_and_flat_points() {
        let pack = default_quiz_pack();
        let mut engine = GameEngine::new_lobby(&pack);
        let mut config = GameConfig::default_for_pack(&pack);
        config.selected_category_ids = vec!["padel".to_string(), "lotr".to_string()];
        config.questions_per_category = 3;
        config.points_per_question = 150;
        config.shuffle_questions = false;
        config.shuffle_choices = false;

        engine.start_game(&pack, config).expect("should start game");
        let view = engine.view();
        assert_eq!(view.phase, GamePhase::Board);
        assert_eq!(view.categories.len(), 2);
        assert_eq!(view.board.len(), 6);
        assert!(view.board.iter().all(|c| c.points == 150));
    }

    #[test]
    fn handles_correct_and_wrong_answer_flow() {
        let pack = default_quiz_pack();
        let mut engine = GameEngine::new_lobby(&pack);
        let mut config = GameConfig::default_for_pack(&pack);
        config.selected_category_ids = vec!["padel".to_string(), "lotr".to_string()];
        config.questions_per_category = 2;
        config.shuffle_questions = false;
        config.shuffle_choices = false;
        config.wrong_penalty = WrongAnswerPenalty::None;

        engine.start_game(&pack, config).unwrap();

        // Player 1 selects padel deck -> draws padel-1 (correct_index = 0)
        engine.select_category("padel").unwrap();
        let v = engine.view();
        assert!(v.active_question.as_ref().unwrap().correct_index.is_none());

        // Player 1 answers wrong (index 1) -> resolves immediately and rotates turn to Player 2
        engine.submit_answer(Some(1)).unwrap();
        let v = engine.view();
        let aq = v.active_question.as_ref().unwrap();
        assert!(aq.resolved);
        assert_eq!(aq.was_correct, Some(false));
        assert_eq!(aq.correct_index, Some(0));
        assert_eq!(v.current_player_index, 1);

        // Continue back to board
        engine.continue_after_question().unwrap();
        assert_eq!(engine.view().phase, GamePhase::Board);
        assert_eq!(engine.view().answered_cells, 1);

        // Player 2 draws the 2nd padel card (padel-2, correct_index = 1) and answers right
        engine.select_category("padel").unwrap();
        engine.submit_answer(Some(1)).unwrap();
        let v = engine.view();
        let aq = v.active_question.as_ref().unwrap();
        assert!(aq.resolved);
        assert_eq!(aq.was_correct, Some(true));
        assert_eq!(v.players[1].score, 100);
        assert_eq!(v.players[1].correct_count, 1);
        assert_eq!(v.players[1].current_streak, 1);
        engine.continue_after_question().unwrap();

        // Now padel deck is empty even though lotr remains
        let err = engine.select_category("padel").unwrap_err();
        assert_eq!(err, "No questions left in that category.");
    }

    #[test]
    fn finishes_game_when_last_cell_is_resolved() {
        let pack = default_quiz_pack();
        let mut engine = GameEngine::new_lobby(&pack);
        let mut config = GameConfig::default_for_pack(&pack);
        config.selected_category_ids = vec!["mtg".to_string()];
        config.questions_per_category = 1;
        config.shuffle_questions = false;
        config.shuffle_choices = false;

        engine.start_game(&pack, config).unwrap();
        engine.select_category("mtg").unwrap();
        engine.submit_answer(Some(0)).unwrap();
        engine.continue_after_question().unwrap();
        assert_eq!(engine.view().phase, GamePhase::Finished);
    }
}
