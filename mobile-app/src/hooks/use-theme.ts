
/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useTheme() {
  const scheme = useColorScheme();

  // Use light mode when the device has no selected colour scheme.
  const theme = scheme === 'dark' ? 'dark' : 'light';

  return Colors[theme];
}
