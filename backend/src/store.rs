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
                if let Ok(pack) = serde_json::from_str::<QuizPack>(&raw) {
                    if !pack.categories.is_empty() {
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
