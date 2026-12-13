import { localEngine } from './localEngine';
import type {
  AuthTokenResponse,
  Category,
  GameConfig,
  GameStateView,
  HostAuthStatus,
  PublicPackSummary,
  Question,
  QuizPack,
} from './types';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') || '';
const BACKEND_TOKEN_KEY = 'friendsmas_backend_host_token';

type ApiMode = 'backend' | 'browser';

let activeMode: ApiMode = 'browser';

function getBackendToken(): string | null {
  try {
    return sessionStorage.getItem(BACKEND_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setBackendToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(BACKEND_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(BACKEND_TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getBackendToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string> | undefined) ?? {}),
  };
  if (token) {
    headers['X-Host-Token'] = token;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (body && typeof body.error === 'string') {
        message = body.error;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const api = {
  async init(): Promise<ApiMode> {
    if (!API_BASE && typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')) {
      activeMode = 'browser';
      return activeMode;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1800);
    try {
      const res = await fetch(`${API_BASE}/api/health`, {
        signal: controller.signal,
      });
      if (res.ok) {
        const data = (await res.json()) as { service?: string };
        if (data?.service === 'friendsmas-quiz-backend') {
          activeMode = 'backend';
          return activeMode;
        }
      }
    } catch {
      // Fall back cleanly to browser mode when no Rust backend is running (e.g. GitHub Pages)
    } finally {
      window.clearTimeout(timer);
    }
    activeMode = 'browser';
    return activeMode;
  },

  getMode(): ApiMode {
    return activeMode;
  },

  // --- Host Auth ---
  async getAuthStatus(): Promise<HostAuthStatus> {
    if (activeMode === 'browser') {
      return localEngine.getAuthStatus();
    }
    const status = await request<HostAuthStatus>('/api/auth/status');
    if (status.configured && !status.authenticated && getBackendToken()) {
      setBackendToken(null);
    }
    return status;
  },

  async setupPasscode(passcode: string): Promise<HostAuthStatus> {
    if (activeMode === 'browser') {
      const res = await localEngine.setupPasscode(passcode);
      return res.status;
    }
    const res = await request<AuthTokenResponse>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
    setBackendToken(res.token);
    return res.status;
  },

  async loginHost(passcode: string): Promise<HostAuthStatus> {
    if (activeMode === 'browser') {
      const res = await localEngine.loginHost(passcode);
      return res.status;
    }
    const res = await request<AuthTokenResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
    setBackendToken(res.token);
    return res.status;
  },

  async logoutHost(): Promise<HostAuthStatus> {
    if (activeMode === 'browser') {
      return localEngine.logoutHost();
    }
    const status = await request<HostAuthStatus>('/api/auth/logout', { method: 'POST' });
    setBackendToken(null);
    return status;
  },

  async changePasscode(newPasscode: string): Promise<HostAuthStatus> {
    if (activeMode === 'browser') {
      const res = await localEngine.changePasscode(newPasscode);
      return res.status;
    }
    const res = await request<AuthTokenResponse>('/api/auth/change-passcode', {
      method: 'POST',
      body: JSON.stringify({ new_passcode: newPasscode }),
    });
    setBackendToken(res.token);
    return res.status;
  },

  async clearLocalPasscode(): Promise<HostAuthStatus> {
    if (activeMode !== 'browser') {
      throw new Error('Removing passcode is only supported in Browser Mode.');
    }
    return localEngine.clearLocalPasscode();
  },

  async setGateAll(gateAll: boolean): Promise<HostAuthStatus> {
    if (activeMode === 'browser') {
      return localEngine.setGateAll(gateAll);
    }
    return request<HostAuthStatus>('/api/auth/gate-all', {
      method: 'POST',
      body: JSON.stringify({ gate_all: gateAll }),
    });
  },

  // --- Quiz Pack & Studio ---
  getPublicPack: () =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.getPublicPack())
      : request<PublicPackSummary>('/api/pack/public'),

  getPack: () =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.getPack())
      : request<QuizPack>('/api/pack'),

  replacePack: (pack: QuizPack) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.replacePack(pack))
      : request<QuizPack>('/api/pack', { method: 'PUT', body: JSON.stringify(pack) }),

  resetPack: () =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.resetPack())
      : request<QuizPack>('/api/pack/reset', { method: 'POST' }),

  createCategory: (payload: { name: string; icon: string; tagline: string }) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.createCategory(payload))
      : request<Category>('/api/categories', { method: 'POST', body: JSON.stringify(payload) }),

  updateCategory: (id: string, payload: { name: string; icon: string; tagline: string }) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.updateCategory(id, payload))
      : request<Category>(`/api/categories/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),

  deleteCategory: (id: string) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.deleteCategory(id))
      : request<QuizPack>(`/api/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createQuestion: (payload: Omit<Question, 'id'>) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.createQuestion(payload))
      : request<Question>('/api/questions', { method: 'POST', body: JSON.stringify(payload) }),

  updateQuestion: (id: string, payload: Omit<Question, 'id'>) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.updateQuestion(id, payload))
      : request<Question>(`/api/questions/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),

  deleteQuestion: (id: string) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.deleteQuestion(id))
      : request<QuizPack>(`/api/questions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // --- Game Session ---
  getGame: () =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.getGame())
      : request<GameStateView>('/api/game'),

  startGame: (config: GameConfig) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.startGame(config))
      : request<GameStateView>('/api/game/start', { method: 'POST', body: JSON.stringify(config) }),

  selectCell: (cell_id: string) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.selectCell(cell_id))
      : request<GameStateView>('/api/game/select', {
          method: 'POST',
          body: JSON.stringify({ cell_id }),
        }),

  submitAnswer: (choice_index: number | null) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.submitAnswer(choice_index))
      : request<GameStateView>('/api/game/answer', {
          method: 'POST',
          body: JSON.stringify({ choice_index }),
        }),

  pickStealer: (player_id: string) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.pickStealer(player_id))
      : request<GameStateView>('/api/game/steal/pick', {
          method: 'POST',
          body: JSON.stringify({ player_id }),
        }),

  skipSteal: () =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.skipSteal())
      : request<GameStateView>('/api/game/steal/skip', { method: 'POST' }),

  continueGame: () =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.continueGame())
      : request<GameStateView>('/api/game/continue', { method: 'POST' }),

  adjustScore: (player_id: string, delta: number) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.adjustScore(player_id, delta))
      : request<GameStateView>('/api/game/adjust-score', {
          method: 'POST',
          body: JSON.stringify({ player_id, delta }),
        }),

  setTurn: (player_index: number) =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.setTurn(player_index))
      : request<GameStateView>('/api/game/set-turn', {
          method: 'POST',
          body: JSON.stringify({ player_index }),
        }),

  finishGame: () =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.finishGame())
      : request<GameStateView>('/api/game/finish', { method: 'POST' }),

  resetGame: () =>
    activeMode === 'browser'
      ? Promise.resolve(localEngine.resetGame())
      : request<GameStateView>('/api/game/reset', { method: 'POST' }),
};
