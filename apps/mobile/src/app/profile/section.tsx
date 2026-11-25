import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';

import { AppText, Button, ChoiceChip, Screen, ScreenHeader, TextField } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import {
  useDeleteSectionItem,
  useSaveSectionItem,
  type SectionKind,
} from '@/features/users/profileSections.api';
import { useProfile } from '@/features/users/users.api';
import { useAppTheme } from '@/theme';

const EMPLOYMENT = ['Full-time', 'Part-time', 'Internship', 'Freelance', 'Volunteer'];
const WORK_MODE = ['On-site', 'Hybrid', 'Remote'];

/** "MM/YYYY" while typing -> "YYYY-MM-01" (or undefined). */
const toIsoMonth = (v: string) => {
  const m = /^(\d{2})\/(\d{4})$/.exec(v.trim());
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return undefined;
  return `${m[2]}-${m[1]}-01`;
};
const fromIsoMonth = (iso?: string | null) => (iso ? `${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');
const formatMonthInput = (raw: string) => {
  const d = raw.replace(/\D/g, '').slice(0, 6);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
const toYear = (v: string) => (/^\d{4}$/.test(v.trim()) ? Number(v.trim()) : null);
const orNull = (v: string) => v.trim() || null;

const TITLES: Record<SectionKind, string> = {
  experience: 'Experience',
  education: 'Education',
  achievements: 'Achievement',
};

/** Add or edit one Experience / Education / Achievement item on your profile. */
export default function SectionItemScreen() {
  const { kind, id } = useLocalSearchParams<{ kind: SectionKind; id?: string }>();
  const { spacing } = useAppTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const profile = useProfile(userId);
  const save = useSaveSectionItem(kind);
  const remove = useDeleteSectionItem(kind);

  const existing =
    kind === 'experience'
      ? profile.data?.experiences.find((x) => x.id === id)
      : kind === 'education'
        ? profile.data?.educations.find((x) => x.id === id)
        : profile.data?.achievements.find((x) => x.id === id);
  const e = existing as Record<string, string | number | null> | undefined;
  const str = (k: string) => (e?.[k] == null ? '' : String(e[k]));

  // Shared form state; each kind uses its own fields.
  const [f, setF] = useState(() => ({
    title: str('title'),
    company: str('company'),
    employmentType: str('employmentType'),
    location: str('location'),
    workMode: str('workMode'),
    start: kind === 'experience' ? fromIsoMonth(str('startDate')) : '',
    end: kind === 'experience' ? fromIsoMonth(str('endDate')) : '',
    current: kind === 'experience' ? !!e && !e.endDate : false,
    description: str('description'),
    school: str('school'),
    degree: str('degree'),
    field: str('field'),
    startYear: str('startYear'),
    endYear: str('endYear'),
    activities: str('activities'),
    issuer: str('issuer'),
    date: str('date') ? fromIsoMonth(str('date')) : '',
    url: str('url'),
  }));
  const set = (k: keyof typeof f) => (v: string | boolean) => setF((s) => ({ ...s, [k]: v }));

  let body: Record<string, unknown> | null = null;
  let error: string | undefined;
  if (kind === 'experience') {
    const startDate = toIsoMonth(f.start);
    const endDate = f.current ? null : toIsoMonth(f.end);
    if (f.title.trim().length < 2 || f.company.trim().length < 2)
      error = 'Add a title and a company';
    else if (!startDate) error = 'Start date as MM/YYYY';
    else if (!f.current && !endDate) error = 'End date as MM/YYYY, or tick "I work here now"';
    else
      body = {
        title: f.title.trim(),
        company: f.company.trim(),
        employmentType: orNull(f.employmentType),
        location: orNull(f.location),
        workMode: orNull(f.workMode),
        startDate,
        endDate,
        description: orNull(f.description),
      };
  } else if (kind === 'education') {
    if (f.school.trim().length < 2) error = 'Add your school or university';
    else
      body = {
        school: f.school.trim(),
        degree: orNull(f.degree),
        field: orNull(f.field),
        startYear: toYear(f.startYear),
        endYear: toYear(f.endYear),
        activities: orNull(f.activities),
      };
  } else {
    if (f.title.trim().length < 2) error = 'Add a title';
    else if (f.url.trim() && !/^https?:\/\//.test(f.url.trim()))
      error = 'Link must start with https://';
    else
      body = {
        title: f.title.trim(),
        issuer: orNull(f.issuer),
        date: toIsoMonth(f.date) ?? null,
        url: orNull(f.url),
      };
  }

  const submit = () =>
    body &&
    save.mutate(
      { id, ...body },
      {
        onSuccess: () => router.back(),
        onError: (err) => Alert.alert('Could not save', err.message),
      },
    );

  const del = () =>
    id &&
    remove.mutate(id, {
      onSuccess: () => router.back(),
      onError: (err) => Alert.alert('Could not delete', err.message),
    });

  const chips = (options: string[], value: string, onPick: (v: string) => void) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {options.map((o) => (
        <ChoiceChip
          key={o}
          label={o}
          selected={value === o}
          onPress={() => onPick(value === o ? '' : o)}
        />
      ))}
    </View>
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
          <View style={{ gap: spacing.sm }}>
            {error && (f.title || f.school || f.company) ? (
              <AppText variant="caption" muted style={{ textAlign: 'center' }}>
                {error}
              </AppText>
            ) : null}
            <Button
              title="Save"
              size="lg"
              icon="checkmark"
              disabled={!body}
              loading={save.isPending}
              onPress={submit}
            />
          </View>
        }
      >
        <ScreenHeader back title={`${id ? 'Edit' : 'Add'} ${TITLES[kind]}`} />

        {kind === 'experience' ? (
          <>
            <TextField
              label="Title"
              placeholder="e.g. Developer"
              value={f.title}
              onChangeText={set('title')}
            />
            <TextField
              label="Company or organisation"
              placeholder="e.g. Mittyverse"
              value={f.company}
              onChangeText={set('company')}
            />
            <AppText variant="label">Employment type</AppText>
            {chips(EMPLOYMENT, f.employmentType, set('employmentType'))}
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Start (MM/YYYY)"
                  placeholder="06/2026"
                  keyboardType="number-pad"
                  value={f.start}
                  onChangeText={(t) => set('start')(formatMonthInput(t))}
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextField
                  label="End (MM/YYYY)"
                  placeholder={f.current ? 'Present' : '12/2026'}
                  keyboardType="number-pad"
                  editable={!f.current}
                  value={f.current ? '' : f.end}
                  onChangeText={(t) => set('end')(formatMonthInput(t))}
                />
              </View>
            </View>
            <View style={{ flexDirection: 'row' }}>
              <ChoiceChip
                label="I work here now"
                selected={f.current}
                onPress={() => set('current')(!f.current)}
              />
            </View>
            <TextField
              label="Location"
              placeholder="Gurugram, Haryana, India"
              value={f.location}
              onChangeText={set('location')}
            />
            <AppText variant="label">Work mode</AppText>
            {chips(WORK_MODE, f.workMode, set('workMode'))}
            <TextField
              label="What you did"
              multiline
              value={f.description}
              onChangeText={set('description')}
            />
          </>
        ) : kind === 'education' ? (
          <>
            <TextField
              label="School or university"
              placeholder="e.g. SGT University"
              value={f.school}
              onChangeText={set('school')}
            />
            <TextField
              label="Degree"
              placeholder="e.g. Bachelor of Technology - B.Tech"
              value={f.degree}
              onChangeText={set('degree')}
            />
            <TextField
              label="Field of study"
              placeholder="e.g. Artificial Intelligence"
              value={f.field}
              onChangeText={set('field')}
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Start year"
                  placeholder="2024"
                  keyboardType="number-pad"
                  value={f.startYear}
                  onChangeText={set('startYear')}
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextField
                  label="End year"
                  placeholder="2028"
                  keyboardType="number-pad"
                  value={f.endYear}
                  onChangeText={set('endYear')}
                />
              </View>
            </View>
            <TextField
              label="Activities and societies"
              multiline
              value={f.activities}
              onChangeText={set('activities')}
            />
          </>
        ) : (
          <>
            <TextField
              label="Title"
              placeholder="e.g. FTC Decode - Volunteer Coordinator"
              value={f.title}
              onChangeText={set('title')}
            />
            <TextField
              label="Issued by"
              placeholder="e.g. Mittyverse"
              value={f.issuer}
              onChangeText={set('issuer')}
            />
            <TextField
              label="Date (MM/YYYY)"
              placeholder="01/2026"
              keyboardType="number-pad"
              value={f.date}
              onChangeText={(t) => set('date')(formatMonthInput(t))}
            />
            <TextField
              label="Certificate link (optional)"
              placeholder="https://"
              autoCapitalize="none"
              keyboardType="url"
              value={f.url}
              onChangeText={set('url')}
            />
          </>
        )}

        {id ? (
          <Button
            title={`Delete ${TITLES[kind].toLowerCase()}`}
            icon="trash-outline"
            variant="danger"
            loading={remove.isPending}
            onPress={del}
            style={{ marginTop: spacing.md }}
          />
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}
