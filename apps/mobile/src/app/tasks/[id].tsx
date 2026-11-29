import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  TextField,
} from '@/components/ui';
import { useRole } from '@/features/auth';
import { MediaViewer } from '@/features/gallery/MediaViewer';
import {
  useDeleteTask,
  useRemoveProofFile,
  useReviewSubmission,
  useSubmitProof,
  useTask,
  useWithdrawSubmission,
} from '@/features/tasks/tasks.api';
import type { UploadFile } from '@/services/api/client';
import { fonts, useAppTheme } from '@/theme';
import type { GalleryItem, SubmissionFile, TaskDetail, TaskSubmission } from '@/types/models';
import { formatDate, formatDateTime } from '@/utils/format';
import { pickMedia } from '@/utils/media';

function confirmThen(title: string, message: string, action: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onYes },
  ]);
}

const asGallery = (f: SubmissionFile, caption?: string | null): GalleryItem => ({
  id: f.id,
  url: f.url,
  mediaType: f.mediaType,
  caption: caption ?? null,
  userId: '',
  createdAt: f.createdAt,
});

/** A square photo/video tile, with an optional remove button. */
function Tile({
  uri,
  video,
  onPress,
  onRemove,
  size = 92,
}: {
  uri: string;
  video?: boolean;
  onPress?: () => void;
  onRemove?: () => void;
  size?: number;
}) {
  const { colors, radius } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'imagebutton' : undefined}
      style={[styles.tile, { width: size, height: size, borderRadius: radius.md }]}
    >
      {video ? (
        <View
          style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: colors.primaryDark }]}
        >
          <Ionicons name="play-circle" size={size * 0.4} color="#fff" />
        </View>
      ) : (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      )}
      {onRemove ? (
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel="Remove"
          hitSlop={6}
          style={styles.remove}
        >
          <Ionicons name="close" size={15} color="#fff" />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

/** Title, session, due date and instructions. */
function TaskHeader({ task }: { task: TaskDetail }) {
  const { colors, spacing, radius } = useAppTheme();
  const overdue = task.dueDate ? new Date(task.dueDate) < new Date() : false;
  return (
    <View
      style={[
        styles.card,
        { borderColor: colors.border, borderRadius: radius.lg + 4, gap: spacing.sm },
      ]}
    >
      <AppText
        style={{ fontFamily: fonts.display, fontWeight: '700', fontSize: 24, lineHeight: 30 }}
      >
        {task.title}
      </AppText>
      <Pressable
        onPress={() => router.push({ pathname: '/lessons/[id]', params: { id: task.lesson.id } })}
        accessibilityRole="link"
        style={[styles.row, { gap: 6 }]}
      >
        <Ionicons name="school-outline" size={15} color={colors.primary} />
        <AppText variant="caption" color={colors.primary} style={{ flex: 1 }} numberOfLines={1}>
          {task.lesson.title} · {formatDate(task.lesson.date)}
        </AppText>
      </Pressable>
      {task.dueDate ? (
        <View style={[styles.row, { gap: 6 }]}>
          <Ionicons
            name="alarm-outline"
            size={15}
            color={overdue ? colors.danger : colors.textMuted}
          />
          <AppText variant="caption" color={overdue ? colors.danger : colors.textMuted}>
            Hand in by {formatDate(task.dueDate, { timeZone: undefined })}
          </AppText>
        </View>
      ) : null}
      {task.details ? (
        <AppText style={{ fontSize: 15, lineHeight: 22 }}>{task.details}</AppText>
      ) : (
        <AppText muted>Do this at home and send a photo or video as proof.</AppText>
      )}
    </View>
  );
}

function StatusBanner({ submission }: { submission?: TaskSubmission | null }) {
  const { colors, spacing, radius } = useAppTheme();
  const tone = !submission
    ? { bg: colors.warningSoft, fg: colors.warning, icon: 'time-outline' as const, text: 'To do' }
    : submission.status === 'REVIEWED'
      ? {
          bg: colors.successSoft,
          fg: colors.success,
          icon: 'checkmark-circle' as const,
          text: `Checked by your mentor${submission.reviewedAt ? ` · ${formatDateTime(submission.reviewedAt)}` : ''}`,
        }
      : {
          bg: colors.primarySoft,
          fg: colors.primary,
          icon: 'paper-plane-outline' as const,
          text: `Submitted ${formatDateTime(submission.updatedAt)} · waiting for your mentor`,
        };
  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: tone.bg, borderRadius: radius.md, gap: spacing.sm },
      ]}
    >
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Ionicons name={tone.icon} size={20} color={tone.fg} />
        <AppText variant="label" color={tone.fg} style={{ flex: 1 }}>
          {tone.text}
        </AppText>
      </View>
      {submission?.feedback ? (
        <AppText style={{ fontStyle: 'italic' }}>“{submission.feedback}”</AppText>
      ) : null}
    </View>
  );
}

/** Students hand in proof; parents see the same page read-only. */
function StudentTask({ task, readOnly }: { task: TaskDetail; readOnly: boolean }) {
  const { colors, spacing } = useAppTheme();
  const mine = task.mySubmission;
  const submit = useSubmitProof(task.id);
  const removeFile = useRemoveProofFile();
  const withdraw = useWithdrawSubmission(task.id);
  const [note, setNote] = useState(mine?.note ?? '');
  const [picked, setPicked] = useState<UploadFile[]>([]);
  const [viewing, setViewing] = useState<GalleryItem | null>(null);

  const files = mine?.files ?? [];
  const changed = picked.length > 0 || note.trim() !== (mine?.note ?? '');
  const canSubmit = changed && (picked.length > 0 || files.length > 0 || note.trim().length > 0);

  const add = async () => {
    const file = await pickMedia('all');
    if (file) setPicked((p) => [...p, file]);
  };

  const send = () =>
    submit.mutate(
      { note: note.trim(), files: picked },
      {
        onSuccess: () => {
          setPicked([]);
          Alert.alert('Submitted', 'Your mentor will check your work.');
        },
        onError: (e) => Alert.alert('Upload failed', e.message),
      },
    );

  return (
    <>
      <StatusBanner submission={mine} />

      <View style={{ gap: spacing.sm }}>
        <AppText variant="overline" muted>
          {readOnly ? 'Proof handed in' : 'Your proof'}
        </AppText>
        <View style={[styles.row, { gap: spacing.sm, flexWrap: 'wrap' }]}>
          {files.map((f) => (
            <Tile
              key={f.id}
              uri={f.url}
              video={f.mediaType === 'VIDEO'}
              onPress={() => setViewing(asGallery(f, mine?.note))}
              onRemove={
                readOnly
                  ? undefined
                  : () =>
                      confirmThen(
                        'Remove this file?',
                        'It will be taken off your submission.',
                        'Remove',
                        () => removeFile.mutate(f.id),
                      )
              }
            />
          ))}
          {picked.map((f) => (
            <Tile
              key={f.uri}
              uri={f.uri}
              video={f.type.startsWith('video')}
              onRemove={() => setPicked((p) => p.filter((x) => x !== f))}
            />
          ))}
          {!readOnly ? (
            <Pressable
              onPress={() => void add()}
              accessibilityRole="button"
              accessibilityLabel="Add photo or video"
              style={[
                styles.tile,
                styles.center,
                styles.addTile,
                { borderColor: colors.primary, backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons name="camera-outline" size={26} color={colors.primary} />
              <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                Add
              </AppText>
            </Pressable>
          ) : null}
        </View>
        {!files.length && !picked.length && readOnly ? (
          <AppText muted>Nothing handed in yet.</AppText>
        ) : null}
      </View>

      {readOnly ? (
        mine?.note ? (
          <AppText>{mine.note}</AppText>
        ) : null
      ) : (
        <>
          <TextField
            label="Note for your mentor (optional)"
            placeholder="What did you do? Anything you got stuck on?"
            multiline
            maxLength={1000}
            value={note}
            onChangeText={setNote}
          />
          <Button
            title={mine ? 'Update submission' : 'Submit'}
            icon="paper-plane-outline"
            size="lg"
            disabled={!canSubmit}
            loading={submit.isPending}
            onPress={send}
          />
          {picked.length ? (
            <AppText variant="caption" muted style={{ textAlign: 'center' }}>
              {picked.length} new file{picked.length === 1 ? '' : 's'} will be uploaded
            </AppText>
          ) : null}
          {mine ? (
            <Button
              title="Take back submission"
              variant="ghost"
              loading={withdraw.isPending}
              onPress={() =>
                confirmThen(
                  'Take back your submission?',
                  'Your photos, videos and note for this task will be removed.',
                  'Take back',
                  () => withdraw.mutate(undefined, { onSuccess: () => setNote('') }),
                )
              }
            />
          ) : null}
        </>
      )}
      <MediaViewer item={viewing} onClose={() => setViewing(null)} />
    </>
  );
}

/** One student's submission, with "Mark checked" and feedback for the mentor. */
function SubmissionCard({ s, onView }: { s: TaskSubmission; onView: (item: GalleryItem) => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const review = useReviewSubmission();
  const [feedback, setFeedback] = useState(s.feedback ?? '');
  const checked = s.status === 'REVIEWED';
  const feedbackChanged = feedback.trim() !== (s.feedback ?? '');
  return (
    <View
      style={[
        styles.card,
        {
          borderColor: checked ? colors.success : colors.border,
          borderRadius: radius.lg,
          gap: spacing.sm,
        },
      ]}
    >
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Avatar name={s.student?.name} uri={s.student?.avatarUrl} size={38} />
        <View style={{ flex: 1 }}>
          <AppText variant="label">{s.student?.name}</AppText>
          <AppText variant="caption" muted>
            {formatDateTime(s.updatedAt)}
          </AppText>
        </View>
        <View
          style={[
            styles.pill,
            { backgroundColor: checked ? colors.successSoft : colors.primarySoft },
          ]}
        >
          <AppText
            variant="caption"
            color={checked ? colors.success : colors.primary}
            style={{ fontWeight: '700' }}
          >
            {checked ? 'Checked' : 'New'}
          </AppText>
        </View>
      </View>
      {s.files.length ? (
        <View style={[styles.row, { gap: spacing.sm, flexWrap: 'wrap' }]}>
          {s.files.map((f) => (
            <Tile
              key={f.id}
              uri={f.url}
              size={76}
              video={f.mediaType === 'VIDEO'}
              onPress={() => onView(asGallery(f, `${s.student?.name ?? ''}: ${s.note ?? ''}`))}
            />
          ))}
        </View>
      ) : null}
      {s.note ? <AppText>{s.note}</AppText> : null}
      <TextField
        placeholder="Feedback for the student (optional)"
        value={feedback}
        onChangeText={setFeedback}
        maxLength={1000}
      />
      <Button
        title={
          !checked ? 'Mark checked' : feedbackChanged ? 'Save feedback' : 'Checked ✓ · tap to undo'
        }
        icon={checked && !feedbackChanged ? undefined : 'checkmark-circle-outline'}
        variant={checked && !feedbackChanged ? 'outline' : 'primary'}
        loading={review.isPending}
        onPress={() =>
          review.mutate(
            // Checked + unchanged feedback = undo; otherwise check it (saving the feedback).
            { id: s.id, reviewed: !checked || feedbackChanged, feedback: feedback.trim() || null },
            { onError: (e) => Alert.alert('Could not save', e.message) },
          )
        }
      />
    </View>
  );
}

/** Mentors: who handed in what, check it, and who still has to. */
function MentorTask({ task }: { task: TaskDetail }) {
  const { colors, spacing } = useAppTheme();
  const remove = useDeleteTask();
  const [viewing, setViewing] = useState<GalleryItem | null>(null);
  const subs = task.submissions ?? [];
  const pending = task.pending ?? [];
  const toCheck = subs.filter((s) => s.status === 'SUBMITTED').length;

  return (
    <>
      <View style={[styles.row, { gap: spacing.sm, flexWrap: 'wrap' }]}>
        <AppText variant="label">{subs.length} submitted</AppText>
        <AppText muted>·</AppText>
        <AppText variant="label" color={toCheck ? colors.warning : colors.success}>
          {toCheck} to check
        </AppText>
        <AppText muted>·</AppText>
        <AppText variant="label" muted>
          {pending.length} not yet
        </AppText>
      </View>

      {subs.length ? (
        <View style={{ gap: spacing.sm }}>
          {subs.map((s) => (
            <SubmissionCard key={`${s.id}-${s.updatedAt}`} s={s} onView={setViewing} />
          ))}
        </View>
      ) : (
        <AppText muted>No submissions yet.</AppText>
      )}

      {pending.length ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="overline" muted>
            Not handed in yet
          </AppText>
          <View style={[styles.row, { gap: spacing.sm, flexWrap: 'wrap' }]}>
            {pending.map((p) => (
              <View key={p.id} style={[styles.chip, { borderColor: colors.border, gap: 6 }]}>
                <Avatar name={p.name} uri={p.avatarUrl} size={24} />
                <AppText variant="caption">{p.name}</AppText>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <Button
        title="Delete task"
        icon="trash-outline"
        variant="danger"
        loading={remove.isPending}
        onPress={() =>
          confirmThen(
            `Delete "${task.title}"?`,
            'Students’ submissions for it will be removed too.',
            'Delete',
            () => remove.mutate(task.id, { onSuccess: () => router.back() }),
          )
        }
      />
      <MediaViewer item={viewing} onClose={() => setViewing(null)} />
    </>
  );
}

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { spacing } = useAppTheme();
  const role = useRole();
  const q = useTask(id);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen
        scroll
        style={{ gap: spacing.lg }}
        onRefresh={() => void q.refetch()}
        refreshing={q.isRefetching}
      >
        <ScreenHeader back title="Task" />
        {q.isPending ? (
          <LoadingView />
        ) : q.isError ? (
          <ErrorView error={q.error} onRetry={() => void q.refetch()} />
        ) : (
          <>
            <TaskHeader task={q.data} />
            {role === 'MENTOR' ? (
              <MentorTask task={q.data} />
            ) : (
              <StudentTask
                key={q.data.mySubmission?.updatedAt ?? 'none'}
                task={q.data}
                readOnly={role === 'PARENT'}
              />
            )}
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: 1, padding: 14 },
  banner: { padding: 14 },
  tile: { width: 92, height: 92, overflow: 'hidden' },
  addTile: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 12, gap: 2 },
  remove: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 3,
  },
});
