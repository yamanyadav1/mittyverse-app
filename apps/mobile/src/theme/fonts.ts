// Per-weight imports so only these files are bundled (the package index pulls in every weight).
import { Merriweather_700Bold } from '@expo-google-fonts/merriweather/700Bold';
import { Merriweather_900Black } from '@expo-google-fonts/merriweather/900Black';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';

/** Font files loaded once at start-up (see app/_layout.tsx). */
export const FONT_FILES = {
  Merriweather_700Bold,
  Merriweather_900Black,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
};
