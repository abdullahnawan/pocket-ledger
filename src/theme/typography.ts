/**
 * Syne = display / brand / money (quirky geometric).
 * Manrope = UI body (friendly rounded sans).
 * Use the face name directly — don't also set fontWeight, or RN can double-bold.
 */
export const fonts = {
  display: 'Syne_700Bold',
  displaySemi: 'Syne_600SemiBold',
  displayMedium: 'Syne_500Medium',
  body: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
} as const;
