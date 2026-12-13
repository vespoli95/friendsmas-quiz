# Friendsmas Trivia

A configurable, Jeopardy-inspired multiple-choice quiz game built for Friendsmas game night with a **Rust (Axum)** backend and a **React + TypeScript (Vite)** frontend.

**Live GitHub Pages Demo:** <https://vespoli95.github.io/friendsmas-quiz/>

> **Dual Mode:** When connected to the Rust backend, questions and auth persist on the server (`backend/data/`). When hosted statically on **GitHub Pages** (no Rust backend running), the app automatically switches to **Browser Mode**, running the full game engine locally with `localStorage` persistence.

## Features

- **5 Built-in Categories (50 sample questions ready to play — 10 per category):**
  - 🎾 **Padel**
  - ⚔️ **League of Legends**
  - 🧙 **Magic: The Gathering**
  - 💍 **Lord of the Rings**
  - 🎄 **Friends Lore** (playable out of the box & one-click customizable for your friend group's inside jokes!)
- **Jeopardy-Lite Board & 4-Choice Gameplay:**
  - Pick any category & point tier on your turn
  - 4 crisp multiple-choice answers (`A`–`D` or keyboard `1`–`4`)
  - Optional countdown timer with Pause/Resume
  - Optional **Steal on Miss** (50% or 100% points)
  - Explanations/lore notes revealed after each question
- **Super Configurable:**
  - **Players:** 1 to 12 players, editable names, holiday avatars, turn-order shuffle, plus host score (`±50`) and turn-override controls
  - **Rules:** Questions per category (3–6+), custom point scales (`100–500`, `200–1000`, flat, or custom values), timer length, wrong-answer penalty (`None`, `−50%`, `−100%`), turn rotation (`Rotate Turns` vs `Winner Picks Next`), question & choice shuffling
  - **Config Studio:** Full CRUD for categories and questions, event title/subtitle branding, JSON pack export/import, and restore defaults

## Host Authentication

You can protect **Question Studio** (question prompts, answers, edits), **live host controls** (`±50`, turn overrides, `Crown Winner`), or optionally **lock the entire app** (`Lock Entire App When Signed Out`):

1. **Quick In-App Setup:** Click **Set Host PIN** in the top bar (or open **Host Mode**) to set a passcode (minimum 4 characters). Only a salted SHA-256 hash is stored (`backend/data/host_auth.json` on the server, or `localStorage` in Browser Mode). Use **Lock Host Mode** / **Host Locked** anytime.
2. **GitHub Pages Repo Secret (`HOST_PASSCODE`):** To enforce the same host passcode across all browsers visiting your GitHub Pages site:
   - Open **Settings → Secrets and variables → Actions → New repository secret**
   - Create `HOST_PASSCODE` with your chosen passcode
   - Re-run the **Deploy to GitHub Pages** workflow (the workflow hashes the secret at build time — the plaintext passcode is never stored in the repo)
3. **Rust Server Environment Variables:**
   ```bash
   HOST_PASSCODE="santa2026" cargo run
   # Optional: require passcode before anyone can view the lobby or board
   HOST_PASSCODE="santa2026" HOST_GATE_ALL=true cargo run
   ```

> **Public Repo Note:** Because this repository is public, any custom Friends Lore edits you make in the app are saved only in your browser's `localStorage` (GitHub Pages) or in `backend/data/quiz_pack.json` (which is gitignored) — never committed to GitHub.

## Running Locally (Full Rust + React Stack)

### 1. Start the Rust Backend (port 4000)

```bash
cd backend
cargo run
```

### 2. Start the React Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` directly to `http://127.0.0.1:4000`.

## Running Tests

```bash
cd backend
cargo test
```
