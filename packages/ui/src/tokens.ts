import { BRAND_COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '@alumni/config/brand';

export const tokens = {
  colors: BRAND_COLORS,
  radii: RADII,
  shadows: SHADOWS,
  spacing: SPACING,
  typography: TYPOGRAPHY,
} as const;

export type Tokens = typeof tokens;
