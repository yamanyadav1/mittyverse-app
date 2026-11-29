import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme';
import type { Video } from '@/types/models';
import { confirmThen } from '@/utils/confirm';

import { useDeleteVideo } from './videos.api';

/** Small edit / delete buttons for mentors and the admin. */
export function VideoActions({ video, lessonId }: { video: Video; lessonId?: string }) {
  const { colors } = useAppTheme();
  const remove = useDeleteVideo();
  const edit = () =>
    router.push({
      pathname: '/videos/edit',
      params: { id: video.id, ...(lessonId ? { lessonId } : {}) },
    });
  const del = () =>
    confirmThen(`Delete "${video.title}"?`, 'Students will not see it any more.', 'Delete', () =>
      remove.mutate(video.id, { onError: (e) => Alert.alert('Delete failed', e.message) }),
    );
  return (
    <View style={styles.row}>
      <Pressable
        onPress={edit}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${video.title}`}
        style={({ pressed }) => [
          styles.btn,
          { backgroundColor: colors.surfaceAlt, opacity: pressed ? 0.6 : 1 },
        ]}
      >
        <Ionicons name="create-outline" size={17} color={colors.text} />
      </Pressable>
      <Pressable
        onPress={del}
        disabled={remove.isPending}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${video.title}`}
        style={({ pressed }) => [
          styles.btn,
          { backgroundColor: colors.dangerSoft, opacity: pressed || remove.isPending ? 0.6 : 1 },
        ]}
      >
        <Ionicons name="trash-outline" size={17} color={colors.danger} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  btn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
