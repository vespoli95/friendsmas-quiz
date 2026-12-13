mod auth;
mod default_data;
mod game;
mod models;
mod store;

use std::collections::HashMap;
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post, put};
use axum::{Json, Router};
use serde_json::json;
use tower_http::cors::{Any, CorsLayer};
use uuid::Uuid;

use crate::auth::HostAuth;
use crate::game::GameEngine;
use crate::models::{
    AdjustScoreRequest, AuthTokenResponse, Category, ChangePasscodeRequest, CreateCategoryRequest,
    CreateQuestionRequest, GameConfig, GameStateView, HostAuthStatus, PasscodeRequest,
    PickStealerRequest, PublicPackSummary, Question, QuizPack, SelectCellRequest,
    SetGateAllRequest, SetTurnRequest, SubmitAnswerRequest, UpdateCategoryRequest,
    UpdateQuestionRequest,
};
use crate::store::PackStore;

struct AppInner {
    pack: QuizPack,
    engine: GameEngine,
    store: PackStore,
    auth: HostAuth,
}

impl AppInner {
    fn sync_lobby(&mut self) {
        self.engine.sync_lobby_categories(&self.pack);
    }
}

#[derive(Clone)]
struct AppState {
    inner: Arc<Mutex<AppInner>>,
}

struct ApiError(StatusCode, String);

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        (self.0, Json(json!({ "error": self.1 }))).into_response()
    }
}

fn bad_request(msg: impl Into<String>) -> ApiError {
    ApiError(StatusCode::BAD_REQUEST, msg.into())
}

fn unauthorized(msg: impl Into<String>) -> ApiError {
    ApiError(StatusCode::UNAUTHORIZED, msg.into())
}

fn not_found(msg: impl Into<String>) -> ApiError {
    ApiError(StatusCode::NOT_FOUND, msg.into())
}

fn server_error(msg: impl Into<String>) -> ApiError {
    ApiError(StatusCode::INTERNAL_SERVER_ERROR, msg.into())
}

fn extract_token(headers: &HeaderMap) -> Option<&str> {
    headers
        .get("x-host-token")
        .and_then(|v| v.to_str().ok())
}

fn require_host(inner: &AppInner, headers: &HeaderMap) -> Result<(), ApiError> {
    if inner.auth.is_configured() && !inner.auth.is_valid_token(extract_token(headers)) {
        return Err(unauthorized("Host sign-in required."));
    }
    Ok(())
}

fn require_if_gated(inner: &AppInner, headers: &HeaderMap) -> Result<(), ApiError> {
    if inner.auth.is_configured() && inner.auth.gate_all() {
        return require_host(inner, headers);
    }
    Ok(())
}

fn build_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    Router::new()
        .route("/api/health", get(health))
        // Host Auth Endpoints
        .route("/api/auth/status", get(auth_status))
        .route("/api/auth/setup", post(auth_setup))
        .route("/api/auth/login", post(auth_login))
        .route("/api/auth/logout", post(auth_logout))
        .route("/api/auth/change-passcode", post(auth_change_passcode))
        .route("/api/auth/gate-all", post(auth_set_gate_all))
        // Quiz Pack & Studio CRUD
        .route("/api/pack/public", get(get_public_pack))
        .route("/api/pack", get(get_pack).put(replace_pack))
        .route("/api/pack/reset", post(reset_pack))
        .route("/api/categories", post(create_category))
        .route(
            "/api/categories/{id}",
            put(update_category).delete(delete_category),
        )
        .route("/api/questions", post(create_question))
        .route(
            "/api/questions/{id}",
            put(update_question).delete(delete_question),
        )
        // Game Session Endpoints
        .route("/api/game", get(get_game))
        .route("/api/game/start", post(start_game))
        .route("/api/game/select", post(select_cell))
        .route("/api/game/answer", post(submit_answer))
        .route("/api/game/steal/pick", post(pick_stealer))
        .route("/api/game/steal/skip", post(skip_steal))
        .route("/api/game/continue", post(continue_game))
        .route("/api/game/adjust-score", post(adjust_score))
        .route("/api/game/set-turn", post(set_turn))
        .route("/api/game/finish", post(finish_game))
        .route("/api/game/reset", post(reset_game))
        .layer(cors)
        .with_state(state)
}

async fn health() -> Json<serde_json::Value> {
    Json(json!({ "status": "ok", "service": "friendsmas-quiz-backend" }))
}

// --- Auth Handlers ---

async fn auth_status(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<HostAuthStatus>, ApiError> {
    let guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    Ok(Json(guard.auth.status(extract_token(&headers))))
}

async fn auth_setup(
    State(state): State<AppState>,
    Json(req): Json<PasscodeRequest>,
) -> Result<Json<AuthTokenResponse>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    let token = guard.auth.setup(&req.passcode).map_err(bad_request)?;
    let status = guard.auth.status(Some(&token));
    Ok(Json(AuthTokenResponse { token, status }))
}

async fn auth_login(
    State(state): State<AppState>,
    Json(req): Json<PasscodeRequest>,
) -> Result<Json<AuthTokenResponse>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    let token = guard.auth.login(&req.passcode).map_err(unauthorized)?;
    let status = guard.auth.status(Some(&token));
    Ok(Json(AuthTokenResponse { token, status }))
}

async fn auth_logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<HostAuthStatus>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    let tok = extract_token(&headers).map(|s| s.to_string());
    guard.auth.logout(tok.as_deref());
    Ok(Json(guard.auth.status(None)))
}

async fn auth_change_passcode(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<ChangePasscodeRequest>,
) -> Result<Json<AuthTokenResponse>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    let token = guard
        .auth
        .change_passcode(&req.new_passcode)
        .map_err(bad_request)?;
    let status = guard.auth.status(Some(&token));
    Ok(Json(AuthTokenResponse { token, status }))
}

async fn auth_set_gate_all(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<SetGateAllRequest>,
) -> Result<Json<HostAuthStatus>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    guard.auth.set_gate_all(req.gate_all).map_err(server_error)?;
    Ok(Json(guard.auth.status(extract_token(&headers))))
}

// --- Pack & Studio Handlers ---

async fn get_public_pack(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<PublicPackSummary>, ApiError> {
    let guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_if_gated(&guard, &headers)?;
    let mut question_counts: HashMap<String, usize> = HashMap::new();
    for c in &guard.pack.categories {
        question_counts.insert(c.id.clone(), 0);
    }
    for q in &guard.pack.questions {
        *question_counts.entry(q.category_id.clone()).or_insert(0) += 1;
    }
    Ok(Json(PublicPackSummary {
        title: guard.pack.title.clone(),
        subtitle: guard.pack.subtitle.clone(),
        categories: guard.pack.categories.clone(),
        question_counts,
    }))
}

async fn get_pack(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<QuizPack>, ApiError> {
    let guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    Ok(Json(guard.pack.clone()))
}

async fn replace_pack(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(pack): Json<QuizPack>,
) -> Result<Json<QuizPack>, ApiError> {
    if pack.categories.is_empty() {
        return Err(bad_request("Quiz pack must include at least one category."));
    }
    for q in &pack.questions {
        if q.correct_index > 3 {
            return Err(bad_request(format!(
                "Question '{}' has invalid correct_index {}.",
                q.id, q.correct_index
            )));
        }
    }

    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    guard.store.save(&pack).map_err(server_error)?;
    guard.pack = pack.clone();
    guard.sync_lobby();
    Ok(Json(pack))
}

async fn reset_pack(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<QuizPack>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    let pack = guard.store.reset().map_err(server_error)?;
    guard.pack = pack.clone();
    guard.sync_lobby();
    Ok(Json(pack))
}

async fn create_category(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CreateCategoryRequest>,
) -> Result<Json<Category>, ApiError> {
    let name = req.name.trim();
    if name.is_empty() {
        return Err(bad_request("Category name cannot be empty."));
    }

    let slug_base: String = name
        .to_lowercase()
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
        .collect::<String>()
        .trim_matches('-')
        .to_string();

    let id = format!(
        "{}-{}",
        if slug_base.is_empty() {
            "cat"
        } else {
            &slug_base
        },
        &Uuid::new_v4().to_string()[..6]
    );

    let category = Category {
        id,
        name: name.to_string(),
        icon: if req.icon.trim().is_empty() {
            "✨".to_string()
        } else {
            req.icon.trim().to_string()
        },
        tagline: req.tagline.trim().to_string(),
    };

    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    guard.pack.categories.push(category.clone());
    guard.store.save(&guard.pack).map_err(server_error)?;
    guard.sync_lobby();
    Ok(Json(category))
}

async fn update_category(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(req): Json<UpdateCategoryRequest>,
) -> Result<Json<Category>, ApiError> {
    let name = req.name.trim();
    if name.is_empty() {
        return Err(bad_request("Category name cannot be empty."));
    }

    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    let updated = {
        let cat = guard
            .pack
            .categories
            .iter_mut()
            .find(|c| c.id == id)
            .ok_or_else(|| not_found("Category not found."))?;

        cat.name = name.to_string();
        cat.icon = if req.icon.trim().is_empty() {
            "✨".to_string()
        } else {
            req.icon.trim().to_string()
        };
        cat.tagline = req.tagline.trim().to_string();
        cat.clone()
    };

    guard.store.save(&guard.pack).map_err(server_error)?;
    guard.sync_lobby();
    Ok(Json(updated))
}

async fn delete_category(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<QuizPack>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    if guard.pack.categories.len() <= 1 {
        return Err(bad_request("You must keep at least one category."));
    }
    let before = guard.pack.categories.len();
    guard.pack.categories.retain(|c| c.id != id);
    if guard.pack.categories.len() == before {
        return Err(not_found("Category not found."));
    }
    guard.pack.questions.retain(|q| q.category_id != id);
    guard.store.save(&guard.pack).map_err(server_error)?;
    guard.sync_lobby();
    Ok(Json(guard.pack.clone()))
}

async fn create_question(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CreateQuestionRequest>,
) -> Result<Json<Question>, ApiError> {
    validate_question_fields(&req.prompt, &req.choices, req.correct_index)?;

    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    if !guard
        .pack
        .categories
        .iter()
        .any(|c| c.id == req.category_id)
    {
        return Err(bad_request("Target category does not exist."));
    }

    let question = Question {
        id: format!("q-{}", &Uuid::new_v4().to_string()[..8]),
        category_id: req.category_id,
        prompt: req.prompt.trim().to_string(),
        choices: [
            req.choices[0].trim().to_string(),
            req.choices[1].trim().to_string(),
            req.choices[2].trim().to_string(),
            req.choices[3].trim().to_string(),
        ],
        correct_index: req.correct_index,
        difficulty: req.difficulty.clamp(1, 5),
        explanation: req
            .explanation
            .map(|e| e.trim().to_string())
            .filter(|e| !e.is_empty()),
    };

    guard.pack.questions.push(question.clone());
    guard.store.save(&guard.pack).map_err(server_error)?;
    Ok(Json(question))
}

async fn update_question(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(req): Json<UpdateQuestionRequest>,
) -> Result<Json<Question>, ApiError> {
    validate_question_fields(&req.prompt, &req.choices, req.correct_index)?;

    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    if !guard
        .pack
        .categories
        .iter()
        .any(|c| c.id == req.category_id)
    {
        return Err(bad_request("Target category does not exist."));
    }

    let updated = {
        let q = guard
            .pack
            .questions
            .iter_mut()
            .find(|q| q.id == id)
            .ok_or_else(|| not_found("Question not found."))?;

        q.category_id = req.category_id;
        q.prompt = req.prompt.trim().to_string();
        q.choices = [
            req.choices[0].trim().to_string(),
            req.choices[1].trim().to_string(),
            req.choices[2].trim().to_string(),
            req.choices[3].trim().to_string(),
        ];
        q.correct_index = req.correct_index;
        q.difficulty = req.difficulty.clamp(1, 5);
        q.explanation = req
            .explanation
            .map(|e| e.trim().to_string())
            .filter(|e| !e.is_empty());
        q.clone()
    };

    guard.store.save(&guard.pack).map_err(server_error)?;
    Ok(Json(updated))
}

async fn delete_question(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<QuizPack>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    let before = guard.pack.questions.len();
    guard.pack.questions.retain(|q| q.id != id);
    if guard.pack.questions.len() == before {
        return Err(not_found("Question not found."));
    }
    guard.store.save(&guard.pack).map_err(server_error)?;
    Ok(Json(guard.pack.clone()))
}

fn validate_question_fields(
    prompt: &str,
    choices: &[String; 4],
    correct_index: usize,
) -> Result<(), ApiError> {
    if prompt.trim().is_empty() {
        return Err(bad_request("Question prompt cannot be empty."));
    }
    if choices.iter().any(|c| c.trim().is_empty()) {
        return Err(bad_request("All 4 answer choices must be filled in."));
    }
    if correct_index > 3 {
        return Err(bad_request("Correct choice index must be 0, 1, 2, or 3."));
    }
    Ok(())
}

// --- Game Endpoints ---

async fn get_game(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<GameStateView>, ApiError> {
    let guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_if_gated(&guard, &headers)?;
    Ok(Json(guard.engine.view()))
}

async fn start_game(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(config): Json<GameConfig>,
) -> Result<Json<GameStateView>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_if_gated(&guard, &headers)?;
    let pack_snapshot = guard.pack.clone();
    guard
        .engine
        .start_game(&pack_snapshot, config)
        .map_err(bad_request)?;
    Ok(Json(guard.engine.view()))
}

async fn select_cell(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<SelectCellRequest>,
) -> Result<Json<GameStateView>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_if_gated(&guard, &headers)?;
    guard
        .engine
        .select_cell(&req.cell_id)
        .map_err(bad_request)?;
    Ok(Json(guard.engine.view()))
}

async fn submit_answer(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<SubmitAnswerRequest>,
) -> Result<Json<GameStateView>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_if_gated(&guard, &headers)?;
    guard
        .engine
        .submit_answer(req.choice_index)
        .map_err(bad_request)?;
    Ok(Json(guard.engine.view()))
}

async fn pick_stealer(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<PickStealerRequest>,
) -> Result<Json<GameStateView>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_if_gated(&guard, &headers)?;
    guard
        .engine
        .pick_stealer(&req.player_id)
        .map_err(bad_request)?;
    Ok(Json(guard.engine.view()))
}

async fn skip_steal(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<GameStateView>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_if_gated(&guard, &headers)?;
    guard.engine.skip_steal().map_err(bad_request)?;
    Ok(Json(guard.engine.view()))
}

async fn continue_game(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<GameStateView>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_if_gated(&guard, &headers)?;
    guard
        .engine
        .continue_after_question()
        .map_err(bad_request)?;
    Ok(Json(guard.engine.view()))
}

async fn adjust_score(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<AdjustScoreRequest>,
) -> Result<Json<GameStateView>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    guard
        .engine
        .adjust_score(&req.player_id, req.delta)
        .map_err(bad_request)?;
    Ok(Json(guard.engine.view()))
}

async fn set_turn(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<SetTurnRequest>,
) -> Result<Json<GameStateView>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    guard.engine.set_turn(req.player_index).map_err(bad_request)?;
    Ok(Json(guard.engine.view()))
}

async fn finish_game(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<GameStateView>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_host(&guard, &headers)?;
    guard.engine.finish_early();
    Ok(Json(guard.engine.view()))
}

async fn reset_game(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<GameStateView>, ApiError> {
    let mut guard = state.inner.lock().map_err(|_| server_error("State lock poisoned"))?;
    require_if_gated(&guard, &headers)?;
    let pack_snapshot = guard.pack.clone();
    guard.engine.reset_to_lobby(&pack_snapshot);
    Ok(Json(guard.engine.view()))
}

#[tokio::main]
async fn main() {
    let data_path = std::env::var("QUIZ_DATA_PATH")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("data/quiz_pack.json"));

    let auth_path = data_path.with_file_name("host_auth.json");
    let auth = HostAuth::new(auth_path);
    let store = PackStore::new(data_path);
    let pack = store.load_or_seed();
    let engine = GameEngine::new_lobby(&pack);

    let state = AppState {
        inner: Arc::new(Mutex::new(AppInner {
            pack,
            engine,
            store,
            auth,
        })),
    };

    let app = build_router(state);
    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(4000);
    let addr = SocketAddr::from(([0, 0, 0, 0], port));

    println!("🎄 Friendsmas Quiz Rust API listening on http://{addr}");
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Failed to bind port");
    axum::serve(listener, app)
        .await
        .expect("Server crashed");
}
