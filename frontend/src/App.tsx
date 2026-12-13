import { useCallback, useEffect, useState } from 'react';
import {
  KeyRound,
  Lock,
  RotateCcw,
  SlidersHorizontal,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { api } from './api';
import { GameBoardView } from './components/GameBoardView';
import { HostAuthModal } from './components/HostAuthModal';
import { LobbyView } from './components/LobbyView';
import { QuestionModal } from './components/QuestionModal';
import { StudioModal } from './components/StudioModal';
import { VictoryView } from './components/VictoryView';
import { sound } from './sound';
import type {
  GameConfig,
  GameStateView,
  HostAuthStatus,
  PublicPackSummary,
  QuizPack,
} from './types';

export default function App() {
  const [auth, setAuth] = useState<HostAuthStatus | null>(null);
  const [publicPack, setPublicPack] = useState<PublicPackSummary | null>(null);
  const [studioPack, setStudioPack] = useState<QuizPack | null>(null);
  const [game, setGame] = useState<GameStateView | null>(null);
  const [draftConfig, setDraftConfig] = useState<GameConfig | null>(null);

  const [studioOpen, setStudioOpen] = useState(false);
  const [studioCategoryId, setStudioCategoryId] = useState<string | undefined>(undefined);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingStudio, setPendingStudio] = useState<{ open: boolean; categoryId?: string }>({
    open: false,
  });

  const [gatePasscode, setGatePasscode] = useState('');
  const [gateBusy, setGateBusy] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAppData = useCallback(async () => {
    const [loadedPack, loadedGame] = await Promise.all([api.getPublicPack(), api.getGame()]);
    setPublicPack(loadedPack);
    setGame(loadedGame);
    setDraftConfig((prev) => prev ?? loadedGame.config);
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        await api.init();
        const authStatus = await api.getAuthStatus();
        if (!active) return;
        setAuth(authStatus);

        if (authStatus.configured && authStatus.gate_all && !authStatus.authenticated) {
          return;
        }

        await loadAppData();
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to initialize Friendsmas Trivia.');
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, [loadAppData]);

  useEffect(() => {
    if (game?.phase === 'lobby' || game?.phase === 'board' || game?.phase === 'finished') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [game?.phase]);

  const isLockedGate = Boolean(auth?.configured && auth.gate_all && !auth.authenticated);
  const canUseHostControls = !auth?.configured || Boolean(auth?.authenticated);

  const runAction = async (
    fn: () => Promise<GameStateView>,
    onDone?: (next: GameStateView) => void
  ) => {
    setBusy(true);
    setError(null);
    try {
      const next = await fn();
      setGame(next);
      onDone?.(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const handleStartGame = () => {
    if (!draftConfig) return;
    runAction(() => api.startGame(draftConfig), () => sound.selectTile(soundEnabled));
  };

  const handleSelectCell = (cellId: string) => {
    sound.selectTile(soundEnabled);
    runAction(() => api.selectCell(cellId));
  };

  const handleSubmitAnswer = (choiceIndex: number | null) => {
    runAction(
      () => api.submitAnswer(choiceIndex),
      (next) => {
        if (next.active_question?.was_correct === true) {
          sound.correct(soundEnabled);
        } else if (next.active_question?.was_correct === false) {
          sound.wrong(soundEnabled);
        }
      }
    );
  };

  const handlePickStealer = (playerId: string) => {
    sound.selectTile(soundEnabled);
    runAction(() => api.pickStealer(playerId));
  };

  const handleSkipSteal = () => {
    runAction(() => api.skipSteal());
  };

  const handleContinue = () => {
    runAction(
      () => api.continueGame(),
      (next) => {
        if (next.phase === 'finished') {
          sound.victory(soundEnabled);
        }
      }
    );
  };

  const handleAdjustScore = (playerId: string, delta: number) => {
    runAction(() => api.adjustScore(playerId, delta));
  };

  const handleSetTurn = (playerIndex: number) => {
    runAction(() => api.setTurn(playerIndex));
  };

  const handleFinishEarly = () => {
    runAction(
      () => api.finishGame(),
      () => sound.victory(soundEnabled)
    );
  };

  const handleResetToLobby = () => {
    runAction(
      () => api.resetGame(),
      (next) => setDraftConfig(next.config)
    );
  };

  const openStudioNow = async (categoryId?: string) => {
    setBusy(true);
    setError(null);
    try {
      const fullPack = await api.getPack();
      setStudioPack(fullPack);
      setStudioCategoryId(categoryId);
      setStudioOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open Question Studio.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenStudio = (categoryId?: string) => {
    if (auth?.configured && !auth.authenticated) {
      setPendingStudio({ open: true, categoryId });
      setAuthModalOpen(true);
      return;
    }
    void openStudioNow(categoryId);
  };

  const handleAuthUpdated = (nextAuth: HostAuthStatus) => {
    setAuth(nextAuth);
    if (!nextAuth.authenticated) {
      setStudioOpen(false);
      setStudioPack(null);
    } else if (!publicPack || !game) {
      void loadAppData();
    }
  };

  const handleAuthSuccess = () => {
    setAuthModalOpen(false);
    if (pendingStudio.open) {
      const targetCat = pendingStudio.categoryId;
      setPendingStudio({ open: false });
      void openStudioNow(targetCat);
    }
  };

  const handleGateUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateBusy(true);
    setGateError(null);
    try {
      const next = await api.loginHost(gatePasscode);
      setGatePasscode('');
      setAuth(next);
      await loadAppData();
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Incorrect host passcode');
    } finally {
      setGateBusy(false);
    }
  };

  const handlePackUpdated = async (updatedPack: QuizPack) => {
    setStudioPack(updatedPack);
    try {
      const summary = await api.getPublicPack();
      const prevIds = new Set(publicPack?.categories.map((c) => c.id) ?? []);
      setPublicPack(summary);
      setDraftConfig((prev) => {
        if (!prev) return prev;
        const validIds = summary.categories.map((c) => c.id);
        const kept = prev.selected_category_ids.filter((id) => validIds.includes(id));
        const newlyAdded = validIds.filter((id) => !prevIds.has(id));
        const merged = Array.from(new Set([...kept, ...newlyAdded]));
        return {
          ...prev,
          selected_category_ids: merged.length > 0 ? merged : validIds,
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh pack summary.');
    }
  };

  const modeLabel =
    auth?.mode === 'backend'
      ? 'Rust Server'
      : auth?.mode === 'browser'
        ? 'Browser Mode'
        : 'Starting…';

  const authBtnLabel = !auth?.configured
    ? 'Set Host PIN'
    : auth.authenticated
      ? 'Host Unlocked'
      : 'Host Locked';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            🎄
          </div>
          <div>
            <p className="brand-title font-display">{publicPack?.title ?? 'Friendsmas Trivia'}</p>
            <p className="brand-subtitle">
              {game?.phase === 'board' || game?.phase === 'question'
                ? `Live Game Night · ${modeLabel}`
                : `Configurable Holiday Quiz · ${modeLabel}`}
            </p>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            id="toggle-sound-btn"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setSoundEnabled((s) => !s)}
            title={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>

          {auth && (
            <button
              id="host-auth-btn"
              type="button"
              className={`btn btn-sm ${
                !auth.configured
                  ? 'btn-ghost'
                  : auth.authenticated
                    ? 'btn-gold'
                    : 'btn-primary'
              }`}
              onClick={() => {
                setPendingStudio({ open: false });
                setAuthModalOpen(true);
              }}
            >
              {!auth.configured ? (
                <KeyRound size={15} />
              ) : auth.authenticated ? (
                <Unlock size={15} />
              ) : (
                <Lock size={15} />
              )}
              {authBtnLabel}
            </button>
          )}

          {!isLockedGate && (
            <button
              id="topbar-studio-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => handleOpenStudio()}
            >
              <SlidersHorizontal size={15} />
              Question Studio
            </button>
          )}

          {!isLockedGate && game && game.phase !== 'lobby' && (
            <button
              id="topbar-lobby-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleResetToLobby}
              disabled={busy}
            >
              <RotateCcw size={15} />
              New Setup
            </button>
          )}
        </div>
      </header>

      <main className="main-container">
        {error && (
          <div className="alert-banner" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setError(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        {isLockedGate ? (
          <section className="gate-wrapper" aria-label="Host Passcode Gate">
            <div className="parchment-panel gate-card">
              <div className="gate-icon" aria-hidden="true">
                <Lock size={28} />
              </div>
              <h1 style={{ margin: '0 0 0.45rem', fontSize: '1.9rem' }}>Friendsmas Trivia</h1>
              <p className="panel-hint" style={{ margin: '0 0 1.35rem' }}>
                Enter the Host Passcode to unlock tonight&apos;s game board.
              </p>

              {gateError && (
                <div className="alert-banner" role="alert" style={{ marginBottom: '1rem' }}>
                  <span>{gateError}</span>
                </div>
              )}

              <form onSubmit={handleGateUnlock} className="auth-form">
                <input
                  id="gate-passcode-input"
                  type="password"
                  autoFocus
                  required
                  className="text-input"
                  value={gatePasscode}
                  onChange={(e) => setGatePasscode(e.target.value)}
                  placeholder="Enter host passcode…"
                  aria-label="Host Passcode"
                />
                <button
                  id="gate-unlock-btn"
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={gateBusy}
                >
                  <Unlock size={18} />
                  {gateBusy ? 'Unlocking…' : 'Unlock Game'}
                </button>
              </form>
            </div>
          </section>
        ) : !publicPack || !game || !draftConfig ? (
          <div
            className="spruce-panel panel-section"
            style={{ textAlign: 'center', padding: '3rem' }}
          >
            <h2 className="font-display">Loading Friendsmas Trivia…</h2>
            <p className="panel-hint">Checking backend status and loading categories.</p>
          </div>
        ) : game.phase === 'lobby' ? (
          <LobbyView
            pack={publicPack}
            config={draftConfig}
            onChangeConfig={setDraftConfig}
            onStartGame={handleStartGame}
            onOpenStudio={handleOpenStudio}
            busy={busy}
          />
        ) : game.phase === 'finished' ? (
          <VictoryView
            game={game}
            onPlayAgain={handleStartGame}
            onBackToLobby={handleResetToLobby}
            busy={busy}
          />
        ) : (
          <GameBoardView
            game={game}
            canUseHostControls={canUseHostControls}
            onSelectCell={handleSelectCell}
            onAdjustScore={handleAdjustScore}
            onSetTurn={handleSetTurn}
            onFinishEarly={handleFinishEarly}
            busy={busy}
          />
        )}
      </main>

      {game?.phase === 'question' && game.active_question && !isLockedGate && (
        <QuestionModal
          question={game.active_question}
          players={game.players}
          timerSeconds={game.config.timer_seconds}
          soundEnabled={soundEnabled}
          onSubmitAnswer={handleSubmitAnswer}
          onPickStealer={handlePickStealer}
          onSkipSteal={handleSkipSteal}
          onContinue={handleContinue}
          busy={busy}
        />
      )}

      {studioOpen && studioPack && (
        <StudioModal
          pack={studioPack}
          initialCategoryId={studioCategoryId}
          onPackUpdated={handlePackUpdated}
          onClose={() => setStudioOpen(false)}
        />
      )}

      {authModalOpen && auth && (
        <HostAuthModal
          auth={auth}
          onAuthUpdated={handleAuthUpdated}
          onAuthenticated={handleAuthSuccess}
          onClose={() => {
            setPendingStudio({ open: false });
            setAuthModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
