import { useState } from 'react';
import { Alert, Platform } from 'react-native';

import type { Profile } from '@/types/models';

import { downloadProfilePdf, shareProfilePdf } from './profilePdf';

/** Share / download the profile as a portfolio PDF, one at a time. */
export function usePortfolioPdf(profile?: Profile) {
  const [busy, setBusy] = useState<'share' | 'download' | null>(null);

  const run = async (kind: 'share' | 'download') => {
    if (!profile || busy) return;
    setBusy(kind);
    try {
      if (kind === 'share') {
        await shareProfilePdf(profile);
      } else if ((await downloadProfilePdf(profile)) && Platform.OS === 'android') {
        Alert.alert(
          'Portfolio saved',
          `${profile.name}'s portfolio PDF is in the folder you picked.`,
        );
      }
    } catch (e) {
      Alert.alert(
        kind === 'share' ? 'Could not share' : 'Download failed',
        e instanceof Error ? e.message : 'Please try again',
      );
    } finally {
      setBusy(null);
    }
  };

  return {
    busy,
    share: () => void run('share'),
    download: () => void run('download'),
  };
}
