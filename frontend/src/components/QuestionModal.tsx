import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Pause, Play, XCircle } from 'lucide-react';
import { getCategoryTheme } from '../categoryThemes';
import { sound } from '../sound';
import type { ActiveQuestionView, PlayerState } from '../types';

const LETTERS = ['A', 'B', 'C', 'D'];

interface QuestionModalProps {
  question: ActiveQuestionView;
  players: PlayerState[];
  timerSeconds: number | null;
  soundEnabled: boolean;
  cardNumber?: number;
  categoryTotal?: number;
  categoryIndex?: number;
  onSubmitAnswer: (choiceIndex: number | null) => void;
  onContinue: () => void;
  busy: boolean;
}

export function QuestionModal({
  question,
  players,
  timerSeconds,
  soundEnabled,
  cardNumber = 1,
  categoryTotal = 1,
  categoryIndex = 0,
  onSubmitAnswer,
  onContinue,
  busy,
}: QuestionModalProps) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(timerSeconds);
  const [paused, setPaused] = useState(false);
  const timeoutSubmittedRef = useRef(false);

  const answeringPlayer = players.find((p) => p.id === question.answering_player_id);
  const theme = getCategoryTheme(question.category_id, categoryIndex);

  useEffect(() => {
    if (
      timerSeconds === null ||
      secondsLeft === null ||
      paused ||
      question.resolved ||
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
    busy,
    onSubmitAnswer,
    soundEnabled,
  ]);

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
        e.preventDefault();
        onSubmitAnswer(idx);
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
  const pointsDisplay = question.points;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="active-q-prompt">
      <div className="ceramic-box question-modal">
        <div
          className="q-card-ribbon"
          data-pattern={theme.pattern}
          style={{
            ['--cat-bg' as string]: theme.bg,
            ['--cat-ink' as string]: theme.ink,
            ['--cat-accent' as string]: theme.accent,
          }}
        >
          <div className="q-ribbon-left">
            <span className="q-ribbon-emoji" aria-hidden="true">
              {question.category_icon}
            </span>
            <span className="q-category-name">{question.category_name}</span>
            <span className="q-card-index">
              CARD {cardNumber}/{categoryTotal}
            </span>
          </div>

          <div className="q-ribbon-right">
            <span className="q-points-tag">+{pointsDisplay} PTS</span>
            {answeringPlayer && (
              <span className="q-player-pill">
                <span aria-hidden="true">{answeringPlayer.avatar}</span>
                <span>{answeringPlayer.name}&apos;s turn</span>
              </span>
            )}
          </div>
        </div>

        <div className="q-card-body">
          {timerSeconds !== null && !question.resolved && (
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
              const isCorrect = question.resolved && question.correct_index === idx;
              const isWrongPick =
                question.resolved &&
                question.selected_index === idx &&
                question.correct_index !== idx;

              const classNames = [
                'choice-btn',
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
                  data-choice-idx={idx}
                  className={classNames}
                  disabled={busy || question.resolved}
                  onClick={() => onSubmitAnswer(idx)}
                >
                  <span className="choice-letter">{LETTERS[idx]}</span>
                  <span className="choice-text">{choiceText}</span>
                </button>
              );
            })}
          </div>

          {question.resolved && (
            <>
              <div className={`resolution-box ${question.was_correct ? 'success' : 'miss'}`}>
                <p className="resolution-headline">
                  {question.was_correct ? (
                    <CheckCircle2
                      size={20}
                      style={{ verticalAlign: '-3px', marginRight: '0.45rem', color: '#0E4D2F' }}
                    />
                  ) : (
                    <XCircle
                      size={20}
                      style={{ verticalAlign: '-3px', marginRight: '0.45rem', color: '#A3160E' }}
                    />
                  )}
                  {question.outcome_message}
                </p>
                {question.explanation && (
                  <p className="resolution-explanation">{question.explanation}</p>
                )}
              </div>

              <div className="resolution-footer">
                <span className="shortcut-hint">PRESS ENTER TO RETURN TO STAGE</span>
                <button
                  id="continue-board-btn"
                  type="button"
                  className="btn btn-lime"
                  disabled={busy}
                  onClick={onContinue}
                >
                  Back to Stage
                  <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}

          {!question.resolved && (
            <div className="resolution-footer">
              <span className="shortcut-hint">SHORTCUTS: KEYS A–D OR 1–4</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
