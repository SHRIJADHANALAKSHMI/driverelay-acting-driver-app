// ─── Terracotta Tactile — Claymorphism Design System ───────────────────────
// Derived from the Stitch "Terracotta Tactile" theme (DESIGN.md)

export const colors = {
  // ── Base surfaces ──────────────────────────────────────────────────────────
  background:             '#FFF8F4', // warm cream
  surface:                '#FFF8F4',
  surfaceBright:          '#FFFFFF',
  surfaceDim:             '#E9D7C7',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow:    '#FFF1E7',
  surfaceContainer:       '#FEEADB',
  surfaceContainerHigh:   '#F8E5D5',
  surfaceContainerHighest:'#F2DFD0',
  surfaceVariant:         '#F2DFD0',

  // ── Primary — burnt orange ──────────────────────────────────────────────────
  primary:                '#A73A05',
  onPrimary:              '#FFFFFF',
  primaryContainer:       '#FF7A45', // vivid orange (used as highlight/cta)
  onPrimaryContainer:     '#672000',
  inversePrimary:         '#FFB59A',
  primaryFixed:           '#FFDBCF',
  primaryFixedDim:        '#FFB59A',
  onPrimaryFixed:         '#380D00',
  onPrimaryFixedVariant:  '#802900',

  // ── Secondary — peach ──────────────────────────────────────────────────────
  secondary:              '#75593F',
  onSecondary:            '#FFFFFF',
  secondaryContainer:     '#FFD9B8', // peach
  onSecondaryContainer:   '#795D43',
  secondaryFixed:         '#FFDCBE',
  secondaryFixedDim:      '#E4C0A0',
  onSecondaryFixed:       '#2A1704',
  onSecondaryFixedVariant:'#5B4229',

  // ── Tertiary ───────────────────────────────────────────────────────────────
  tertiary:               '#6A5B54',
  onTertiary:             '#FFFFFF',
  tertiaryContainer:      '#AF9D95',
  onTertiaryContainer:    '#41352F',
  tertiaryFixed:          '#F3DED5',
  tertiaryFixedDim:       '#D6C3BA',
  onTertiaryFixed:        '#241914',
  onTertiaryFixedVariant: '#51443D',

  // ── Text ───────────────────────────────────────────────────────────────────
  onSurface:              '#231A10', // primary text, warm dark brown
  onSurfaceVariant:       '#58423A', // secondary text
  inverseSurface:         '#392E24',
  inverseOnSurface:       '#FFEEE0',

  // ── Outline ────────────────────────────────────────────────────────────────
  outline:                '#8B7168',
  outlineVariant:         '#DFC0B5',

  // ── Semantic ───────────────────────────────────────────────────────────────
  error:                  '#BA1A1A',
  onError:                '#FFFFFF',
  errorContainer:         '#FFDAD6',
  onErrorContainer:       '#93000A',
  // Warm amber replaces green for success in the clay palette
  success:                '#E8A33D',
  successLight:           '#FFF3D8',
  warning:                '#D97706',
  warningLight:           '#FFFBEB',
  danger:                 '#BA1A1A',
  dangerLight:            '#FFDAD6',

  // ── Legacy aliases (keep to avoid breakage in non-redesigned areas) ────────
  white:                  '#FFFFFF',
  accent:                 '#A73A05',
  accentDark:             '#672000',
  accentHover:            '#802900',
  accentLight:            '#FFD9B8',
  textPrimary:            '#231A10',
  textSecondary:          '#58423A',
  textTertiary:           '#8B7168',
  border:                 '#DFC0B5',
  gray50:                 '#FFF8F4',
  gray100:                '#F2DFD0',
  gray200:                '#DFC0B5',
  gray300:                '#C9A896',
  gray600:                '#58423A',
  // Admin dark clay mode
  adminSurface:           '#3A2E28',
  adminOnSurface:         '#F2DFD0',
};

export const spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  20, // mobile margin
  xxl: 32,
};

export const radii = {
  xs:   8,
  sm:   12,
  md:   16,
  lg:   20,
  xl:   24,
  xxl:  28,
  full: 999,
};

// ── Clay shadow helpers ─────────────────────────────────────────────────────
// React Native doesn't support CSS multi-value box-shadow; these are the
// dominant values used as single-shadow approximations.
export const clayShadow = {
  // Raised / floating card
  raised: {
    shadowColor:   '#A73A05',
    shadowOffset:  { width: 6, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius:  14,
    elevation:     8,
  },
  // Large card / modal
  raisedLg: {
    shadowColor:   '#A73A05',
    shadowOffset:  { width: 8, height: 8 },
    shadowOpacity: 0.20,
    shadowRadius:  18,
    elevation:     12,
  },
  // Header bar
  header: {
    shadowColor:   '#A73A05',
    shadowOffset:  { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius:  12,
    elevation:     6,
  },
  // Bottom nav bar (shadow goes upward)
  bottomNav: {
    shadowColor:   '#A73A05',
    shadowOffset:  { width: 0, height: -4 },
    shadowOpacity: 0.10,
    shadowRadius:  12,
    elevation:     10,
  },
};
