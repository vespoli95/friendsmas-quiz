import { Check, Minus, Play, Plus, Shuffle, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { GameConfig, PublicPackSummary } from '../types';

const AVATAR_POOL = ['🎅', '🦌', '⛄', '🎁', '🧝', '🍪', '⭐', '🧣', '🔔', '🐧', '🕯️', '❄️'];
const COLOR_POOL = [
  '#B93848',
  '#2D6A4F',
  '#B6862C',
  '#3A6B8C',
  '#8C4A3A',
  '#4A6B4F',
  '#9E5A63',
  '#5A6C7D',
];

const POINT_PRESETS: { label: string; values: number[] }[] = [
  { label: 'Classic (100–500)', values: [100, 200, 300, 400, 500] },
  { label: 'Double (200–1000)', values: [200, 400, 600, 800, 1000] },
  { label: 'Flat 100', values: [100, 100, 100, 100, 100] },
];

interface LobbyViewProps {
  pack: PublicPackSummary;
  config: GameConfig;
  onChangeConfig: (next: GameConfig) => void;
  onStartGame: () => void;
  onOpenStudio: (categoryId?: string) => void;
  busy: boolean;
}

export function LobbyView({
  pack,
  config,
  onChangeConfig,
  onStartGame,
  onOpenStudio,
  busy,
}: LobbyViewProps) {
  const questionCountByCategory = (catId: string) => pack.question_counts[catId] ?? 0;

  const setPlayerCount = (count: number) => {
    const clamped = Math.max(1, Math.min(12, count));
    const nextPlayers = [...config.players];
    while (nextPlayers.length < clamped) {
      const i = nextPlayers.length;
      nextPlayers.push({
        name: `Player ${i + 1}`,
        avatar: AVATAR_POOL[i % AVATAR_POOL.length],
        color: COLOR_POOL[i % COLOR_POOL.length],
      });
    }
    if (nextPlayers.length > clamped) {
      nextPlayers.length = clamped;
    }
    onChangeConfig({ ...config, players: nextPlayers });
  };

  const updatePlayerName = (index: number, name: string) => {
    const nextPlayers = config.players.map((p, idx) => (idx === index ? { ...p, name } : p));
    onChangeConfig({ ...config, players: nextPlayers });
  };

  const cycleAvatar = (index: number) => {
    const current = config.players[index].avatar;
    const pos = AVATAR_POOL.indexOf(current);
    const nextAvatar = AVATAR_POOL[(pos + 1) % AVATAR_POOL.length];
    const nextPlayers = config.players.map((p, idx) =>
      idx === index ? { ...p, avatar: nextAvatar } : p
    );
    onChangeConfig({ ...config, players: nextPlayers });
  };

  const shufflePlayers = () => {
    const shuffled = [...config.players];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    onChangeConfig({ ...config, players: shuffled });
  };

  const toggleCategory = (catId: string) => {
    const exists = config.selected_category_ids.includes(catId);
    let nextIds: string[];
    if (exists) {
      nextIds = config.selected_category_ids.filter((id) => id !== catId);
    } else {
      // Maintain pack category order
      nextIds = pack.categories
        .map((c) => c.id)
        .filter((id) => id === catId || config.selected_category_ids.includes(id));
    }
    onChangeConfig({ ...config, selected_category_ids: nextIds });
  };

  const handlePointsTextChange = (raw: string) => {
    const parsed = raw
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n > 0);
    if (parsed.length > 0) {
      onChangeConfig({ ...config, point_values: parsed });
    }
  };

  const plannedTotalQuestions = config.selected_category_ids.reduce((acc, catId) => {
    const available = questionCountByCategory(catId);
    return acc + Math.min(available, config.questions_per_category);
  }, 0);

  const canStart =
    config.players.length >= 1 &&
    config.selected_category_ids.length >= 1 &&
    plannedTotalQuestions >= 1;

  return (
    <section aria-label="Game Setup">
      <div className="lobby-hero">
        <div>
          <h1>{pack.title}</h1>
          <p>{pack.subtitle}</p>
        </div>
        <button
          id="lobby-open-studio-btn"
          type="button"
          className="btn btn-ghost"
          onClick={() => onOpenStudio()}
        >
          <SlidersHorizontal size={16} />
          Edit Questions &amp; Categories
        </button>
      </div>

      <div className="lobby-grid">
        {/* Left: Players & Game Rules */}
        <div className="parchment-panel panel-section">
          <div className="panel-header">
            <div>
              <h2>Players ({config.players.length})</h2>
              <p className="panel-hint">Click an icon to change avatars. Supports 1 to 12 players.</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                id="shuffle-players-btn"
                type="button"
                className="btn btn-light btn-sm"
                onClick={shufflePlayers}
                title="Randomize turn order"
              >
                <Shuffle size={14} />
                Order
              </button>
              <div className="stepper" aria-label="Number of players">
                <button
                  id="players-dec-btn"
                  type="button"
                  className="stepper-btn"
                  onClick={() => setPlayerCount(config.players.length - 1)}
                  disabled={config.players.length <= 1}
                  aria-label="Decrease players"
                >
                  <Minus size={14} />
                </button>
                <span className="stepper-val">{config.players.length}</span>
                <button
                  id="players-inc-btn"
                  type="button"
                  className="stepper-btn"
                  onClick={() => setPlayerCount(config.players.length + 1)}
                  disabled={config.players.length >= 12}
                  aria-label="Increase players"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          </div>

          <div className="player-setup-list">
            {config.players.map((player, idx) => (
              <div key={idx} className="player-setup-row">
                <button
                  id={`player-avatar-btn-${idx}`}
                  type="button"
                  className="avatar-cycle-btn"
                  style={{ background: `${player.color}22` }}
                  onClick={() => cycleAvatar(idx)}
                  title="Cycle holiday avatar"
                >
                  {player.avatar}
                </button>
                <input
                  id={`player-name-input-${idx}`}
                  type="text"
                  className="player-name-input"
                  value={player.name}
                  maxLength={24}
                  onChange={(e) => updatePlayerName(idx, e.target.value)}
                  placeholder={`Player ${idx + 1}`}
                  aria-label={`Player ${idx + 1} name`}
                />
              </div>
            ))}
          </div>

          <div className="rules-divider" />

          <div className="panel-header" style={{ marginBottom: '0.9rem' }}>
            <div>
              <h2>Game Rules</h2>
              <p className="panel-hint">Tune board depth, timer, steals, and scoring to fit your party.</p>
            </div>
          </div>

          <div className="rules-grid">
            <div className="field-group">
              <span className="field-label">Questions per Category</span>
              <div className="segmented">
                {[3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    id={`rows-count-btn-${n}`}
                    type="button"
                    className={`seg-btn ${config.questions_per_category === n ? 'active' : ''}`}
                    onClick={() => onChangeConfig({ ...config, questions_per_category: n })}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Question Timer</span>
              <div className="segmented">
                {[null, 15, 25, 30, 45].map((sec) => (
                  <button
                    key={String(sec)}
                    id={`timer-btn-${sec ?? 'off'}`}
                    type="button"
                    className={`seg-btn ${config.timer_seconds === sec ? 'active' : ''}`}
                    onClick={() => onChangeConfig({ ...config, timer_seconds: sec })}
                  >
                    {sec === null ? 'Off' : `${sec}s`}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group full-span">
              <span className="field-label">Point Values per Row</span>
              <div className="segmented" style={{ marginBottom: '0.45rem' }}>
                {POINT_PRESETS.map((preset) => {
                  const isMatch =
                    preset.values.join(',') === config.point_values.slice(0, 5).join(',');
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      className={`seg-btn ${isMatch ? 'active' : ''}`}
                      onClick={() => onChangeConfig({ ...config, point_values: [...preset.values] })}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <input
                id="custom-points-input"
                type="text"
                className="text-input"
                defaultValue={config.point_values.join(', ')}
                key={config.point_values.join(',')}
                onBlur={(e) => handlePointsTextChange(e.target.value)}
                placeholder="100, 200, 300, 400, 500"
                aria-label="Custom comma-separated point values"
              />
            </div>

            <div className="field-group">
              <span className="field-label">Wrong Answer Penalty</span>
              <div className="segmented">
                {(
                  [
                    ['none', 'None'],
                    ['half', '−50%'],
                    ['full', '−100%'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    id={`penalty-btn-${val}`}
                    type="button"
                    className={`seg-btn ${config.wrong_penalty === val ? 'active' : ''}`}
                    onClick={() => onChangeConfig({ ...config, wrong_penalty: val })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Board Control</span>
              <div className="segmented">
                <button
                  id="turn-always-next-btn"
                  type="button"
                  className={`seg-btn ${config.turn_rotation === 'always_next' ? 'active' : ''}`}
                  onClick={() => onChangeConfig({ ...config, turn_rotation: 'always_next' })}
                >
                  Rotate Turns
                </button>
                <button
                  id="turn-winner-keeps-btn"
                  type="button"
                  className={`seg-btn ${config.turn_rotation === 'winner_keeps_turn' ? 'active' : ''}`}
                  onClick={() => onChangeConfig({ ...config, turn_rotation: 'winner_keeps_turn' })}
                >
                  Winner Picks Next
                </button>
              </div>
            </div>

            <div className="field-group full-span">
              <div className="toggle-row">
                <div className="toggle-copy">
                  <span className="toggle-title">Steal on Miss</span>
                  <span className="toggle-sub">
                    When someone misses, another player can jump in for{' '}
                    {Math.round(config.steal_points_fraction * 100)}% points.
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {config.allow_steal && (
                    <button
                      id="steal-fraction-toggle-btn"
                      type="button"
                      className="btn btn-light btn-sm"
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          steal_points_fraction: config.steal_points_fraction === 0.5 ? 1.0 : 0.5,
                        })
                      }
                    >
                      {config.steal_points_fraction === 0.5 ? '50% pts' : '100% pts'}
                    </button>
                  )}
                  <button
                    id="allow-steal-switch"
                    type="button"
                    role="switch"
                    aria-checked={config.allow_steal}
                    className={`switch ${config.allow_steal ? 'on' : ''}`}
                    onClick={() =>
                      onChangeConfig({ ...config, allow_steal: !config.allow_steal })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="field-group">
              <div className="toggle-row">
                <div className="toggle-copy">
                  <span className="toggle-title">Shuffle Questions</span>
                  <span className="toggle-sub">Mix pool each game</span>
                </div>
                <button
                  id="shuffle-questions-switch"
                  type="button"
                  role="switch"
                  aria-checked={config.shuffle_questions}
                  className={`switch ${config.shuffle_questions ? 'on' : ''}`}
                  onClick={() =>
                    onChangeConfig({ ...config, shuffle_questions: !config.shuffle_questions })
                  }
                />
              </div>
            </div>

            <div className="field-group">
              <div className="toggle-row">
                <div className="toggle-copy">
                  <span className="toggle-title">Shuffle Choices</span>
                  <span className="toggle-sub">Randomize A–D order</span>
                </div>
                <button
                  id="shuffle-choices-switch"
                  type="button"
                  role="switch"
                  aria-checked={config.shuffle_choices}
                  className={`switch ${config.shuffle_choices ? 'on' : ''}`}
                  onClick={() =>
                    onChangeConfig({ ...config, shuffle_choices: !config.shuffle_choices })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Category Picker & Launch */}
        <div className="spruce-panel panel-section">
          <div className="panel-header">
            <div>
              <h2>Categories ({config.selected_category_ids.length}/{pack.categories.length})</h2>
              <p className="panel-hint">Pick which categories appear on tonight&apos;s board.</p>
            </div>
            <button
              id="studio-friends-lore-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onOpenStudio('friends-lore')}
              title="Customize Friends Lore questions"
            >
              <Sparkles size={14} />
              Customize Lore
            </button>
          </div>

          <div className="category-select-list">
            {pack.categories.map((cat) => {
              const selected = config.selected_category_ids.includes(cat.id);
              const count = questionCountByCategory(cat.id);
              return (
                <button
                  key={cat.id}
                  id={`cat-toggle-${cat.id}`}
                  type="button"
                  className={`category-pick-item ${selected ? 'selected' : ''}`}
                  onClick={() => toggleCategory(cat.id)}
                >
                  <div className="cat-pick-left">
                    <span className="cat-icon-badge" aria-hidden="true">
                      {cat.icon}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="cat-pick-name">{cat.name}</div>
                      <div className="cat-pick-tagline">{cat.tagline}</div>
                    </div>
                  </div>
                  <div className="cat-pick-meta">
                    <span className="count-chip">{count} Qs</span>
                    <span className="cat-check" aria-hidden="true">
                      {selected ? <Check size={14} /> : null}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="summary-footer">
            <div className="summary-stats">
              <span>
                Board size: <strong>{plannedTotalQuestions} questions</strong>
              </span>
              <span>
                Max row: <strong>{config.point_values[Math.min(config.questions_per_category - 1, config.point_values.length - 1)] ?? config.questions_per_category * 100} pts</strong>
              </span>
            </div>

            <button
              id="start-game-btn"
              type="button"
              className="btn btn-primary btn-lg"
              disabled={!canStart || busy}
              onClick={onStartGame}
              style={{ width: '100%' }}
            >
              <Play size={18} />
              {busy ? 'Setting up board…' : 'Start Friendsmas Night'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
