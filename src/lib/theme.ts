/**
 * Shared design tokens — "Cinéma Nocturne".
 *
 * A dark, cinema-grade palette: near-black canvas, warm bone type and an
 * ember accent used sparingly for focus, ratings and live states.
 */
export const C = {
  bg: '#08080a',
  bgSoft: '#0e0e12',
  surface: '#14141a',
  surfaceRaised: '#1b1b22',
  glass: 'rgba(14,14,18,0.72)',

  ink: '#f6f4ef',
  inkSoft: '#d9d6cf',
  muted: '#a3a1ab',
  faint: '#7b7985',
  dim: '#4c4b57',

  border: 'rgba(255,255,255,0.08)',
  borderStrong: 'rgba(255,255,255,0.18)',

  ember: '#ff5a36',
  emberSoft: 'rgba(255,90,54,0.14)',
  gold: '#e9c483',
  lilac: '#241f38',
  peach: '#32211a',
  mint: '#132b25',

  danger: '#ff7b6e',
  dangerSoft: 'rgba(255,80,68,0.12)',
  dangerBorder: 'rgba(255,80,68,0.32)',
  success: '#7de2c3',
  successSoft: 'rgba(60,220,180,0.1)',
  successBorder: 'rgba(60,220,180,0.28)',

  shadow: '0 44px 110px -50px rgba(0,0,0,0.95)',
  shadowSoft: '0 22px 48px -28px rgba(0,0,0,0.9)',
  glow: '0 0 60px -12px rgba(255,90,54,0.35)',
  wash: 'radial-gradient(120% 90% at 80% -10%, #241a1a 0%, #08080a 58%), radial-gradient(90% 70% at 0% 0%, #151327 0%, transparent 60%)',
} as const
