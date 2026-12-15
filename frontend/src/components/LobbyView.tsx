import { Check, Minus, Play, Plus, Shuffle, SlidersHorizontal, Sparkles } from 'lucide-react';
import { getCategoryTheme } from '../categoryThemes';
import type { GameConfig, PublicPackSummary } from '../types';

const AVATAR_POOL = ['🎅', '🦌', '⛄', '🎁', '🧝', '🍪', '⭐', '🧣', '🔔', '🐧', '🕯️', '❄️'];
const COLOR_POOL = [
  '#FF3B2F',
  '#00B87C',
  '#FF9124',
  '#2AE8FF',
  '#FF6EC7',
  '#B68CFF',
  '#C8FF2E',
  '#FFE347',
];

const POINTS_OPTIONS = [10, 50, 100, 250];
const CARDS_PER_DECK_OPTIONS = [3, 4, 5, 6, 10];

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
      nextIds = pack.categories
        .map((c) => c.id)
        .filter((id) => id === catId || config.selected_category_ids.includes(id));
    }
    onChangeConfig({ ...config, selected_category_ids: nextIds });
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
    <section aria-label="Game Setup" className="lobby-stage">
      {/* Zone 1: Hero Stage Banner */}
      <div className="lobby-hero">
        <div className="lobby-hero-copy">
          <span className="hero-sticker">CH.25 HOLIDAY SPECIAL · LIVE QUIZ SHOW</span>
          <h1>{pack.title}</h1>
          <p>{pack.subtitle}</p>
        </div>
        <button
          id="lobby-open-studio-btn"
          type="button"
          className="btn btn-gold"
          onClick={() => onOpenStudio()}
        >
          <SlidersHorizontal size={16} />
          Edit Questions &amp; Decks
        </button>
      </div>

      {/* Zone 2: Full-Width Contestant Backstage Passes */}
      <div className="ceramic-box contestants-strip">
        <div className="panel-header">
          <div>
            <h2>Contestants ({config.players.length})</h2>
            <p className="panel-hint">Tap any avatar badge to swap icons. Supports 1–12 players.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              id="shuffle-players-btn"
              type="button"
              className="btn btn-light btn-sm"
              onClick={shufflePlayers}
              title="Randomize turn order"
            >
              <Shuffle size={14} />
              Shuffle Order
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

        <div className="contestants-rail">
          {config.players.map((player, idx) => (
            <div
              key={idx}
              className="contestant-pass"
              style={{ ['--player-accent' as string]: player.color }}
            >
              <div className="pass-top-band">
                <span className="pass-hole" aria-hidden="true" />
                <span className="pad-index">NO.{String(idx + 1).padStart(2, '0')}</span>
              </div>
              <div className="pass-body">
                <button
                  id={`player-avatar-btn-${idx}`}
                  type="button"
                  className="avatar-cycle-btn"
                  style={{ background: player.color }}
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
            </div>
          ))}
        </div>
      </div>

      {/* Zone 3: Asymmetric Lower Split — Deck Vault (Left) & Hardware Control Box (Right) */}
      <div className="lobby-lower-split">
        {/* Left: Collectible Cartridge Vault */}
        <div className="ceramic-box vault-console">
          <div className="panel-header">
            <div>
              <h2>
                The Deck Vault ({config.selected_category_ids.length}/{pack.categories.length})
              </h2>
              <p className="panel-hint">Snap foil cartridges into tonight&apos;s lineup.</p>
            </div>
            <button
              id="studio-friends-lore-btn"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onOpenStudio('friends-lore')}
              title="Customize Friends Lore questions"
            >
              <Sparkles size={14} />
              Customize Lore
            </button>
          </div>

          <div className="vault-grid">
            {pack.categories.map((cat, idx) => {
              const selected = config.selected_category_ids.includes(cat.id);
              const count = questionCountByCategory(cat.id);
              const theme = getCategoryTheme(cat.id, idx);

              return (
                <button
                  key={cat.id}
                  id={`cat-toggle-${cat.id}`}
                  type="button"
                  className={`vault-cartridge ${selected ? 'selected' : ''}`}
                  style={{
                    ['--cat-bg' as string]: theme.bg,
                    ['--cat-ink' as string]: theme.ink,
                    ['--cat-accent' as string]: theme.accent,
                  }}
                  onClick={() => toggleCategory(cat.id)}
                >
                  <div className="cartridge-top">
                    <span className="cartridge-suit" aria-hidden="true">
                      {theme.suit}
                    </span>
                    <span className={`cartridge-stamp ${selected ? 'on' : 'off'}`}>
                      {selected ? (
                        <>
                          <Check size={11} strokeWidth={3} />
                          IN PLAY
                        </>
                      ) : (
                        'BENCHED'
                      )}
                    </span>
                  </div>

                  <div className="cartridge-mid">
                    <span className="cartridge-emoji" aria-hidden="true">
                      {cat.icon}
                    </span>
                    <div className="cartridge-name">{cat.name}</div>
                    <div className="cartridge-tagline">{cat.tagline}</div>
                  </div>

                  <div className="cartridge-bottom">
                    <span className="count-chip">{count} CARDS</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Butter Yellow Hardware Control Box */}
        <div className="rules-console">
          <div className="console-screws" aria-hidden="true">
            <span className="screw-dot" />
            <span className="screw-dot" />
          </div>

          <div className="panel-header">
            <div>
              <h2>Control Deck</h2>
              <p className="panel-hint">Dial in rules before going live on air.</p>
            </div>
          </div>

          <div className="rules-ledger">
            <div className="rule-line">
              <div className="rule-copy">
                <span className="rule-title">Cards per Category</span>
                <span className="rule-sub">How many questions in each pack</span>
              </div>
              <div className="segmented">
                {CARDS_PER_DECK_OPTIONS.map((n) => (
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

            <div className="rule-line">
              <div className="rule-copy">
                <span className="rule-title">Points per Question</span>
                <span className="rule-sub">Flat value for every card drawn</span>
              </div>
              <div className="segmented">
                {POINTS_OPTIONS.map((pts) => (
                  <button
                    key={pts}
                    id={`points-per-q-btn-${pts}`}
                    type="button"
                    className={`seg-btn ${config.points_per_question === pts ? 'active' : ''}`}
                    onClick={() => onChangeConfig({ ...config, points_per_question: pts })}
                  >
                    {pts}
                  </button>
                ))}
              </div>
            </div>

            <div className="rule-line">
              <div className="rule-copy">
                <span className="rule-title">Shot Clock</span>
                <span className="rule-sub">Countdown to lock in an answer</span>
              </div>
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

            <div className="rule-line">
              <div className="rule-copy">
                <span className="rule-title">Wrong Answer Penalty</span>
                <span className="rule-sub">Deduction for missed guesses</span>
              </div>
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

            <div className="rule-line">
              <div className="rule-copy">
                <span className="rule-title">Turn Order</span>
                <span className="rule-sub">Who picks the next foil pack</span>
              </div>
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

            <div className="rule-line">
              <div className="rule-copy">
                <span className="rule-title">Shuffle Decks</span>
                <span className="rule-sub">Draw cards in a fresh order each game</span>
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

            <div className="rule-line">
              <div className="rule-copy">
                <span className="rule-title">Shuffle Choices</span>
                <span className="rule-sub">Randomize A–D option positions</span>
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

          <div className="summary-footer">
            <div className="summary-stats">
              <span>
                DECK: <strong>{plannedTotalQuestions} CARDS</strong>
              </span>
              <span>
                VALUE: <strong>{config.points_per_question} PTS/CARD</strong>
              </span>
            </div>

            <button
              id="start-game-btn"
              type="button"
              className="btn btn-lime btn-lg buzzer-start-btn"
              disabled={!canStart || busy}
              onClick={onStartGame}
              style={{ width: '100%' }}
            >
              <Play size={20} />
              {busy ? 'DEALING PACKS…' : 'DEAL & START GAME NIGHT'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
