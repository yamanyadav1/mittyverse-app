import { router } from 'expo-router';
import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet } from 'react-native';

import {
  AppText,
  Button,
  Screen,
  ScreenHeader,
  SegmentedControl,
  TextField,
} from '@/components/ui';
import {
  useCreateProject,
  VISIBILITY_META,
  VISIBILITY_OPTIONS,
} from '@/features/projects/projects.api';
import type { UploadFile } from '@/services/api/client';
import type { Visibility } from '@/types/models';
import { useAppTheme } from '@/theme';
import { pickMedia } from '@/utils/media';

export default function NewProjectScreen() {
  const { spacing, colors, radius } = useAppTheme();
  const [cover, setCover] = useState<UploadFile | null>(null);
  const [visibility, setVisibility] = useState<Visibility>('PUBLIC');
  const create = useCreateProject();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tech, setTech] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');

  const canSave = title.trim().length >= 2 && description.trim().length >= 10;

  const save = () =>
    create.mutate(
      {
        title: title.trim(),
        description: description.trim(),
        techStack: tech
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        demoUrl: demoUrl.trim() || null,
        repoUrl: repoUrl.trim() || null,
        cover,
        visibility,
      },
      { onSuccess: () => router.back(), onError: (e) => Alert.alert('Save failed', e.message) },
    );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen
        scroll
        style={{ gap: spacing.md }}
        edges={['top', 'left', 'right', 'bottom']}
        footer={
          <Button
            title="Add project"
            size="lg"
            disabled={!canSave}
            loading={create.isPending}
            onPress={save}
          />
        }
      >
        <ScreenHeader back overline="Portfolio" title="New project" />
        <Pressable
          onPress={async () => setCover((await pickMedia('images')) ?? cover)}
          accessibilityRole="button"
          accessibilityLabel="Add project photo"
          style={[
            styles.photo,
            {
              borderColor: colors.primary,
              borderRadius: radius.lg,
              backgroundColor: colors.primarySoft,
            },
          ]}
        >
          {cover ? (
            <Image source={{ uri: cover.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <>
              <Ionicons name="image-outline" size={36} color={colors.primary} />
              <AppText variant="label" color={colors.primary}>
                Add project photo
              </AppText>
            </>
          )}
        </Pressable>
        <TextField label="Project title" value={title} onChangeText={setTitle} />
        <TextField
          label="Description"
          multiline
          hint="Kya banaya, kaise banaya (min 10 characters)"
          value={description}
          onChangeText={setDescription}
        />
        <TextField
          label="Tech used"
          placeholder="Arduino, Python, 3D Printing"
          hint="Comma se alag karo"
          value={tech}
          onChangeText={setTech}
        />
        <TextField
          label="Demo link (optional)"
          autoCapitalize="none"
          keyboardType="url"
          value={demoUrl}
          onChangeText={setDemoUrl}
        />
        <TextField
          label="Code link (optional)"
          autoCapitalize="none"
          keyboardType="url"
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
  photo: {
    height: 170,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
});
