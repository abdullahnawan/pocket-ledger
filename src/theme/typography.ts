/**
 * Syne = brand / section titles only (quirky geometric).
 * Manrope = body UI and all money/numbers (clear, easy to scan).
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
  /** Amounts, keypad digits, totals — always Manrope. */
  money: 'Manrope_700Bold',
  moneySemi: 'Manrope_600SemiBold',
} as const;
