import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { AppText, Avatar } from '@/components/ui';
import { useDeleteGalleryItem, useUpdateGalleryItem } from '@/features/projects/projects.api';
import { useAppTheme } from '@/theme';
import type { GalleryItem } from '@/types/models';
import { formatDateTime } from '@/utils/format';
import { isWebLink } from '@/utils/web-links';

function Player({ url }: { url: string }) {
  const player = useVideoPlayer(isWebLink(url) ? url : null, (p) => p.play());
  return (
    <VideoView
      player={player}
      style={styles.media}
      nativeControls
      fullscreenOptions={{ enable: true }}
    />
  );
}

function ActionButton({
  icon,
  label,
  onPress,
  danger,
  busy,
}: {
  icon: 'create-outline' | 'trash-outline' | 'checkmark' | 'close';
  label: string;
  onPress: () => void;
  danger?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.action,
        { opacity: busy ? 0.5 : pressed ? 0.7 : 1 },
        danger && { backgroundColor: 'rgba(248,113,113,0.22)' },
      ]}
    >
      <Ionicons name={icon} size={18} color={danger ? '#FCA5A5' : '#fff'} />
      <AppText variant="label" color={danger ? '#FCA5A5' : '#fff'}>
        {busy ? 'Please wait…' : label}
      </AppText>
    </Pressable>
  );
}

/** Caption editor and delete button for the owner's own photo or video. */
function OwnerActions({ item, onDone }: { item: GalleryItem; onDone: () => void }) {
  const { radius } = useAppTheme();
  const update = useUpdateGalleryItem();
  const remove = useDeleteGalleryItem();
  const [editing, setEditing] = useState(false);
  const [caption, setCaption] = useState(item.caption ?? '');

  const confirmDelete = () => {
    const run = () =>
      remove.mutate(item.id, {
        onSuccess: onDone,
        onError: (e) => Alert.alert('Delete failed', e.message),
      });
    const what = item.mediaType === 'VIDEO' ? 'video' : 'photo';
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`Delete this ${what}? It cannot be undone.`)) run();
      return;
    }
    Alert.alert(`Delete this ${what}?`, 'It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: run },
    ]);
  };

  if (editing)
    return (
      <View style={{ gap: 10 }}>
        <TextInput
          value={caption}
          onChangeText={setCaption}
          placeholder="Write a caption"
          placeholderTextColor="rgba(255,255,255,0.5)"
          multiline
          maxLength={500}
          autoFocus
          style={[styles.input, { borderRadius: radius.md }]}
        />
        <View style={styles.actions}>
          <ActionButton icon="close" label="Cancel" onPress={() => setEditing(false)} />
          <ActionButton
            icon="checkmark"
            label="Save"
            busy={update.isPending}
            onPress={() =>
              update.mutate(
                { id: item.id, caption },
                {
                  onSuccess: () => {
                    setEditing(false);
                    onDone();
                  },
                  onError: (e) => Alert.alert('Save failed', e.message),
                },
              )
            }
          />
        </View>
      </View>
    );

  return (
    <View style={styles.actions}>
      <ActionButton
        icon="create-outline"
        label={item.caption ? 'Edit caption' : 'Add caption'}
        onPress={() => setEditing(true)}
      />
      <ActionButton
        icon="trash-outline"
        label="Delete"
        danger
        busy={remove.isPending}
        onPress={confirmDelete}
      />
    </View>
  );
}

/**
 * Full-screen viewer for a gallery photo or video. Tap outside to close.
 * With `editable`, the owner can change the caption or delete it.
 */
export function MediaViewer({
  item,
  onClose,
  editable,
}: {
  item: GalleryItem | null;
  onClose: () => void;
  editable?: boolean;
}) {
  const { colors, spacing } = useAppTheme();
  return (
    <Modal visible={!!item} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={8}
            style={styles.close}
          >
            <Ionicons name="close" size={26} color="#fff" />
          </Pressable>
          {item ? (
            // Taps inside (typing a caption, pressing buttons) must not close the viewer.
            <View
              style={{ gap: spacing.md, width: '100%', maxWidth: 720 }}
              onStartShouldSetResponder={() => true}
              onResponderRelease={(e) => e.stopPropagation()}
              // Web: stop the click from reaching the backdrop.
              {...({
                onClick: (e: { stopPropagation: () => void }) => e.stopPropagation(),
              } as object)}
            >
              {item.mediaType === 'VIDEO' ? (
                <Player url={item.url} />
              ) : (
                <Image source={{ uri: item.url }} style={styles.media} contentFit="contain" />
              )}
              {item.user ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Avatar name={item.user.name} uri={item.user.avatarUrl} size={32} />
                  <AppText color={colors.onPrimary} variant="label">
                    {item.user.name}
                  </AppText>
                </View>
              ) : null}
              {item.caption ? <AppText color={colors.onPrimary}>{item.caption}</AppText> : null}
              <AppText variant="caption" color="rgba(255,255,255,0.7)">
                Uploaded {formatDateTime(item.createdAt)}
              </AppText>
              {editable ? <OwnerActions key={item.id} item={item} onDone={onClose} /> : null}
            </View>
          ) : null}
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,5,30,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  media: { width: '100%', aspectRatio: 1 },
  close: {
    position: 'absolute',
    top: 48,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  actions: { flexDirection: 'row', gap: 10 },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  input: {
    minHeight: 70,
    color: '#fff',
    fontSize: 16,
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    textAlignVertical: 'top',
  },
});
