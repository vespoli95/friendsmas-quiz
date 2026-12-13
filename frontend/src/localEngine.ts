import rawDefaultPack from './data/defaultQuizPack.json';
import type {
  ActiveQuestionView,
  AuthTokenResponse,
  Category,
  CellStatus,
  GameConfig,
  GamePhase,
  GameStateView,
  HistoryEntry,
  HostAuthStatus,
  PlayerState,
  PublicPackSummary,
  Question,
  QuizPack,
} from './types';

const PACK_STORAGE_KEY = 'friendsmas_quiz_pack_v1';
const AUTH_STORAGE_KEY = 'friendsmas_host_auth_v1';
const GATE_STORAGE_KEY = 'friendsmas_host_gate_v1';
const SESSION_STORAGE_KEY = 'friendsmas_host_session_v1';
const ENV_SALT = 'friendsmas-host-v1';

interface LocalAuthRecord {
  salt: string;
  hash: string;
}

interface BoardCellInternal {
  cell_id: string;
  category_id: string;
  category_name: string;
  category_icon: string;
  row_index: number;
  points: number;
  prompt: string;
  choices: [string, string, string, string];
  correct_index: number;
  explanation: string | null;
  status: CellStatus;
  answered_by_player_id: string | null;
  was_correct: boolean | null;
}

interface ActiveQuestionInternal {
  cell_index: number;
  original_picker_index: number;
  answering_player_id: string;
  steal_points: number;
  is_steal_phase: boolean;
  awaiting_steal_pick: boolean;
  eliminated_choices: number[];
  attempted_player_ids: string[];
  resolved: boolean;
  selected_index: number | null;
  was_correct: boolean | null;
  outcome_message: string | null;
  points_delta: number | null;
}

function cloneDefaultPack(): QuizPack {
  return structuredClone(rawDefaultPack) as QuizPack;
}

function defaultConfigForPack(pack: QuizPack): GameConfig {
  return {
    selected_category_ids: pack.categories.map((c) => c.id),
    questions_per_category: 5,
    point_values: [100, 200, 300, 400, 500],
    players: [
      { name: 'Player 1', avatar: '🎅', color: '#B93848' },
      { name: 'Player 2', avatar: '🦌', color: '#2D6A4F' },
      { name: 'Player 3', avatar: '⛄', color: '#B6862C' },
      { name: 'Player 4', avatar: '🎁', color: '#3A6B8C' },
    ],
    timer_seconds: 30,
    wrong_penalty: 'none',
    turn_rotation: 'always_next',
    allow_steal: true,
    steal_points_fraction: 0.5,
    shuffle_questions: true,
    shuffle_choices: true,
  };
}

function pointsForRow(config: GameConfig, rowIndex: number): number {
  if (rowIndex < config.point_values.length) {
    return config.point_values[rowIndex];
  }
  if (config.point_values.length > 0) {
    const last = config.point_values[config.point_values.length - 1];
    const step =
      config.point_values.length >= 2
        ? Math.max(50, last - config.point_values[config.point_values.length - 2])
        : 100;
    return last + step * (rowIndex + 1 - config.point_values.length);
  }
  return (rowIndex + 1) * 100;
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function randomHex(bytesLen = 16): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(bytesLen);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let out = '';
  for (let i = 0; i < bytesLen * 2; i++) {
    out += Math.floor(Math.random() * 16).toString(16);
  }
  return out;
}

// Pure TypeScript SHA-256 fallback for plain HTTP LAN URLs where crypto.subtle is unavailable
function sha256Pure(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(7, W[i - 15]) ^ rotr(18, W[i - 15]) ^ (W[i - 15] >>> 3);
      const s1 = rotr(17, W[i - 2]) ^ rotr(19, W[i - 2]) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let a = H[0], b = H[1], c = H[2], d = H[3];
    let e = H[4], f = H[5], g = H[6], h = H[7];

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H, (word) => word.toString(16).padStart(8, '0')).join('');
}

async function hashPasscode(salt: string, passcode: string): Promise<string> {
  const payload = `${salt}:${passcode}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const encoded = new TextEncoder().encode(payload);
      const buf = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // fall through to pure-TS implementation
    }
  }
  return sha256Pure(payload);
}

class LocalQuizEngine {
  private pack: QuizPack;
  private phase: GamePhase = 'lobby';
  private config: GameConfig;
  private categories: Category[];
  private board: BoardCellInternal[] = [];
  private players: PlayerState[] = [];
  private currentPlayerIndex = 0;
  private activeQuestion: ActiveQuestionInternal | null = null;
  private history: HistoryEntry[] = [];

  constructor() {
    this.pack = this.loadPack();
    this.config = defaultConfigForPack(this.pack);
    this.categories = [...this.pack.categories];
  }

  private loadPack(): QuizPack {
    try {
      const raw = localStorage.getItem(PACK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as QuizPack;
        if (parsed && Array.isArray(parsed.categories) && parsed.categories.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore invalid storage
    }
    const seeded = cloneDefaultPack();
    this.savePack(seeded);
    return seeded;
  }

  private savePack(pack: QuizPack): void {
    try {
      localStorage.setItem(PACK_STORAGE_KEY, JSON.stringify(pack));
    } catch {
      // ignore storage quota failures
    }
  }

  private envPassHash(): string {
    return (
      (import.meta.env.VITE_HOST_PASSCODE_HASH as string | undefined)?.trim().toLowerCase() || ''
    );
  }

  private loadLocalAuthRecord(): LocalAuthRecord | null {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const rec = JSON.parse(raw) as LocalAuthRecord;
      if (rec && rec.salt && rec.hash) return rec;
    } catch {
      // ignore
    }
    return null;
  }

  private readGateAll(): boolean {
    try {
      return localStorage.getItem(GATE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private writeGateAll(val: boolean): void {
    try {
      localStorage.setItem(GATE_STORAGE_KEY, val ? 'true' : 'false');
    } catch {
      // ignore
    }
  }

  private readSessionToken(): string | null {
    try {
      return sessionStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  private writeSessionToken(token: string | null): void {
    try {
      if (token) {
        sessionStorage.setItem(SESSION_STORAGE_KEY, token);
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }

  private isAuthConfigured(): boolean {
    return Boolean(this.envPassHash()) || this.loadLocalAuthRecord() !== null;
  }

  private isAuthenticated(): boolean {
    if (!this.isAuthConfigured()) return true;
    const tok = this.readSessionToken();
    return Boolean(tok && tok.startsWith('host-'));
  }

  private requireHost(): void {
    if (this.isAuthConfigured() && !this.isAuthenticated()) {
      throw new Error('Host sign-in required.');
    }
  }

  private requireIfGated(): void {
    if (this.isAuthConfigured() && this.readGateAll() && !this.isAuthenticated()) {
      throw new Error('Host sign-in required.');
    }
  }

  async getAuthStatus(): Promise<HostAuthStatus> {
    return {
      configured: this.isAuthConfigured(),
      authenticated: this.isAuthenticated(),
      managed_by_env: Boolean(this.envPassHash()),
      gate_all: this.readGateAll(),
      mode: 'browser',
    };
  }

  async setupPasscode(passcode: string): Promise<AuthTokenResponse> {
    if (this.isAuthConfigured()) {
      throw new Error('Host passcode is already configured. Sign in instead.');
    }
    const clean = passcode.trim();
    if (clean.length < 4) {
      throw new Error('Passcode must be at least 4 characters long.');
    }
    const salt = randomHex(12);
    const hash = await hashPasscode(salt, clean);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ salt, hash }));
    const token = `host-${randomHex(16)}`;
    this.writeSessionToken(token);
    return { token, status: await this.getAuthStatus() };
  }

  async loginHost(passcode: string): Promise<AuthTokenResponse> {
    const clean = passcode.trim();
    const envHash = this.envPassHash();
    if (envHash) {
      const candidate = await hashPasscode(ENV_SALT, clean);
      if (candidate !== envHash) {
        throw new Error('Incorrect host passcode.');
      }
    } else {
      const rec = this.loadLocalAuthRecord();
      if (!rec) {
        throw new Error('Host passcode is not configured yet.');
      }
      const candidate = await hashPasscode(rec.salt, clean);
      if (candidate !== rec.hash) {
        throw new Error('Incorrect host passcode.');
      }
    }
    const token = `host-${randomHex(16)}`;
    this.writeSessionToken(token);
    return { token, status: await this.getAuthStatus() };
  }

  async logoutHost(): Promise<HostAuthStatus> {
    this.writeSessionToken(null);
    return this.getAuthStatus();
  }

  async changePasscode(newPasscode: string): Promise<AuthTokenResponse> {
    this.requireHost();
    if (this.envPassHash()) {
      throw new Error('Passcode is set via GitHub Actions secret for this deployed site.');
    }
    const clean = newPasscode.trim();
    if (clean.length < 4) {
      throw new Error('Passcode must be at least 4 characters long.');
    }
    const salt = randomHex(12);
    const hash = await hashPasscode(salt, clean);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ salt, hash }));
    const token = `host-${randomHex(16)}`;
    this.writeSessionToken(token);
    return { token, status: await this.getAuthStatus() };
  }

  async clearLocalPasscode(): Promise<HostAuthStatus> {
    this.requireHost();
    if (this.envPassHash()) {
      throw new Error('Passcode is set via GitHub Actions secret for this deployed site.');
    }
    localStorage.removeItem(AUTH_STORAGE_KEY);
    this.writeGateAll(false);
    this.writeSessionToken(null);
    return this.getAuthStatus();
  }

  async setGateAll(gateAll: boolean): Promise<HostAuthStatus> {
    this.requireHost();
    this.writeGateAll(gateAll);
    return this.getAuthStatus();
  }

  private syncLobbyCategories(): void {
    if (this.phase === 'lobby') {
      this.categories = [...this.pack.categories];
      const valid = new Set(this.pack.categories.map((c) => c.id));
      this.config.selected_category_ids = this.config.selected_category_ids.filter((id) =>
        valid.has(id)
      );
      if (this.config.selected_category_ids.length === 0) {
        this.config.selected_category_ids = this.pack.categories.map((c) => c.id);
      }
    }
  }

  getPublicPack(): PublicPackSummary {
    this.requireIfGated();
    const counts: Record<string, number> = {};
    for (const c of this.pack.categories) {
      counts[c.id] = 0;
    }
    for (const q of this.pack.questions) {
      counts[q.category_id] = (counts[q.category_id] ?? 0) + 1;
    }
    return {
      title: this.pack.title,
      subtitle: this.pack.subtitle,
      categories: structuredClone(this.pack.categories),
      question_counts: counts,
    };
  }

  getPack(): QuizPack {
    this.requireHost();
    return structuredClone(this.pack);
  }

  replacePack(nextPack: QuizPack): QuizPack {
    this.requireHost();
    if (!nextPack.categories || nextPack.categories.length === 0) {
      throw new Error('Quiz pack must include at least one category.');
    }
    for (const q of nextPack.questions) {
      if (q.correct_index < 0 || q.correct_index > 3) {
        throw new Error(`Question '${q.id}' has invalid correct_index ${q.correct_index}.`);
      }
    }
    this.pack = structuredClone(nextPack);
    this.savePack(this.pack);
    this.syncLobbyCategories();
    return structuredClone(this.pack);
  }

  resetPack(): QuizPack {
    this.requireHost();
    this.pack = cloneDefaultPack();
    this.savePack(this.pack);
    this.syncLobbyCategories();
    return structuredClone(this.pack);
  }

  createCategory(payload: { name: string; icon: string; tagline: string }): Category {
    this.requireHost();
    const name = payload.name.trim();
    if (!name) throw new Error('Category name cannot be empty.');
    const slug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'cat';
    const category: Category = {
      id: `${slug}-${randomHex(3)}`,
      name,
      icon: payload.icon.trim() || '✨',
      tagline: payload.tagline.trim(),
    };
    this.pack.categories.push(category);
    this.savePack(this.pack);
    this.syncLobbyCategories();
    return structuredClone(category);
  }

  updateCategory(
    id: string,
    payload: { name: string; icon: string; tagline: string }
  ): Category {
    this.requireHost();
    const name = payload.name.trim();
    if (!name) throw new Error('Category name cannot be empty.');
    const cat = this.pack.categories.find((c) => c.id === id);
    if (!cat) throw new Error('Category not found.');
    cat.name = name;
    cat.icon = payload.icon.trim() || '✨';
    cat.tagline = payload.tagline.trim();
    this.savePack(this.pack);
    this.syncLobbyCategories();
    return structuredClone(cat);
  }

  deleteCategory(id: string): QuizPack {
    this.requireHost();
    if (this.pack.categories.length <= 1) {
      throw new Error('You must keep at least one category.');
    }
    const before = this.pack.categories.length;
    this.pack.categories = this.pack.categories.filter((c) => c.id !== id);
    if (this.pack.categories.length === before) {
      throw new Error('Category not found.');
    }
    this.pack.questions = this.pack.questions.filter((q) => q.category_id !== id);
    this.savePack(this.pack);
    this.syncLobbyCategories();
    return structuredClone(this.pack);
  }

  createQuestion(payload: Omit<Question, 'id'>): Question {
    this.requireHost();
    this.validateQuestion(payload.prompt, payload.choices, payload.correct_index);
    if (!this.pack.categories.some((c) => c.id === payload.category_id)) {
      throw new Error('Target category does not exist.');
    }
    const question: Question = {
      id: `q-${randomHex(4)}`,
      category_id: payload.category_id,
      prompt: payload.prompt.trim(),
      choices: payload.choices.map((c) => c.trim()) as [string, string, string, string],
      correct_index: payload.correct_index,
      difficulty: Math.max(1, Math.min(5, payload.difficulty || 1)),
      explanation: payload.explanation?.trim() ? payload.explanation.trim() : null,
    };
    this.pack.questions.push(question);
    this.savePack(this.pack);
    return structuredClone(question);
  }

  updateQuestion(id: string, payload: Omit<Question, 'id'>): Question {
    this.requireHost();
    this.validateQuestion(payload.prompt, payload.choices, payload.correct_index);
    if (!this.pack.categories.some((c) => c.id === payload.category_id)) {
      throw new Error('Target category does not exist.');
    }
    const q = this.pack.questions.find((item) => item.id === id);
    if (!q) throw new Error('Question not found.');
    q.category_id = payload.category_id;
    q.prompt = payload.prompt.trim();
    q.choices = payload.choices.map((c) => c.trim()) as [string, string, string, string];
    q.correct_index = payload.correct_index;
    q.difficulty = Math.max(1, Math.min(5, payload.difficulty || 1));
    q.explanation = payload.explanation?.trim() ? payload.explanation.trim() : null;
    this.savePack(this.pack);
    return structuredClone(q);
  }

  deleteQuestion(id: string): QuizPack {
    this.requireHost();
    const before = this.pack.questions.length;
    this.pack.questions = this.pack.questions.filter((q) => q.id !== id);
    if (this.pack.questions.length === before) {
      throw new Error('Question not found.');
    }
    this.savePack(this.pack);
    return structuredClone(this.pack);
  }

  private validateQuestion(
    prompt: string,
    choices: [string, string, string, string],
    correctIndex: number
  ): void {
    if (!prompt.trim()) throw new Error('Question prompt cannot be empty.');
    if (choices.some((c) => !c.trim())) {
      throw new Error('All 4 answer choices must be filled in.');
    }
    if (correctIndex < 0 || correctIndex > 3) {
      throw new Error('Correct choice index must be 0, 1, 2, or 3.');
    }
  }

  // --- Game Engine ---

  getGame(): GameStateView {
    this.requireIfGated();
    return this.view();
  }

  startGame(rawConfig: GameConfig): GameStateView {
    this.requireIfGated();
    const config = structuredClone(rawConfig);
    if (config.players.length === 0) {
      throw new Error('Add at least 1 player to start the game.');
    }
    if (config.selected_category_ids.length === 0) {
      throw new Error('Select at least 1 category to build the board.');
    }
    if (config.questions_per_category <= 0) {
      config.questions_per_category = 1;
    }

    const activeCategories = config.selected_category_ids
      .map((id) => this.pack.categories.find((c) => c.id === id))
      .filter((c): c is Category => Boolean(c));

    if (activeCategories.length === 0) {
      throw new Error('None of the selected categories exist in the quiz pack.');
    }

    const board: BoardCellInternal[] = [];
    for (const cat of activeCategories) {
      const catQuestions = this.pack.questions
        .filter((q) => q.category_id === cat.id)
        .map((q) => structuredClone(q));

      if (config.shuffle_questions) {
        shuffleInPlace(catQuestions);
      }
      catQuestions.splice(config.questions_per_category);
      catQuestions.sort((a, b) => a.difficulty - b.difficulty);

      catQuestions.forEach((q, rowIndex) => {
        let choices = [...q.choices] as [string, string, string, string];
        let correctIndex = Math.min(3, Math.max(0, q.correct_index));

        if (config.shuffle_choices) {
          const order = shuffleInPlace([0, 1, 2, 3]);
          choices = [
            q.choices[order[0]],
            q.choices[order[1]],
            q.choices[order[2]],
            q.choices[order[3]],
          ];
          correctIndex = order.indexOf(correctIndex);
        }

        board.push({
          cell_id: `${cat.id}:${rowIndex}`,
          category_id: cat.id,
          category_name: cat.name,
          category_icon: cat.icon,
          row_index: rowIndex,
          points: pointsForRow(config, rowIndex),
          prompt: q.prompt,
          choices,
          correct_index: correctIndex,
          explanation: q.explanation ?? null,
          status: 'available',
          answered_by_player_id: null,
          was_correct: null,
        });
      });
    }

    if (board.length === 0) {
      throw new Error(
        'Selected categories have no questions yet. Add questions in the Studio first.'
      );
    }

    const players: PlayerState[] = config.players.map((p, i) => ({
      id: `player-${i + 1}`,
      name: p.name.trim() || `Player ${i + 1}`,
      avatar: p.avatar.trim() || '🎄',
      color: p.color.trim() || '#B93848',
      score: 0,
      correct_count: 0,
      wrong_count: 0,
      steals_count: 0,
      current_streak: 0,
      best_streak: 0,
    }));

    this.phase = 'board';
    this.config = config;
    this.categories = activeCategories;
    this.board = board;
    this.players = players;
    this.currentPlayerIndex = 0;
    this.activeQuestion = null;
    this.history = [];
    return this.view();
  }

  selectCell(cellId: string): GameStateView {
    this.requireIfGated();
    if (this.phase !== 'board') {
      throw new Error('Cannot select a question right now.');
    }
    const cellIndex = this.board.findIndex((c) => c.cell_id === cellId);
    if (cellIndex === -1) {
      throw new Error(`Board cell '${cellId}' not found.`);
    }
    if (this.board[cellIndex].status !== 'available') {
      throw new Error('That question has already been played.');
    }
    const currentPlayer = this.players[this.currentPlayerIndex];
    if (!currentPlayer) {
      throw new Error('No active player found.');
    }

    const frac = Math.min(1, Math.max(0.1, this.config.steal_points_fraction));
    const stealPoints = Math.max(25, Math.round(this.board[cellIndex].points * frac));

    this.activeQuestion = {
      cell_index: cellIndex,
      original_picker_index: this.currentPlayerIndex,
      answering_player_id: currentPlayer.id,
      steal_points: stealPoints,
      is_steal_phase: false,
      awaiting_steal_pick: false,
      eliminated_choices: [],
      attempted_player_ids: [],
      resolved: false,
      selected_index: null,
      was_correct: null,
      outcome_message: null,
      points_delta: null,
    };
    this.phase = 'question';
    return this.view();
  }

  submitAnswer(choiceIndex: number | null): GameStateView {
    this.requireIfGated();
    if (this.phase !== 'question' || !this.activeQuestion) {
      throw new Error('No active question to answer.');
    }
    const active = this.activeQuestion;
    if (active.resolved) {
      throw new Error('This question is already resolved.');
    }
    if (active.awaiting_steal_pick) {
      throw new Error('Choose a player to steal or skip steal first.');
    }
    if (choiceIndex !== null) {
      if (choiceIndex < 0 || choiceIndex > 3) {
        throw new Error('Choice index must be between 0 and 3.');
      }
      if (active.eliminated_choices.includes(choiceIndex)) {
        throw new Error('That choice was already eliminated.');
      }
    }

    const cell = this.board[active.cell_index];
    const playerIdx = this.players.findIndex((p) => p.id === active.answering_player_id);
    if (playerIdx === -1) {
      throw new Error('Answering player not found.');
    }
    const player = this.players[playerIdx];
    const isCorrect = choiceIndex === cell.correct_index;
    const valueAtStake = active.is_steal_phase ? active.steal_points : cell.points;

    active.selected_index = choiceIndex;
    if (!active.attempted_player_ids.includes(active.answering_player_id)) {
      active.attempted_player_ids.push(active.answering_player_id);
    }

    if (isCorrect) {
      player.score += valueAtStake;
      player.correct_count += 1;
      player.current_streak += 1;
      if (player.current_streak > player.best_streak) {
        player.best_streak = player.current_streak;
      }
      if (active.is_steal_phase) {
        player.steals_count += 1;
      }

      cell.status = 'answered';
      cell.answered_by_player_id = player.id;
      cell.was_correct = true;

      active.resolved = true;
      active.was_correct = true;
      active.points_delta = valueAtStake;
      active.outcome_message = active.is_steal_phase
        ? `${player.name} stole it for +${valueAtStake} pts!`
        : `${player.name} nailed it for +${valueAtStake} pts!`;

      this.history.push({
        cell_id: cell.cell_id,
        category_name: cell.category_name,
        points: valueAtStake,
        player_name: player.name,
        was_correct: true,
        was_steal: active.is_steal_phase,
        points_delta: valueAtStake,
      });

      this.currentPlayerIndex =
        this.config.turn_rotation === 'winner_keeps_turn'
          ? playerIdx
          : (active.original_picker_index + 1) % this.players.length;
    } else {
      const penalty =
        this.config.wrong_penalty === 'none'
          ? 0
          : this.config.wrong_penalty === 'half'
            ? -Math.round(valueAtStake * 0.5)
            : -valueAtStake;

      player.score += penalty;
      player.wrong_count += 1;
      player.current_streak = 0;

      if (choiceIndex !== null && !active.eliminated_choices.includes(choiceIndex)) {
        active.eliminated_choices.push(choiceIndex);
      }

      this.history.push({
        cell_id: cell.cell_id,
        category_name: cell.category_name,
        points: valueAtStake,
        player_name: player.name,
        was_correct: false,
        was_steal: active.is_steal_phase,
        points_delta: penalty,
      });

      const canOfferSteal =
        this.config.allow_steal &&
        !active.is_steal_phase &&
        this.players.length > 1 &&
        active.eliminated_choices.length < 4;

      if (canOfferSteal) {
        active.is_steal_phase = true;
        active.awaiting_steal_pick = true;
        active.was_correct = false;
        active.points_delta = penalty;
        active.outcome_message =
          choiceIndex === null
            ? `Time's up for ${player.name}! Steal is open for +${active.steal_points} pts.`
            : penalty < 0
              ? `${player.name} missed (${penalty} pts). Steal is open for +${active.steal_points} pts!`
              : `${player.name} missed! Anyone want to steal for +${active.steal_points} pts?`;
      } else {
        cell.status = 'answered';
        cell.answered_by_player_id = null;
        cell.was_correct = false;

        active.resolved = true;
        active.was_correct = false;
        active.points_delta = penalty;
        active.outcome_message =
          choiceIndex === null
            ? `Time's up for ${player.name}!`
            : penalty < 0
              ? `${player.name} missed (${penalty} pts).`
              : `${player.name} missed! Better luck next round.`;

        this.currentPlayerIndex = (active.original_picker_index + 1) % this.players.length;
      }
    }

    return this.view();
  }

  pickStealer(playerId: string): GameStateView {
    this.requireIfGated();
    if (this.phase !== 'question' || !this.activeQuestion) {
      throw new Error('Not currently in a question.');
    }
    const active = this.activeQuestion;
    if (!active.awaiting_steal_pick || active.resolved) {
      throw new Error('Steal selection is not active.');
    }
    if (!this.players.some((p) => p.id === playerId)) {
      throw new Error('Selected player does not exist.');
    }
    if (active.attempted_player_ids.includes(playerId)) {
      throw new Error('That player already attempted this question.');
    }

    active.answering_player_id = playerId;
    active.awaiting_steal_pick = false;
    active.selected_index = null;
    active.was_correct = null;
    active.outcome_message = null;
    active.points_delta = null;
    return this.view();
  }

  skipSteal(): GameStateView {
    this.requireIfGated();
    if (this.phase !== 'question' || !this.activeQuestion) {
      throw new Error('Not currently in a question.');
    }
    const active = this.activeQuestion;
    if (!active.awaiting_steal_pick || active.resolved) {
      throw new Error('Steal selection is not active.');
    }
    const cell = this.board[active.cell_index];
    cell.status = 'answered';
    cell.answered_by_player_id = null;
    cell.was_correct = false;

    active.awaiting_steal_pick = false;
    active.resolved = true;
    active.was_correct = false;
    active.outcome_message = 'No steal — here is the right answer!';
    this.currentPlayerIndex = (active.original_picker_index + 1) % this.players.length;
    return this.view();
  }

  continueGame(): GameStateView {
    this.requireIfGated();
    if (this.phase !== 'question' || !this.activeQuestion) {
      throw new Error('No active question to close.');
    }
    if (!this.activeQuestion.resolved) {
      throw new Error('Resolve the current question before continuing.');
    }
    this.activeQuestion = null;
    const allDone = this.board.every((c) => c.status === 'answered');
    this.phase = allDone ? 'finished' : 'board';
    return this.view();
  }

  adjustScore(playerId: string, delta: number): GameStateView {
    this.requireHost();
    const player = this.players.find((p) => p.id === playerId);
    if (!player) throw new Error('Player not found.');
    player.score += delta;
    return this.view();
  }

  setTurn(playerIndex: number): GameStateView {
    this.requireHost();
    if (playerIndex < 0 || playerIndex >= this.players.length) {
      throw new Error('Player index out of range.');
    }
    this.currentPlayerIndex = playerIndex;
    return this.view();
  }

  finishGame(): GameStateView {
    this.requireHost();
    this.activeQuestion = null;
    if (this.players.length > 0) {
      this.phase = 'finished';
    }
    return this.view();
  }

  resetGame(): GameStateView {
    this.requireIfGated();
    this.syncLobbyCategories();
    this.phase = 'lobby';
    this.board = [];
    this.activeQuestion = null;
    this.history = [];
    return this.view();
  }

  private view(): GameStateView {
    const board = this.board.map((c) => ({
      cell_id: c.cell_id,
      category_id: c.category_id,
      row_index: c.row_index,
      points: c.points,
      status: c.status,
      answered_by_player_id: c.answered_by_player_id,
      was_correct: c.was_correct,
    }));

    const answered_cells = this.board.filter((c) => c.status === 'answered').length;
    let active_question: ActiveQuestionView | null = null;
    if (this.activeQuestion) {
      const aq = this.activeQuestion;
      const cell = this.board[aq.cell_index];
      active_question = {
        cell_id: cell.cell_id,
        category_id: cell.category_id,
        category_name: cell.category_name,
        category_icon: String(cell.category_icon),
        points: cell.points,
        steal_points: aq.steal_points,
        prompt: cell.prompt,
        choices: [...cell.choices] as [string, string, string, string],
        answering_player_id: aq.answering_player_id,
        is_steal_phase: aq.is_steal_phase,
        awaiting_steal_pick: aq.awaiting_steal_pick,
        eliminated_choices: [...aq.eliminated_choices],
        attempted_player_ids: [...aq.attempted_player_ids],
        resolved: aq.resolved,
        correct_index: aq.resolved ? cell.correct_index : null,
        selected_index: aq.selected_index,
        was_correct: aq.was_correct,
        explanation: aq.resolved ? cell.explanation : null,
        outcome_message: aq.outcome_message,
        points_delta: aq.points_delta,
      };
    }

    return {
      phase: this.phase,
      config: structuredClone(this.config),
      categories: structuredClone(this.categories),
      board,
      players: structuredClone(this.players),
      current_player_index: this.currentPlayerIndex,
      active_question,
      total_cells: this.board.length,
      answered_cells,
      history: structuredClone(this.history),
    };
  }
}

export const localEngine = new LocalQuizEngine();
