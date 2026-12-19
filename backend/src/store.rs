use std::fs;
use std::path::{Path, PathBuf};

use crate::default_data::default_quiz_pack;
use crate::models::QuizPack;

pub struct PackStore {
    path: PathBuf,
}

impl PackStore {
    pub fn new(path: impl Into<PathBuf>) -> Self {
        Self { path: path.into() }
    }

    pub fn load_or_seed(&self) -> QuizPack {
        if self.path.exists() {
            if let Ok(raw) = fs::read_to_string(&self.path) {
                if let Ok(mut pack) = serde_json::from_str::<QuizPack>(&raw) {
                    if !pack.categories.is_empty() {
                        if add_history_to_legacy_pack(&mut pack) {
                            let _ = self.save(&pack);
                        }
                        return pack;
                    }
                }
            }
        }
        let pack = default_quiz_pack();
        let _ = self.save(&pack);
        pack
    }

    pub fn save(&self, pack: &QuizPack) -> Result<(), String> {
        if let Some(parent) = Path::new(&self.path).parent() {
            fs::create_dir_all(parent).map_err(|e| format!("Failed to create data dir: {e}"))?;
        }
        let serialized = serde_json::to_string_pretty(pack)
            .map_err(|e| format!("Failed to serialize quiz pack: {e}"))?;
        fs::write(&self.path, serialized).map_err(|e| format!("Failed to write quiz pack: {e}"))?;
        Ok(())
    }

    pub fn reset(&self) -> Result<QuizPack, String> {
        let pack = default_quiz_pack();
        self.save(&pack)?;
        Ok(pack)
    }
}

fn add_history_to_legacy_pack(pack: &mut QuizPack) -> bool {
    let has_category = |id: &str| pack.categories.iter().any(|c| c.id == id);
    if pack.subtitle != "Five realms, four choices, one holiday champion"
        || has_category("history")
        || !["padel", "lol", "mtg", "lotr", "friends-lore"]
            .into_iter()
            .all(has_category)
    {
        return false;
    }

    let defaults = default_quiz_pack();
    let Some(history) = defaults.categories.into_iter().find(|c| c.id == "history") else {
        return false;
    };
    let questions: Vec<_> = defaults.questions.into_iter()
        .filter(|q| q.category_id == history.id)
        .collect();
    if questions.iter().any(|new| pack.questions.iter().any(|q| q.id == new.id)) {
        return false;
    }

    pack.categories.push(history);
    pack.questions.extend(questions);
    pack.subtitle = defaults.subtitle;
    true
}
