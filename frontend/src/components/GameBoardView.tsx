import { Flame, Trophy } from 'lucide-react';
import type { GameStateView } from '../types';

interface GameBoardViewProps {
  game: GameStateView;
  canUseHostControls: boolean;
  onSelectCell: (cellId: string) => void;
  onAdjustScore: (playerId: string, delta: number) => void;
  onSetTurn: (playerIndex: number) => void;
  onFinishEarly: () => void;
  busy: boolean;
}

export function GameBoardView({
  game,
  canUseHostControls,
  onSelectCell,
  onAdjustScore,
  onSetTurn,
  onFinishEarly,
  busy,
}: GameBoardViewProps) {
  const activePlayer = game.players[game.current_player_index];

  const getPlayerById = (id: string | null) =>
    id ? game.players.find((p) => p.id === id) : undefined;

  return (
    <section aria-label="Quiz Board">
      {/* Scoreboard Strip */}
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
              style={{ cursor: canPassTurn ? 'pointer' : 'default' }}
            >
              <div className="player-score-top">
                <div className="player-id-group">
                  <span
                    className="player-avatar-dot"
                    style={{ background: `${player.color}28` }}
                    aria-hidden="true"
                  >
                    {player.avatar}
                  </span>
                  <span className="player-card-name">{player.name}</span>
                </div>
                {isActive && <span className="turn-tag">Picking</span>}
              </div>

              <div className="player-score-bottom">
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem' }}>
                  <span className="player-points">{player.score}</span>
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
                      onClick={() => onAdjustScore(player.id, -50)}
                      title="Subtract 50 points"
                      disabled={busy}
                    >
                      −50
                    </button>
                    <button
                      id={`score-plus-${player.id}`}
                      type="button"
                      className="mini-adjust"
                      onClick={() => onAdjustScore(player.id, 50)}
                      title="Add 50 points"
                      disabled={busy}
                    >
                      +50
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Turn Status Bar */}
      <div className="board-status-bar">
        <div className="turn-announcement">
          {activePlayer ? (
            <>
              <span aria-hidden="true">{activePlayer.avatar}</span>{' '}
              <strong>{activePlayer.name}</strong>&apos;s pick — choose a category &amp; point value
            </>
          ) : (
            'Pick a tile to begin'
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <span className="board-progress">
            {game.answered_cells} / {game.total_cells} played
          </span>
          {canUseHostControls && game.answered_cells > 0 && (
            <button
              id="finish-early-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onFinishEarly}
              disabled={busy}
            >
              <Trophy size={14} />
              Crown Winner
            </button>
          )}
        </div>
      </div>

      {/* Jeopardy-Lite Board */}
      <div
        className="jeopardy-board"
        style={{ ['--board-cols' as string]: Math.max(1, game.categories.length) }}
      >
        {game.categories.map((cat) => {
          const cells = game.board
            .filter((cell) => cell.category_id === cat.id)
            .sort((a, b) => a.row_index - b.row_index);

          return (
            <div key={cat.id} className="board-column">
              <div className="category-header-tile">
                <span className="category-header-icon" aria-hidden="true">
                  {cat.icon}
                </span>
                <span className="category-header-name">{cat.name}</span>
              </div>

              {cells.map((cell) => {
                const answered = cell.status === 'answered';
                const winner = getPlayerById(cell.answered_by_player_id);

                return (
                  <button
                    key={cell.cell_id}
                    id={`board-cell-${cell.cell_id}`}
                    type="button"
                    className={`board-cell-btn ${answered ? 'answered' : ''}`}
                    disabled={answered || busy}
                    onClick={() => onSelectCell(cell.cell_id)}
                    aria-label={
                      answered
                        ? `${cat.name} for ${cell.points}, already played`
                        : `Select ${cat.name} for ${cell.points} points`
                    }
                  >
                    {answered ? (
                      winner ? (
                        <span className="cell-winner-pill">
                          <span>{winner.avatar}</span>
                          <span>{winner.name}</span>
                        </span>
                      ) : (
                        <span>—</span>
                      )
                    ) : (
                      <span>{cell.points}</span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
