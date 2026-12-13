import { useState } from 'react';
import { KeyRound, Lock, ShieldCheck, Trash2, Unlock, X } from 'lucide-react';
import { api } from '../api';
import type { HostAuthStatus } from '../types';

interface HostAuthModalProps {
  auth: HostAuthStatus;
  onAuthUpdated: (next: HostAuthStatus) => void;
  onAuthenticated?: () => void;
  onClose: () => void;
}

export function HostAuthModal({
  auth,
  onAuthUpdated,
  onAuthenticated,
  onClose,
}: HostAuthModalProps) {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [showChangeForm, setShowChangeForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim().length < 4) {
      setError('Passcode must be at least 4 characters long.');
      return;
    }
    if (passcode.trim() !== confirmPasscode.trim()) {
      setError('Passcodes do not match.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await api.setupPasscode(passcode);
      onAuthUpdated(next);
      setPasscode('');
      setConfirmPasscode('');
      setNotice('Host passcode saved and unlocked.');
      onAuthenticated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set passcode');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const next = await api.loginHost(passcode);
      onAuthUpdated(next);
      setPasscode('');
      if (onAuthenticated) {
        onAuthenticated();
      } else {
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect host passcode');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    setError(null);
    try {
      const next = await api.logoutHost();
      onAuthUpdated(next);
      setNotice('Host mode locked.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to lock host mode');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleGateAll = async () => {
    setBusy(true);
    setError(null);
    try {
      const next = await api.setGateAll(!auth.gate_all);
      onAuthUpdated(next);
      setNotice(
        next.gate_all
          ? 'Entire app will require the host passcode when locked.'
          : 'Only Question Studio & host controls are locked when signed out.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update lock mode');
    } finally {
      setBusy(false);
    }
  };

  const handleChangePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPasscode.trim().length < 4) {
      setError('New passcode must be at least 4 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await api.changePasscode(newPasscode);
      onAuthUpdated(next);
      setNewPasscode('');
      setShowChangeForm(false);
      setNotice('Host passcode updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update passcode');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveLocalPasscode = async () => {
    setBusy(true);
    setError(null);
    try {
      const next = await api.clearLocalPasscode();
      onAuthUpdated(next);
      setNotice('Local host passcode removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove passcode');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Host Authentication">
      <div className="parchment-panel auth-modal">
        <div className="auth-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span className="auth-badge-icon" aria-hidden="true">
              {!auth.configured ? (
                <KeyRound size={18} />
              ) : auth.authenticated ? (
                <Unlock size={18} />
              ) : (
                <Lock size={18} />
              )}
            </span>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.25rem' }}>
                {!auth.configured
                  ? 'Set Host Passcode'
                  : auth.authenticated
                    ? 'Host Mode Unlocked'
                    : 'Host Sign In'}
              </h2>
              <p className="panel-hint" style={{ margin: '0.1rem 0 0' }}>
                {auth.mode === 'backend'
                  ? 'Connected to Rust Backend'
                  : 'GitHub Pages · Browser Mode'}
              </p>
            </div>
          </div>
          <button
            id="close-auth-modal-btn"
            type="button"
            className="btn btn-light btn-icon"
            onClick={onClose}
            aria-label="Close Host Auth"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="alert-banner" role="alert" style={{ marginBottom: '1rem' }}>
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div
            className="lore-tip-banner"
            style={{
              background: 'var(--accent-pine-soft)',
              borderColor: 'hsla(150, 56%, 34%, 0.3)',
            }}
          >
            {notice}
          </div>
        )}

        {/* Case 1: Not yet configured */}
        {!auth.configured && (
          <form onSubmit={handleSetup} className="auth-form">
            <p className="auth-description">
              Set a simple Host Passcode to protect Question Studio answers, custom category edits,
              and live host controls (<code>±50</code> score tweaks, turn overrides, and early game
              finish).
            </p>
            <div className="field-group">
              <label className="field-label" htmlFor="setup-passcode-input">
                Host Passcode (min 4 characters)
              </label>
              <input
                id="setup-passcode-input"
                type="password"
                autoFocus
                required
                minLength={4}
                className="text-input"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="e.g. santa2026"
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="setup-confirm-input">
                Confirm Passcode
              </label>
              <input
                id="setup-confirm-input"
                type="password"
                required
                minLength={4}
                className="text-input"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="Re-enter passcode"
              />
            </div>
            <button
              id="setup-passcode-submit-btn"
              type="submit"
              className="btn btn-primary"
              disabled={busy}
            >
              <ShieldCheck size={16} />
              {busy ? 'Saving…' : 'Enable Host Passcode'}
            </button>
          </form>
        )}

        {/* Case 2: Configured & locked */}
        {auth.configured && !auth.authenticated && (
          <form onSubmit={handleLogin} className="auth-form">
            <p className="auth-description">
              Enter your Host Passcode to open Question Studio, view answer keys, or adjust live
              scores.
            </p>
            <div className="field-group">
              <label className="field-label" htmlFor="login-passcode-input">
                Host Passcode
              </label>
              <input
                id="login-passcode-input"
                type="password"
                autoFocus
                required
                className="text-input"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter passcode…"
              />
            </div>
            <button
              id="login-passcode-submit-btn"
              type="submit"
              className="btn btn-primary"
              disabled={busy}
            >
              <Unlock size={16} />
              {busy ? 'Checking…' : 'Unlock Host Mode'}
            </button>
          </form>
        )}

        {/* Case 3: Configured & unlocked */}
        {auth.configured && auth.authenticated && (
          <div className="auth-form">
            <div className="toggle-row">
              <div className="toggle-copy">
                <span className="toggle-title">Lock Entire App When Signed Out</span>
                <span className="toggle-sub">
                  Requires the passcode before anyone can even view the lobby or board.
                </span>
              </div>
              <button
                id="host-gate-all-switch"
                type="button"
                role="switch"
                aria-checked={auth.gate_all}
                className={`switch ${auth.gate_all ? 'on' : ''}`}
                onClick={handleToggleGateAll}
                disabled={busy}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
              <button
                id="host-lock-btn"
                type="button"
                className="btn btn-primary"
                onClick={handleLogout}
                disabled={busy}
              >
                <Lock size={15} />
                Lock Host Mode
              </button>

              {!auth.managed_by_env && (
                <button
                  id="toggle-change-passcode-btn"
                  type="button"
                  className="btn btn-light"
                  onClick={() => setShowChangeForm((s) => !s)}
                  disabled={busy}
                >
                  <KeyRound size={15} />
                  Change Passcode
                </button>
              )}

              {!auth.managed_by_env && auth.mode === 'browser' && (
                <button
                  id="remove-local-passcode-btn"
                  type="button"
                  className="btn btn-danger-soft"
                  onClick={handleRemoveLocalPasscode}
                  disabled={busy}
                >
                  <Trash2 size={15} />
                  Remove Passcode
                </button>
              )}
            </div>

            {showChangeForm && !auth.managed_by_env && (
              <form
                onSubmit={handleChangePasscode}
                className="question-editor-card"
                style={{ margin: 0 }}
              >
                <div className="field-group" style={{ marginBottom: '0.75rem' }}>
                  <label className="field-label" htmlFor="new-passcode-input">
                    New Host Passcode (min 4 chars)
                  </label>
                  <input
                    id="new-passcode-input"
                    type="password"
                    required
                    minLength={4}
                    className="text-input"
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    placeholder="Enter new passcode"
                  />
                </div>
                <button
                  id="save-new-passcode-btn"
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                >
                  Save New Passcode
                </button>
              </form>
            )}
          </div>
        )}

        <p className="auth-tip">
          Tip: Set a <code>HOST_PASSCODE</code>{' '}
          {auth.mode === 'backend' ? 'environment variable' : 'GitHub Actions secret'} to enforce
          the same host passcode across all devices.
        </p>
      </div>
    </div>
  );
}
