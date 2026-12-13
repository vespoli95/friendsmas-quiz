import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Pause, Play, Sparkles, XCircle } from 'lucide-react';
import type { ActiveQuestionView, PlayerState } from '../types';
import { sound } from '../sound';

const LETTERS = ['A', 'B', 'C', 'D'];

interface QuestionModalProps {
  question: ActiveQuestionView;
  players: PlayerState[];
  timerSeconds: number | null;
  soundEnabled: boolean;
  onSubmitAnswer: (choiceIndex: number | null) => void;
  onPickStealer: (playerId: string) => void;
  onSkipSteal: () => void;
  onContinue: () => void;
  busy: boolean;
}

export function QuestionModal({
  question,
  players,
  timerSeconds,
  soundEnabled,
  onSubmitAnswer,
  onPickStealer,
  onSkipSteal,
  onContinue,
  busy,
}: QuestionModalProps) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(timerSeconds);
  const [paused, setPaused] = useState(false);
  const timeoutSubmittedRef = useRef(false);

  const answeringPlayer = players.find((p) => p.id === question.answering_player_id);
  const eligibleStealers = players.filter((p) => !question.attempted_player_ids.includes(p.id));

  // Reset timer when opening a new question or when a stealer is chosen
  useEffect(() => {
    setSecondsLeft(timerSeconds);
    setPaused(false);
    timeoutSubmittedRef.current = false;
  }, [question.cell_id, question.answering_player_id, question.awaiting_steal_pick, timerSeconds]);

  // Countdown tick
  useEffect(() => {
    if (
      timerSeconds === null ||
      secondsLeft === null ||
      paused ||
      question.resolved ||
      question.awaiting_steal_pick ||
      busy
    ) {
      return;
    }

    if (secondsLeft <= 0) {
      if (!timeoutSubmittedRef.current) {
        timeoutSubmittedRef.current = true;
        onSubmitAnswer(null);
      }
      return;
    }

    const timer = window.setTimeout(() => {
      const next = secondsLeft - 1;
      if (next > 0 && next <= 5) {
        sound.tick(soundEnabled);
      }
      setSecondsLeft(next);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [
    timerSeconds,
    secondsLeft,
    paused,
    question.resolved,
    question.awaiting_steal_pick,
    busy,
    onSubmitAnswer,
    soundEnabled,
  ]);

  // Keyboard shortcuts: 1-4 or A-D to answer, Enter/Space to continue when resolved
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (busy) return;
      if (question.resolved) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onContinue();
        }
        return;
      }
      if (question.awaiting_steal_pick) return;

      const key = e.key.toUpperCase();
      const map: Record<string, number> = {
        '1': 0,
        A: 0,
        '2': 1,
        B: 1,
        '3': 2,
        C: 2,
        '4': 3,
        D: 3,
      };
      if (key in map) {
        const idx = map[key];
        if (!question.eliminated_choices.includes(idx)) {
          e.preventDefault();
          onSubmitAnswer(idx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, question, onContinue, onSubmitAnswer]);

  const timerPct =
    timerSeconds && secondsLeft !== null
      ? Math.max(0, Math.min(100, (secondsLeft / timerSeconds) * 100))
      : 100;

  const timerClass = timerPct <= 25 ? 'danger' : timerPct <= 50 ? 'warning' : '';

  const pointsDisplay = question.is_steal_phase ? question.steal_points : question.points;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="active-q-prompt">
      <div className="parchment-panel question-modal">
        <div className="q-modal-header">
          <div className="q-meta-left">
            <span className="q-category-tag">
              <span aria-hidden="true">{question.category_icon}</span>
              <span>{question.category_name}</span>
            </span>
            <span className="q-points-tag">
              {question.is_steal_phase ? `Steal · +${pointsDisplay}` : `${pointsDisplay} pts`}
            </span>
          </div>

          {answeringPlayer && !question.awaiting_steal_pick && (
            <span className="q-player-pill">
              <span aria-hidden="true">{answeringPlayer.avatar}</span>
              <span>
                {question.is_steal_phase
                  ? `${answeringPlayer.name} stealing`
                  : `${answeringPlayer.name}'s turn`}
              </span>
            </span>
          )}
        </div>

        {/* Optional Countdown Timer */}
        {timerSeconds !== null && !question.resolved && !question.awaiting_steal_pick && (
          <div className="timer-row">
            <div className="timer-track" aria-hidden="true">
              <div className={`timer-fill ${timerClass}`} style={{ width: `${timerPct}%` }} />
            </div>
            <span className="timer-digits">{secondsLeft ?? 0}s</span>
            <button
              id="timer-pause-btn"
              type="button"
              className="btn btn-light btn-sm"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume timer' : 'Pause timer'}
            >
              {paused ? <Play size={13} /> : <Pause size={13} />}
              {paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        )}

        <h2 id="active-q-prompt" className="q-prompt">
          {question.prompt}
        </h2>

        <div className="choices-grid">
          {question.choices.map((choiceText, idx) => {
            const isEliminated = question.eliminated_choices.includes(idx) && !question.resolved;
            const isCorrect = question.resolved && question.correct_index === idx;
            const isWrongPick =
              question.resolved &&
              question.selected_index === idx &&
              question.correct_index !== idx;

            const classNames = [
              'choice-btn',
              isEliminated ? 'eliminated' : '',
              isCorrect ? 'correct' : '',
              isWrongPick ? 'wrong' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={idx}
                id={`choice-btn-${idx}`}
                type="button"
                className={classNames}
                disabled={
                  busy || question.resolved || question.awaiting_steal_pick || isEliminated
                }
                onClick={() => onSubmitAnswer(idx)}
              >
                <span className="choice-letter">{LETTERS[idx]}</span>
                <span>{choiceText}</span>
              </button>
            );
          })}
        </div>

        {/* Steal Selection Panel */}
        {question.awaiting_steal_pick && !question.resolved && (
          <div className="steal-panel" role="region" aria-label="Steal Opportunity">
            <p className="steal-title">
              <Sparkles size={16} style={{ verticalAlign: '-2px', marginRight: '0.35rem' }} />
              {question.outcome_message ?? `Steal is open for +${question.steal_points} pts!`}
            </p>
            <div className="steal-players">
              {eligibleStealers.map((p) => (
                <button
                  key={p.id}
                  id={`steal-pick-${p.id}`}
                  type="button"
                  className="btn btn-gold btn-sm"
                  disabled={busy}
                  onClick={() => onPickStealer(p.id)}
                >
                  <span>{p.avatar}</span>
                  <span>{p.name} Steals</span>
                </button>
              ))}
              <button
                id="skip-steal-btn"
                type="button"
                className="btn btn-light btn-sm"
                disabled={busy}
                onClick={onSkipSteal}
              >
                No Steal · Reveal Answer
              </button>
            </div>
          </div>
        )}

        {/* Resolved Feedback & Explanation */}
        {question.resolved && (
          <>
            <div className={`resolution-box ${question.was_correct ? 'success' : 'miss'}`}>
              <p className="resolution-headline">
                {question.was_correct ? (
                  <CheckCircle2
                    size={19}
                    style={{ verticalAlign: '-3px', marginRight: '0.45rem', color: 'var(--accent-pine)' }}
                  />
                ) : (
                  <XCircle
                    size={19}
                    style={{ verticalAlign: '-3px', marginRight: '0.45rem', color: 'var(--accent-crimson)' }}
                  />
                )}
                {question.outcome_message}
              </p>
              {question.explanation && (
                <p className="resolution-explanation">{question.explanation}</p>
              )}
            </div>

            <div className="resolution-footer">
              <span className="shortcut-hint">Tip: Press Enter to return to the board</span>
              <button
                id="continue-board-btn"
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={onContinue}
              >
                Back to Board
                <ArrowRight size={16} />
              </button>
            </div>
          </>
        )}

        {!question.resolved && !question.awaiting_steal_pick && (
          <div className="resolution-footer">
            <span className="shortcut-hint">Shortcuts: keys A–D or 1–4</span>
          </div>
        )}
      </div>
    </div>
  );
}
