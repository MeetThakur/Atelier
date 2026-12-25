export const covered = (hidden: boolean) => ({
  accessibilityElementsHidden: hidden,
  importantForAccessibility: hidden ? 'no-hide-descendants' : 'auto',
} as const);
