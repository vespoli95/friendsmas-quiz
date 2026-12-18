use crate::models::QuizPack;

pub fn default_quiz_pack() -> QuizPack {
    serde_json::from_str(include_str!("../../frontend/src/data/defaultQuizPack.json"))
        .expect("Bundled quiz pack must be valid")
}
