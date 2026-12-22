// ─── DriveRelay Light — Off-White + Coral / Lavender Design System ─────────
// Surfaces: soft off-whites (#F7F9F7 / #F6F4FF / #F7F7F7).
// Accents: coral (#FF6F3C / #FF7A59), lavender (#7B61FF), neon green (#7CFF5B).
// No blue, no gold, no plain white-and-grey layouts.

export const colors = {
  // ── Base surfaces ──────────────────────────────────────────────────────────
  background: '#F7F9F7', // soft off-white
  surface: '#F7F9F7',
  surfaceBright: '#FFFFFF',
  surfaceDim: '#E7ECE8',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F6F4FF', // lavender-tinted off-white
  surfaceContainer: '#F7F7F7',
  surfaceContainerHigh: '#F1EFFA',
  surfaceContainerHighest: '#EAE7F6',
  surfaceVariant: '#EAE7F6',

  // ── Primary — coral ────────────────────────────────────────────────────────
  primary: '#FF6F3C',
  onPrimary: '#FFFFFF',
  primaryContainer: '#FF7A59', // soft orange highlight / CTA
  onPrimaryContainer: '#5A1D00',
  inversePrimary: '#FFC9AE',
  primaryFixed: '#FFE3D4',
  primaryFixedDim: '#FFC9AE',
  onPrimaryFixed: '#331100',
  onPrimaryFixedVariant: '#7A2B12',

  // ── Secondary — lavender ────────────────────────────────────────────────────
  secondary: '#7B61FF',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E9E3FF',
  onSecondaryContainer: '#3A2B99',
  secondaryFixed: '#E9E3FF',
  secondaryFixedDim: '#CFC3FF',
  onSecondaryFixed: '#16064D',
  onSecondaryFixedVariant: '#4C3AB8',

  // ── Tertiary ───────────────────────────────────────────────────────────────
  tertiary: '#3F3D56',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#C9C4F0',
  onTertiaryContainer: '#2A2740',
  tertiaryFixed: '#E9E7F6',
  tertiaryFixedDim: '#CFCBE4',
  onTertiaryFixed: '#14122A',
  onTertiaryFixedVariant: '#39365A',

  // ── Text ───────────────────────────────────────────────────────────────────
  onSurface: '#201E2E', // primary text, soft near-black
  onSurfaceVariant: '#56536B', // secondary text
  inverseSurface: '#2C2A3E',
  inverseOnSurface: '#F3F1FA',

  // ── Outline ────────────────────────────────────────────────────────────────
  outline: '#8D89A6',
  outlineVariant: '#E2DFF0',

  // ── Semantic ───────────────────────────────────────────────────────────────
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  success: '#1FBF5B',
  successLight: '#E6FFE0',
  accentGreen: '#7CFF5B', // neon green reserved for highlights / live indicators
  accentGreenLight: '#EFFFF2',
  warning: '#D97706',
  warningLight: '#FFFBEB',
  danger: '#BA1A1A',
  dangerLight: '#FFDAD6',

  // ── Legacy aliases (keep to avoid breakage in non-redesigned areas) ────────
  white: '#FFFFFF',
  accent: '#FF6F3C',
  accentDark: '#7A2B12',
  accentHover: '#E4571F',
  accentLight: '#FFDCC8',
  textPrimary: '#201E2E',
  textSecondary: '#56536B',
  textTertiary: '#8D89A6',
  border: '#E2DFF0',
  gray50: '#F7F7F7',
  gray100: '#EAE7F6',
  gray200: '#E2DFF0',
  gray300: '#CBC7DC',
  gray600: '#56536B',
  // Admin dark mode (charcoal-violet)
  adminSurface: '#2A2740',
  adminOnSurface: '#F3F1FA',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20, // mobile margin / screen gutter
  xxl: 32,
  section: 24, // gap between page sections
};

// ── 8-pt typography scale ───────────────────────────────────────────────────
export const typography = {
  h1: { fontSize: 22, fontWeight: '800' as const, letterSpacing: -0.5 },
  h2: { fontSize: 18, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 16, fontWeight: '700' as const, letterSpacing: -0.2 },
  title: { fontSize: 14, fontWeight: '700' as const },
  body: { fontSize: 13, fontWeight: '500' as const },
  caption: { fontSize: 11, fontWeight: '600' as const },
  micro: { fontSize: 10, fontWeight: '600' as const, letterSpacing: 0.3 },
};

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
  full: 999,
};

// ── Clay shadow helpers ─────────────────────────────────────────────────────
// React Native doesn't support CSS multi-value box-shadow; these are the
// dominant values used as single-shadow approximations.
export const clayShadow = {
  // Raised / floating card
  raised: {
    shadowColor: '#FF6F3C',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 8,
  },
  // Large card / modal
  raisedLg: {
    shadowColor: '#FF6F3C',
    shadowOffset: { width: 8, height: 8 },
    shadowOpacity: 0.20,
    shadowRadius: 18,
    elevation: 12,
  },
  // Header bar
  header: {
    shadowColor: '#FF6F3C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  // Bottom nav bar (shadow goes upward)
  bottomNav: {
    shadowColor: '#FF6F3C',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.10,
    shadowRadius: 12,
    elevation: 10,
  },
};
