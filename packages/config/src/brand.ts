/**
 * Brand identity tokens - single source of truth for web + mobile.
 * Per FSD §2 (Brand Identity).
 */

export const BRAND = {
  name: {
    fr: 'Réseau des Alumni 2iE & EIER-ESTHER',
    en: 'Alumni Network 2iE & EIER-ESTHER',
  },
  chapter: {
    fr: 'Chapitre Côte d\u2019Ivoire',
    en: 'Côte d\u2019Ivoire Chapter',
  },
  slogan: {
    fr: 'Ensemble, valorisons nos parcours pour un impact durable',
    en: 'Together, let us value our paths for a lasting impact',
    tr: 'Birlikte, kalıcı bir etki için yolumuzu değerlendirelim',
  },
} as const;

/**
 * Per FSD §2.2 - Official Colors.
 * NOTE: pure orange #F39200 on white fails WCAG AA at small text sizes.
 * Use BRAND_COLORS.orangeOnWhiteText (darker shade) for foreground orange text on white backgrounds.
 */
export const BRAND_COLORS = {
  orange: '#F39200',
  orangeDark: '#C77600',
  orangeLight: '#FFB54A',
  orangeOnWhiteText: '#B85F00',

  green: '#008751',
  greenDark: '#006740',
  greenLight: '#1FAA73',

  white: '#FFFFFF',

  ink: '#0F172A',
  ink2: '#334155',
  muted: '#64748B',
  border: '#E2E8F0',
  surface: '#F8FAFC',

  success: '#16A34A',
  warning: '#F59E0B',
  danger: '#DC2626',
  info: '#0284C7',
} as const;

export const BRAND_GRADIENTS = {
  ivoire: ['#F39200', '#FFFFFF', '#008751'] as const,
  ivoireSubtle: ['#FFF4E0', '#FFFFFF', '#E6F4EE'] as const,
};

export const TYPOGRAPHY = {
  fontFamily: {
    sans: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    display: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
  },
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
} as const;

export const RADII = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 9999,
} as const;

export const SHADOWS = {
  card: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
  popover: '0 10px 25px rgba(15, 23, 42, 0.10)',
} as const;

export type BrandColor = keyof typeof BRAND_COLORS;
