import { View } from 'react-native';

import { EmptyState, ErrorView, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { useRole } from '@/features/auth';
import { VideoActions } from '@/features/videos/VideoActions';
import { VideoCard } from '@/features/videos/VideoCard';
import { useVideos } from '@/features/videos/videos.api';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppTheme } from '@/theme';

/** All mentor videos, two per row on phones. */
export default function VideosScreen() {
  const { spacing } = useAppTheme();
  const { contentWidth, isTablet } = useResponsive();
  const q = useVideos(60);
  const canEdit = useRole() === 'MENTOR';
  const cols = isTablet ? 3 : 2;
  const gap = spacing.md;
  const width = Math.floor((contentWidth - spacing.md * 2 - gap * (cols - 1)) / cols);

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <ScreenHeader back title="Mentor Videos" />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : q.data.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, rowGap: spacing.lg }}>
          {q.data.map((v) => (
            <View key={v.id} style={{ width, gap: spacing.sm }}>
              <VideoCard video={v} width={width} />
              {canEdit ? <VideoActions video={v} /> : null}
            </View>
          ))}
        </View>
      ) : (
        <EmptyState
          icon="videocam-outline"
          title="No videos yet"
          message="Videos your mentors share will appear here."
        />
      )}
    </Screen>
  );
}
