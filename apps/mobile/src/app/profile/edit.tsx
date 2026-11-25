import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform } from 'react-native';

import { Button, Screen, ScreenHeader, TextField } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { useUpdateProfile } from '@/features/users/users.api';
import { useAppTheme } from '@/theme';

const orNull = (v: string) => v.trim() || null;

export default function EditProfileScreen() {
  const { spacing } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const update = useUpdateProfile();
  const [form, setForm] = useState({
    name: user?.name ?? '',
    headline: user?.headline ?? '',
    location: user?.location ?? '',
    bio: user?.bio ?? '',
    skills: user?.skills.join(', ') ?? '',
    linkedinUrl: user?.linkedinUrl ?? '',
    githubUrl: user?.githubUrl ?? '',
    websiteUrl: user?.websiteUrl ?? '',
  });
  const set = (key: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  const save = () =>
    update.mutate(
      {
        name: form.name.trim(),
        headline: orNull(form.headline),
        location: orNull(form.location),
        bio: orNull(form.bio),
        skills: form.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        linkedinUrl: orNull(form.linkedinUrl),
        githubUrl: orNull(form.githubUrl),
        websiteUrl: orNull(form.websiteUrl),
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
        footer={<Button title="Save profile" size="lg" loading={update.isPending} onPress={save} />}
      >
        <ScreenHeader back title="Edit profile" />
        <TextField label="Name" value={form.name} onChangeText={set('name')} />
        <TextField
          label="Headline"
          placeholder="Young Maker | Robotics | AI"
          value={form.headline}
          onChangeText={set('headline')}
        />
        <TextField
          label="Location"
          placeholder="Gurugram"
          value={form.location}
          onChangeText={set('location')}
        />
        <TextField label="About" multiline value={form.bio} onChangeText={set('bio')} />
        <TextField
          label="Skills"
          hint="Separate with commas"
          value={form.skills}
          onChangeText={set('skills')}
        />
        <TextField
          label="LinkedIn URL"
          autoCapitalize="none"
          keyboardType="url"
          value={form.linkedinUrl}
          onChangeText={set('linkedinUrl')}
        />
        <TextField
          label="GitHub URL"
          autoCapitalize="none"
          keyboardType="url"
          value={form.githubUrl}
          onChangeText={set('githubUrl')}
        />
        <TextField
          label="Website"
          autoCapitalize="none"
          keyboardType="url"
          value={form.websiteUrl}
          onChangeText={set('websiteUrl')}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
