import { RotateCcw, Settings2, Trophy } from 'lucide-react';
import type { GameStateView } from '../types';

interface VictoryViewProps {
  game: GameStateView;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  busy: boolean;
}

export function VictoryView({ game, onPlayAgain, onBackToLobby, busy }: VictoryViewProps) {
  const ranked = [...game.players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.correct_count - a.correct_count;
  });

  const winner = ranked[0];
  const second = ranked[1];
  const third = ranked[2];

  const streakLeader = [...game.players].sort((a, b) => b.best_streak - a.best_streak)[0];
  const stealLeader = [...game.players].sort((a, b) => b.steals_count - a.steals_count)[0];
  const sharpShooter = [...game.players]
    .filter((p) => p.correct_count + p.wrong_count > 0)
    .sort((a, b) => {
      const accA = a.correct_count / (a.correct_count + a.wrong_count);
      const accB = b.correct_count / (b.correct_count + b.wrong_count);
      return accB - accA;
    })[0];

  return (
    <section className="victory-container" aria-label="Final Results">
      <div style={{ color: 'var(--accent-gold)', fontSize: '2rem', marginBottom: '0.2rem' }}>
        <Trophy size={38} />
      </div>
      <h1 className="victory-title">
        {winner ? `${winner.avatar} ${winner.name} Wins Friendsmas!` : 'Friendsmas Trivia Complete!'}
      </h1>
      <p style={{ color: 'var(--text-light-muted)', margin: 0 }}>
        {game.answered_cells} {game.answered_cells === 1 ? 'question' : 'questions'} played across{' '}
        {game.categories.length} {game.categories.length === 1 ? 'category' : 'categories'}
      </p>

      {/* Top 3 Podium */}
      <div className="podium-grid">
        {second && (
          <div className="podium-place second">
            <span className="podium-rank">2nd Place</span>
            <span className="podium-avatar" aria-hidden="true">
              {second.avatar}
            </span>
            <span className="podium-name">{second.name}</span>
            <span className="podium-score">{second.score} pts</span>
          </div>
        )}

        {winner && (
          <div className="podium-place first">
            <span className="podium-rank">Champion</span>
            <span className="podium-avatar" aria-hidden="true">
              {winner.avatar}
            </span>
            <span className="podium-name">{winner.name}</span>
            <span className="podium-score">{winner.score} pts</span>
          </div>
        )}

        {third && (
          <div className="podium-place third">
            <span className="podium-rank">3rd Place</span>
            <span className="podium-avatar" aria-hidden="true">
              {third.avatar}
            </span>
            <span className="podium-name">{third.name}</span>
            <span className="podium-score">{third.score} pts</span>
          </div>
        )}
      </div>

      {/* Party Superlatives */}
      <div className="awards-strip">
        {streakLeader && streakLeader.best_streak >= 2 && (
          <div className="award-card">
            <div className="award-label">Hot Streak Award</div>
            <div className="award-winner">
              {streakLeader.avatar} {streakLeader.name}
            </div>
            <div className="award-detail">{streakLeader.best_streak} right in a row</div>
          </div>
        )}

        {stealLeader && stealLeader.steals_count > 0 && (
          <div className="award-card">
            <div className="award-label">Holiday Bandit</div>
            <div className="award-winner">
              {stealLeader.avatar} {stealLeader.name}
            </div>
            <div className="award-detail">
              {stealLeader.steals_count} successful steal{stealLeader.steals_count > 1 ? 's' : ''}
            </div>
          </div>
        )}

        {sharpShooter && (
          <div className="award-card">
            <div className="award-label">Sharpshooter</div>
            <div className="award-winner">
              {sharpShooter.avatar} {sharpShooter.name}
            </div>
            <div className="award-detail">
              {Math.round(
                (sharpShooter.correct_count /
                  (sharpShooter.correct_count + sharpShooter.wrong_count)) *
                  100
              )}
              % accuracy ({sharpShooter.correct_count}/
              {sharpShooter.correct_count + sharpShooter.wrong_count})
            </div>
          </div>
        )}
      </div>

      {/* Full Standings Table */}
      <div className="parchment-panel" style={{ overflow: 'hidden', marginBottom: '1.75rem' }}>
        <table className="standings-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Player</th>
              <th>Correct</th>
              <th>Steals</th>
              <th>Best Streak</th>
              <th style={{ textAlign: 'right' }}>Score</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((player, idx) => (
              <tr key={player.id}>
                <td style={{ fontWeight: 700 }}>#{idx + 1}</td>
                <td style={{ fontWeight: 700 }}>
                  {player.avatar} {player.name}
                </td>
                <td>
                  {player.correct_count} / {player.correct_count + player.wrong_count}
                </td>
                <td>{player.steals_count}</td>
                <td>{player.best_streak}</td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
                  {player.score}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
        <button
          id="play-again-btn"
          type="button"
          className="btn btn-primary btn-lg"
          onClick={onPlayAgain}
          disabled={busy}
        >
          <RotateCcw size={18} />
          Play Again (Same Setup)
        </button>
        <button
          id="back-to-lobby-btn"
          type="button"
          className="btn btn-ghost btn-lg"
          onClick={onBackToLobby}
          disabled={busy}
        >
          <Settings2 size={18} />
          Change Players &amp; Rules
        </button>
      </div>
    </section>
  );
}
