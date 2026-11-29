import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Screen,
  ScreenHeader,
  SegmentedControl,
  TextField,
} from '@/components/ui';
import type { UploadFile } from '@/services/api/client';
import { useAppTheme } from '@/theme';
import type { Visibility } from '@/types/models';
import { pickImages } from '@/utils/media';

import {
  MAX_PROJECT_PHOTOS,
  VISIBILITY_META,
  VISIBILITY_OPTIONS,
  projectPhotos,
  useSaveProject,
  type ProjectDetail,
  type ProjectPhoto,
} from './projects.api';

type Thumb = { key: string; uri: string; onRemove: () => void; cover: boolean };

/** Add or edit a project: several photos, details, links and who can see it. */
export function ProjectForm({ project }: { project?: ProjectDetail }) {
  const { spacing, colors, radius } = useAppTheme();
  const save = useSaveProject();
  const [kept, setKept] = useState<ProjectPhoto[]>(() => (project ? projectPhotos(project) : []));
  const [removed, setRemoved] = useState<ProjectPhoto[]>([]);
  const [added, setAdded] = useState<UploadFile[]>([]);
  const [visibility, setVisibility] = useState<Visibility>(project?.visibility ?? 'PUBLIC');
  const [title, setTitle] = useState(project?.title ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [tech, setTech] = useState(project?.techStack.join(', ') ?? '');
  const [demoUrl, setDemoUrl] = useState(project?.demoUrl ?? '');
  const [repoUrl, setRepoUrl] = useState(project?.repoUrl ?? '');

  const count = kept.length + added.length;
  const room = MAX_PROJECT_PHOTOS - count;
  const techList = tech
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  // Photos, title, description and tech are needed; demo and code links are optional.
  const missing = [
    count === 0 && 'a photo',
    title.trim().length < 2 && 'a title',
    description.trim().length < 10 && 'a description (10+ characters)',
    techList.length === 0 && 'the tech used',
  ].filter(Boolean) as string[];
  const canSave = missing.length === 0;

  const addPhotos = async () => {
    const picked = await pickImages(room);
    if (picked.length)
      setAdded((a) => [...a, ...picked].slice(0, MAX_PROJECT_PHOTOS - kept.length));
  };

  const thumbs: Thumb[] = [
    ...kept.map((p) => ({
      key: p.kind === 'cover' ? 'cover' : p.id,
      uri: p.url,
      onRemove: () => {
        setKept((k) => k.filter((x) => x !== p));
        setRemoved((r) => [...r, p]);
      },
    })),
    ...added.map((f) => ({
      key: f.uri,
      uri: f.uri,
      onRemove: () => setAdded((a) => a.filter((x) => x !== f)),
    })),
  ].map((t, i) => ({ ...t, cover: i === 0 }));

  const submit = () =>
    save.mutate(
      {
        id: project?.id,
        input: {
          title: title.trim(),
          description: description.trim(),
          techStack: techList,
          demoUrl: demoUrl.trim() || null,
          repoUrl: repoUrl.trim() || null,
          visibility,
        },
        newPhotos: added,
        removed,
      },
      {
        onSuccess: (saved) =>
          project
            ? router.back()
            : router.replace({ pathname: '/projects/[id]', params: { id: saved.id } }),
        onError: (e) => Alert.alert('Save failed', e.message),
      },
    );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen
        scroll
        style={{ gap: spacing.md }}
        edges={['top', 'left', 'right', 'bottom']}
        footer={
          <View style={{ gap: spacing.xs }}>
            {missing.length ? (
              <AppText variant="caption" muted style={{ textAlign: 'center' }}>
                Add {missing.join(', ')} to continue
              </AppText>
            ) : null}
            <Button
              title={project ? 'Save changes' : 'Add project'}
              size="lg"
              disabled={!canSave}
              loading={save.isPending}
              onPress={submit}
            />
          </View>
        }
      >
        <ScreenHeader back title={project ? 'Edit Project' : 'New Project'} />

        <View style={{ gap: spacing.sm }}>
          <View style={styles.row}>
            <AppText variant="label" style={{ flex: 1 }}>
              Photos *
            </AppText>
            <AppText variant="caption" muted>
              {count}/{MAX_PROJECT_PHOTOS}
            </AppText>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ gap: spacing.sm }}
          >
            {thumbs.map((t) => (
              <View key={t.key} style={[styles.thumb, { borderRadius: radius.md }]}>
                <Image source={{ uri: t.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
                {t.cover ? (
                  <View style={[styles.coverTag, { backgroundColor: colors.primary }]}>
                    <AppText variant="caption" color="#fff" style={{ fontWeight: '700' }}>
                      Cover
                    </AppText>
                  </View>
                ) : null}
                <Pressable
                  onPress={t.onRemove}
                  accessibilityRole="button"
                  accessibilityLabel="Remove photo"
                  hitSlop={6}
                  style={styles.remove}
                >
                  <Ionicons name="close" size={16} color="#fff" />
                </Pressable>
              </View>
            ))}
            {room > 0 ? (
              <Pressable
                onPress={() => void addPhotos()}
                accessibilityRole="button"
                accessibilityLabel="Add photos"
                style={[
                  styles.thumb,
                  styles.add,
                  {
                    borderRadius: radius.md,
                    borderColor: colors.primary,
                    backgroundColor: colors.primarySoft,
                  },
                ]}
              >
                <Ionicons name="images-outline" size={26} color={colors.primary} />
                <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                  Add photos
                </AppText>
              </Pressable>
            ) : null}
          </ScrollView>
          <AppText variant="caption" muted>
            The first photo is the cover. Pick several at once, up to {MAX_PROJECT_PHOTOS}.
          </AppText>
        </View>

        <TextField label="Project title *" value={title} onChangeText={setTitle} />
        <TextField
          label="Description *"
          multiline
          hint="What you built and how you built it (at least 10 characters)"
          value={description}
          onChangeText={setDescription}
        />
        <TextField
          label="Tech used *"
          placeholder="Arduino, Python, 3D Printing"
          hint="Separate with commas"
          value={tech}
          onChangeText={setTech}
        />
        <TextField
          label="Demo link (optional)"
          autoCapitalize="none"
          keyboardType="url"
          placeholder="https://"
          value={demoUrl}
          onChangeText={setDemoUrl}
        />
        <TextField
          label="Code link (optional)"
          autoCapitalize="none"
          keyboardType="url"
          placeholder="https://github.com/..."
          value={repoUrl}
          onChangeText={setRepoUrl}
        />
        <AppText variant="label">Who can see this?</AppText>
        <SegmentedControl
          options={VISIBILITY_OPTIONS}
          value={visibility}
          onChange={setVisibility}
        />
        <AppText variant="caption" muted>
          {VISIBILITY_META[visibility].hint}
        </AppText>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 104, height: 104, overflow: 'hidden' },
  add: {
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  coverTag: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  remove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
