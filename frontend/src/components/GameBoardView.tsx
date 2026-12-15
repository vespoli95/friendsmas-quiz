import { ArrowRight, Flame, Trophy } from 'lucide-react';
import { getCategoryTheme } from '../categoryThemes';
import type { GameStateView } from '../types';

interface GameBoardViewProps {
  game: GameStateView;
  canUseHostControls: boolean;
  onSelectCategory: (categoryId: string) => void;
  onAdjustScore: (playerId: string, delta: number) => void;
  onSetTurn: (playerIndex: number) => void;
  onFinishEarly: () => void;
  busy: boolean;
}

export function GameBoardView({
  game,
  canUseHostControls,
  onSelectCategory,
  onAdjustScore,
  onSetTurn,
  onFinishEarly,
  busy,
}: GameBoardViewProps) {
  const activePlayer = game.players[game.current_player_index];
  const adjustStep = Math.max(1, Math.round(game.config.points_per_question / 2));

  const getPlayerById = (id: string | null) =>
    id ? game.players.find((p) => p.id === id) : undefined;

  return (
    <section aria-label="Quiz Table">
      {/* Contestant Podium Strip with Arcade LED Readouts */}
      <div className="scoreboard-strip" role="region" aria-label="Player Scores">
        {game.players.map((player, index) => {
          const isActive = index === game.current_player_index;
          const canPassTurn = canUseHostControls && !isActive && !busy;
          return (
            <div
              key={player.id}
              id={`scoreboard-player-${player.id}`}
              className={`player-score-card ${isActive ? 'active-turn' : ''}`}
              onClick={() => {
                if (canPassTurn) onSetTurn(index);
              }}
              title={
                isActive
                  ? 'Current player picking'
                  : canUseHostControls
                    ? 'Click to pass turn to this player'
                    : undefined
              }
              style={{
                ['--player-accent' as string]: player.color,
                cursor: canPassTurn ? 'pointer' : 'default',
              }}
            >
              <div className="player-score-top">
                <div className="player-id-group">
                  <span
                    className="player-avatar-dot"
                    style={{ background: player.color }}
                    aria-hidden="true"
                  >
                    {player.avatar}
                  </span>
                  <span className="player-card-name">{player.name}</span>
                </div>
                {isActive && <span className="turn-tag">★ ON STAGE</span>}
              </div>

              <div className="player-score-bottom">
                <div className="led-score-group">
                  <span className="led-score-screen">{player.score}</span>
                  {player.current_streak >= 2 && (
                    <span className="streak-badge" title="Current answer streak">
                      <Flame size={12} style={{ verticalAlign: '-1px' }} /> {player.current_streak}
                    </span>
                  )}
                </div>

                {canUseHostControls && (
                  <div
                    className="player-mini-controls"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      id={`score-minus-${player.id}`}
                      type="button"
                      className="mini-adjust"
                      onClick={() => onAdjustScore(player.id, -adjustStep)}
                      title={`Subtract ${adjustStep} points`}
                      disabled={busy}
                    >
                      −{adjustStep}
                    </button>
                    <button
                      id={`score-plus-${player.id}`}
                      type="button"
                      className="mini-adjust"
                      onClick={() => onAdjustScore(player.id, adjustStep)}
                      title={`Add ${adjustStep} points`}
                      disabled={busy}
                    >
                      +{adjustStep}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Turn Chyron Banner */}
      <div className="table-status-bar">
        <div className="turn-announcement">
          {activePlayer ? (
            <>
              <span
                className="chyron-avatar"
                style={{ background: activePlayer.color }}
                aria-hidden="true"
              >
                {activePlayer.avatar}
              </span>
              <span>
                <strong>{activePlayer.name}</strong>&apos;s turn — Rip a foil pack to draw!
              </span>
            </>
          ) : (
            <span>Pick a foil pack to draw a card</span>
          )}
        </div>
        <div className="table-status-right">
          <span className="board-progress">
            {String(game.answered_cells).padStart(2, '0')} /{' '}
            {String(game.total_cells).padStart(2, '0')} PLAYED
          </span>
          {canUseHostControls && game.answered_cells > 0 && (
            <button
              id="finish-early-btn"
              type="button"
              className="btn btn-gold btn-sm"
              onClick={onFinishEarly}
              disabled={busy}
            >
              <Trophy size={14} />
              Crown Winner
            </button>
          )}
        </div>
      </div>

      {/* Collectible Foil-Pack Category Decks */}
      <div className="deck-grid">
        {game.categories.map((cat, idx) => {
          const cells = game.board
            .filter((cell) => cell.category_id === cat.id)
            .sort((a, b) => a.row_index - b.row_index);

          const remaining = cells.filter((c) => c.status === 'available').length;
          const depleted = remaining === 0;
          const stackDepth = remaining >= 3 ? 3 : remaining;
          const theme = getCategoryTheme(cat.id, idx);

          const winners = cells
            .map((c) => getPlayerById(c.answered_by_player_id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p));

          return (
            <button
              key={cat.id}
              id={`category-deck-${cat.id}`}
              type="button"
              className={`category-deck-btn ${depleted ? 'depleted' : ''}`}
              data-stack={stackDepth}
              data-pattern={theme.pattern}
              style={{
                ['--cat-bg' as string]: theme.bg,
                ['--cat-ink' as string]: theme.ink,
                ['--cat-accent' as string]: theme.accent,
              }}
              disabled={depleted || busy}
              onClick={() => onSelectCategory(cat.id)}
              aria-label={
                depleted
                  ? `${cat.name} deck is empty`
                  : `Draw next ${cat.name} question (${remaining} of ${cells.length} cards left)`
              }
            >
              <span className="deck-crimp-top" aria-hidden="true" />

              <div className="deck-top-row">
                <span className="deck-counter-chip">
                  {depleted
                    ? '00 LEFT'
                    : `${String(remaining).padStart(2, '0')} / ${String(cells.length).padStart(2, '0')}`}
                </span>
                <span className="deck-suit" aria-hidden="true">
                  {theme.suit}
                </span>
              </div>

              <div className="deck-center">
                <span className="deck-medallion" aria-hidden="true">
                  <span className="deck-icon">{cat.icon}</span>
                </span>
                <span className="deck-title">{cat.name}</span>
                {cat.tagline && <span className="deck-tagline">{cat.tagline}</span>}
              </div>

              <div className="deck-footer">
                <div className="deck-pips" aria-hidden="true">
                  {cells.map((cell) => (
                    <span
                      key={cell.cell_id}
                      className={`deck-pip ${cell.status === 'answered' ? 'played' : ''}`}
                    />
                  ))}
                </div>

                {depleted ? (
                  <div className="deck-depleted-bar">
                    <span className="deck-cleared-stamp">CLEARED!</span>
                    {winners.length > 0 && (
                      <div className="deck-winners-row">
                        {winners.map((w, wIdx) => (
                          <span key={`${w.id}-${wIdx}`} title={w.name}>
                            {w.avatar}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="deck-action-bar">
                    <span>RIP PACK</span>
                    <ArrowRight size={14} strokeWidth={2.8} />
                  </div>
                )}
              </div>

              <span className="deck-crimp-bottom" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
