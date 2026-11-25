import { useWindowDimensions } from 'react-native';

import { MAX_CONTENT_WIDTH, TABLET_BREAKPOINT } from '@/theme';

/** Layout helpers so the same screen adapts to phones, tablets and web. */
export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= TABLET_BREAKPOINT;
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  return {
    width,
    height,
    contentWidth,
    isTablet,
    isLandscape: width > height,
    /** Grid columns for photo galleries. */
    galleryColumns: width >= 1100 ? 5 : width >= TABLET_BREAKPOINT ? 4 : 3,
    /** Columns for cards / tiles. */
    cardColumns: width >= 1100 ? 3 : width >= TABLET_BREAKPOINT ? 2 : 1,
  };
}
