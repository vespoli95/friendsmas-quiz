export type PackPattern = 'diagonal' | 'dots' | 'checker' | 'rays' | 'zig';

export interface CategoryTheme {
  bg: string;
  ink: string;
  accent: string;
  pattern: PackPattern;
  suit: string;
}

const KNOWN_THEMES: Record<string, CategoryTheme> = {
  padel: {
    bg: '#C8FF2E',
    ink: '#0C0C14',
    accent: '#0E4D2F',
    pattern: 'diagonal',
    suit: '◈',
  },
  lol: {
    bg: '#2AE8FF',
    ink: '#0C0C14',
    accent: '#1529A6',
    pattern: 'dots',
    suit: '⚡',
  },
  mtg: {
    bg: '#FF6EC7',
    ink: '#0C0C14',
    accent: '#3B0730',
    pattern: 'checker',
    suit: '✦',
  },
  lotr: {
    bg: '#FFC21A',
    ink: '#0C0C14',
    accent: '#592B00',
    pattern: 'rays',
    suit: '◉',
  },
  'friends-lore': {
    bg: '#FF3B2F',
    ink: '#FFFCEB',
    accent: '#FFE347',
    pattern: 'zig',
    suit: '★',
  },
};

const FALLBACK_PALETTE: CategoryTheme[] = [
  { bg: '#B68CFF', ink: '#0C0C14', accent: '#2E1065', pattern: 'checker', suit: '❖' },
  { bg: '#55F2B8', ink: '#0C0C14', accent: '#064E3B', pattern: 'dots', suit: '▲' },
  { bg: '#FF7A29', ink: '#0C0C14', accent: '#431407', pattern: 'rays', suit: '◆' },
  { bg: '#FF6B8B', ink: '#0C0C14', accent: '#4C0519', pattern: 'diagonal', suit: '✿' },
  KNOWN_THEMES.padel,
  KNOWN_THEMES.lol,
  KNOWN_THEMES.mtg,
  KNOWN_THEMES.lotr,
  KNOWN_THEMES['friends-lore'],
];

/**
 * Returns vibrant two-tone Channel 25 collectible-pack styling for a category deck.
 */
export function getCategoryTheme(categoryId: string, index: number): CategoryTheme {
  const known = KNOWN_THEMES[categoryId];
  if (known) return known;
  const safeIndex =
    ((index % FALLBACK_PALETTE.length) + FALLBACK_PALETTE.length) % FALLBACK_PALETTE.length;
  return FALLBACK_PALETTE[safeIndex];
}
