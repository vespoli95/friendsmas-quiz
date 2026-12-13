use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use uuid::Uuid;

use crate::models::HostAuthStatus;

const ENV_SALT: &str = "friendsmas-host-v1";

#[derive(Debug, Clone, Serialize, Deserialize)]
struct AuthRecord {
    salt: String,
    hash: String,
    #[serde(default)]
    gate_all: bool,
}

pub struct HostAuth {
    path: PathBuf,
    configured_via_env: bool,
    salt: Option<String>,
    hash: Option<String>,
    gate_all: bool,
    sessions: HashSet<String>,
}

impl HostAuth {
    pub fn new(path: impl Into<PathBuf>) -> Self {
        let path = path.into();

        if let Ok(env_pass) = std::env::var("HOST_PASSCODE") {
            let trimmed = env_pass.trim();
            if !trimmed.is_empty() {
                let gate_all = matches!(
                    std::env::var("HOST_GATE_ALL").as_deref(),
                    Ok("1" | "true" | "TRUE")
                );
                return Self {
                    path,
                    configured_via_env: true,
                    salt: Some(ENV_SALT.to_string()),
                    hash: Some(hash_passcode(ENV_SALT, trimmed)),
                    gate_all,
                    sessions: HashSet::new(),
                };
            }
        }

        if path.exists() {
            if let Ok(raw) = fs::read_to_string(&path) {
                if let Ok(record) = serde_json::from_str::<AuthRecord>(&raw) {
                    if !record.salt.is_empty() && !record.hash.is_empty() {
                        return Self {
                            path,
                            configured_via_env: false,
                            salt: Some(record.salt),
                            hash: Some(record.hash),
                            gate_all: record.gate_all,
                            sessions: HashSet::new(),
                        };
                    }
                }
            }
        }

        Self {
            path,
            configured_via_env: false,
            salt: None,
            hash: None,
            gate_all: false,
            sessions: HashSet::new(),
        }
    }

    pub fn is_configured(&self) -> bool {
        self.salt.is_some() && self.hash.is_some()
    }

    pub fn gate_all(&self) -> bool {
        self.gate_all
    }

    pub fn is_valid_token(&self, token: Option<&str>) -> bool {
        match token {
            Some(t) => {
                let trimmed = t.trim();
                !trimmed.is_empty() && self.sessions.contains(trimmed)
            }
            None => false,
        }
    }

    pub fn status(&self, token: Option<&str>) -> HostAuthStatus {
        let configured = self.is_configured();
        let authenticated = if configured {
            self.is_valid_token(token)
        } else {
            true
        };

        HostAuthStatus {
            configured,
            authenticated,
            managed_by_env: self.configured_via_env,
            gate_all: self.gate_all,
            mode: "backend".to_string(),
        }
    }

    pub fn setup(&mut self, passcode: &str) -> Result<String, String> {
        if self.is_configured() {
            return Err("Host passcode is already configured. Sign in instead.".to_string());
        }
        let clean = passcode.trim();
        if clean.len() < 4 {
            return Err("Passcode must be at least 4 characters long.".to_string());
        }

        let salt = Uuid::new_v4().to_string();
        let hash = hash_passcode(&salt, clean);
        let record = AuthRecord {
            salt: salt.clone(),
            hash: hash.clone(),
            gate_all: self.gate_all,
        };
        save_record(&self.path, &record)?;

        self.salt = Some(salt);
        self.hash = Some(hash);
        let token = Uuid::new_v4().to_string();
        self.sessions.insert(token.clone());
        Ok(token)
    }

    pub fn login(&mut self, passcode: &str) -> Result<String, String> {
        let (Some(salt), Some(expected_hash)) = (&self.salt, &self.hash) else {
            return Err("Host passcode is not configured yet.".to_string());
        };

        let candidate = hash_passcode(salt, passcode.trim());
        if !constant_time_eq(candidate.as_bytes(), expected_hash.as_bytes()) {
            return Err("Incorrect host passcode.".to_string());
        }

        let token = Uuid::new_v4().to_string();
        self.sessions.insert(token.clone());
        Ok(token)
    }

    pub fn logout(&mut self, token: Option<&str>) {
        if let Some(t) = token {
            self.sessions.remove(t.trim());
        }
    }

    pub fn change_passcode(&mut self, new_passcode: &str) -> Result<String, String> {
        if self.configured_via_env {
            return Err(
                "Passcode is managed by the HOST_PASSCODE environment variable.".to_string(),
            );
        }
        let clean = new_passcode.trim();
        if clean.len() < 4 {
            return Err("Passcode must be at least 4 characters long.".to_string());
        }

        let salt = Uuid::new_v4().to_string();
        let hash = hash_passcode(&salt, clean);
        let record = AuthRecord {
            salt: salt.clone(),
            hash: hash.clone(),
            gate_all: self.gate_all,
        };
        save_record(&self.path, &record)?;

        self.salt = Some(salt);
        self.hash = Some(hash);
        self.sessions.clear();
        let token = Uuid::new_v4().to_string();
        self.sessions.insert(token.clone());
        Ok(token)
    }

    pub fn set_gate_all(&mut self, gate_all: bool) -> Result<(), String> {
        self.gate_all = gate_all;
        if !self.configured_via_env {
            if let (Some(salt), Some(hash)) = (&self.salt, &self.hash) {
                let record = AuthRecord {
                    salt: salt.clone(),
                    hash: hash.clone(),
                    gate_all,
                };
                save_record(&self.path, &record)?;
            }
        }
        Ok(())
    }
}

pub fn hash_passcode(salt: &str, passcode: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(format!("{salt}:{passcode}").as_bytes());
    let digest = hasher.finalize();
    let mut hex = String::with_capacity(digest.len() * 2);
    for byte in digest {
        use std::fmt::Write as _;
        let _ = write!(&mut hex, "{byte:02x}");
    }
    hex
}

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff: u8 = 0;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

fn save_record(path: &Path, record: &AuthRecord) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed to create auth dir: {e}"))?;
    }
    let raw = serde_json::to_string_pretty(record)
        .map_err(|e| format!("Failed to serialize auth config: {e}"))?;
    fs::write(path, raw).map_err(|e| format!("Failed to write auth config: {e}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_auth_path(name: &str) -> PathBuf {
        std::env::temp_dir().join(format!("friendsmas-auth-test-{name}-{}.json", Uuid::new_v4()))
    }

    #[test]
    fn setup_login_logout_change_passcode_and_gate_all() {
        let path = temp_auth_path("flow");
        let mut auth = HostAuth {
            path: path.clone(),
            configured_via_env: false,
            salt: None,
            hash: None,
            gate_all: false,
            sessions: HashSet::new(),
        };

        assert!(!auth.is_configured());
        assert!(auth.status(None).authenticated);

        assert!(auth.setup("abc").is_err());
        let tok1 = auth.setup("santa123").expect("setup should succeed");
        assert!(auth.is_configured());
        assert!(auth.is_valid_token(Some(&tok1)));
        assert!(!auth.is_valid_token(None));
        assert!(auth.status(Some(&tok1)).authenticated);
        assert!(!auth.status(None).authenticated);

        // Wrong passcode rejected
        assert!(auth.login("wrong").is_err());
        // Correct passcode returns valid session token
        let tok2 = auth.login("santa123").expect("login should succeed");
        assert!(auth.is_valid_token(Some(&tok2)));

        // Logout invalidates tok2
        auth.logout(Some(&tok2));
        assert!(!auth.is_valid_token(Some(&tok2)));
        assert!(auth.is_valid_token(Some(&tok1)));

        // Gate all persists
        auth.set_gate_all(true).expect("set_gate_all should succeed");
        assert!(auth.gate_all());

        // Change passcode clears old sessions and returns a fresh token
        let tok3 = auth
            .change_passcode("grinch99")
            .expect("change passcode should succeed");
        assert!(!auth.is_valid_token(Some(&tok1)));
        assert!(auth.is_valid_token(Some(&tok3)));
        assert!(auth.login("santa123").is_err());
        assert!(auth.login("grinch99").is_ok());

        // Reloading from disk preserves salt, hash, and gate_all
        let raw = fs::read_to_string(&path).expect("auth file should exist");
        let rec: AuthRecord = serde_json::from_str(&raw).expect("valid auth json");
        assert!(rec.gate_all);

        let _ = fs::remove_file(path);
    }
}
