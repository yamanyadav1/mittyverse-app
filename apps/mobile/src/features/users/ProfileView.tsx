import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useState, type ComponentProps, type PropsWithChildren, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Button, Chip } from '@/components/ui';
import { FeeList } from '@/features/fees/FeeList';
import { useMyFees } from '@/features/fees/fees.api';
import { PhotoGrid } from '@/features/gallery/PhotoGrid';
import { VISIBILITY_META } from '@/features/projects/projects.api';
import { useAppTheme } from '@/theme';
import type { Profile, Project } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';
import { pickMedia } from '@/utils/media';

import { downloadProfilePdf } from './profilePdf';
import { useUploadAvatar, useUploadCover } from './users.api';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface ProfileViewProps {
  profile: Profile;
  isOwn: boolean;
  /** Extra sections (e.g. attendance + fees when a mentor views a student). */
  extra?: ReactNode;
  /** Shows a back button on the banner (when opened from another screen). */
  showBack?: boolean;
}

function IconButton({
  icon,
  onPress,
  label,
  color,
  style,
  loading,
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  color?: string;
  style?: object;
  loading?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={color ?? colors.text} />
      ) : (
        <Ionicons name={icon} size={22} color={color ?? colors.text} />
      )}
    </Pressable>
  );
}

/** LinkedIn-style section card separated by a thick grey band. */
function Section({
  title,
  onAdd,
  children,
}: PropsWithChildren<{ title: string; onAdd?: () => void }>) {
  const { colors, spacing } = useAppTheme();
  return (
    <>
      <View style={[styles.band, { backgroundColor: colors.surfaceAlt }]} />
      <View style={{ gap: spacing.md, paddingVertical: spacing.sm }}>
        <View style={styles.row}>
          <AppText variant="heading" style={{ flex: 1 }}>
            {title}
          </AppText>
          {onAdd ? <IconButton icon="add" label={`Add to ${title}`} onPress={onAdd} /> : null}
        </View>
        {children}
      </View>
    </>
  );
}

function ProjectRow({ project, last }: { project: Project; last: boolean }) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <View
      style={[
        styles.row,
        styles.projectRow,
        { gap: spacing.md, borderBottomColor: colors.border },
        last && { borderBottomWidth: 0 },
      ]}
    >
      {project.coverUrl ? (
        <Image
          source={{ uri: project.coverUrl }}
          style={[styles.thumb, { borderRadius: radius.sm }]}
          contentFit="cover"
        />
      ) : (
        <View
          style={[
            styles.thumb,
            styles.center,
            { borderRadius: radius.sm, backgroundColor: colors.primarySoft },
          ]}
        >
          <Ionicons name="construct" size={26} color={colors.primary} />
        </View>
      )}
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="label" style={{ fontSize: 16 }}>
          {project.title}
        </AppText>
        <AppText variant="caption" muted>
          {formatDate(project.createdAt, { day: undefined })}
          {project.techStack.length ? ` · ${project.techStack.join(', ')}` : ''}
        </AppText>
        {project.visibility !== 'PUBLIC' ? (
          <View style={[styles.row, { gap: 4 }]}>
            <Ionicons
              name={VISIBILITY_META[project.visibility].icon}
              size={13}
              color={colors.textMuted}
            />
            <AppText variant="caption" muted>
              {VISIBILITY_META[project.visibility].label}
            </AppText>
          </View>
        ) : null}
        <AppText numberOfLines={3}>{project.description}</AppText>
        {project.demoUrl || project.repoUrl ? (
          <View style={[styles.row, { gap: spacing.md, marginTop: 4 }]}>
            {project.demoUrl ? (
              <AppText
                variant="label"
                color={colors.primary}
                onPress={() => void Linking.openURL(project.demoUrl!)}
              >
                View demo ↗
              </AppText>
            ) : null}
            {project.repoUrl ? (
              <AppText
                variant="label"
                color={colors.primary}
                onPress={() => void Linking.openURL(project.repoUrl!)}
              >
                Code ↗
              </AppText>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function StatsCard({ profile }: { profile: Profile }) {
  const { colors, spacing, radius } = useAppTheme();
  const rows: { icon: IconName; label: string; value: string }[] = [
    {
      icon: 'person-outline',
      label: 'Member since',
      value: formatDate(profile.stats.memberSince, { day: undefined }),
    },
    {
      icon: 'school-outline',
      label: 'Classes attended',
      value: String(profile.stats.classesAttended),
    },
    { icon: 'construct-outline', label: 'Projects', value: String(profile._count.projects) },
    { icon: 'images-outline', label: 'Photos', value: String(profile._count.gallery) },
  ];
  return (
    <View
      style={{
        backgroundColor: colors.surfaceAlt,
        borderRadius: radius.lg,
        padding: spacing.md,
        gap: spacing.sm,
      }}
    >
      {rows.map((r) => (
        <View key={r.label} style={[styles.row, { gap: spacing.sm }]}>
          <Ionicons name={r.icon} size={18} color={colors.primary} />
          <AppText style={{ flex: 1 }}>{r.label}</AppText>
          <AppText variant="label">{r.value}</AppText>
        </View>
      ))}
    </View>
  );
}

/** Fees live inside the student's own profile (never on the public view or the PDF). */
function MyFees() {
  const { colors, spacing } = useAppTheme();
  const fees = useMyFees();
  if (!fees.data) return <ActivityIndicator color={colors.primary} />;
  const { summary, items } = fees.data;
  return (
    <View style={{ gap: spacing.md }}>
      <View style={[styles.row, { gap: spacing.lg }]}>
        <View>
          <AppText variant="caption" muted>
            Due
          </AppText>
          <AppText variant="heading" color={summary.due ? colors.danger : colors.success}>
            {formatMoney(summary.due)}
          </AppText>
        </View>
        <View>
          <AppText variant="caption" muted>
            Paid
          </AppText>
          <AppText variant="heading" color={colors.success}>
            {formatMoney(summary.paid)}
          </AppText>
        </View>
      </View>
      {items.length ? <FeeList items={items} /> : <AppText muted>Koi fees record nahi.</AppText>}
    </View>
  );
}

/**
 * LinkedIn-style profile: cover banner, overlapping photo, name + verified badge,
 * headline, org and location, action buttons, then About / Skills / Projects / Gallery.
 */
export function ProfileView({ profile, isOwn, extra, showBack }: ProfileViewProps) {
  const { colors, spacing } = useAppTheme();
  const uploadAvatar = useUploadAvatar();
  const uploadCover = useUploadCover();
  const [downloading, setDownloading] = useState(false);
  const isStudent = profile.role === 'STUDENT';

  const changeImage = async (kind: 'avatar' | 'cover') => {
    const file = await pickMedia('images');
    if (!file) return;
    (kind === 'avatar' ? uploadAvatar : uploadCover).mutate(file, {
      onError: (e) => Alert.alert('Upload failed', e.message),
    });
  };

  const download = async () => {
    setDownloading(true);
    try {
      await downloadProfilePdf(profile);
    } catch (e) {
      Alert.alert('Download failed', e instanceof Error ? e.message : 'Please try again');
    } finally {
      setDownloading(false);
    }
  };

  const addProject = () => router.push('/projects/new');

  return (
    <View>
      {/* Cover banner */}
      <View style={[styles.banner, { backgroundColor: colors.primary }]}>
        {profile.coverUrl ? (
          <Image
            source={{ uri: profile.coverUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : (
          <>
            <View style={[styles.circle, styles.circleLg, { backgroundColor: colors.accent }]} />
            <View
              style={[styles.circle, styles.circleSm, { backgroundColor: colors.primaryDark }]}
            />
            <View style={[styles.bannerText, showBack && { left: 72 }]}>
              <AppText variant="heading" color={colors.onPrimary}>
                Learn by doing.
              </AppText>
              <AppText variant="heading" color="#D8C8FF">
                Build the future.
              </AppText>
            </View>
          </>
        )}
        {showBack ? (
          <IconButton
            icon="arrow-back"
            label="Go back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            color={colors.text}
            style={[styles.bannerBack, { backgroundColor: 'rgba(255,255,255,0.9)' }]}
          />
        ) : null}
        {isOwn ? (
          <IconButton
            icon="pencil"
            label="Change cover photo"
            onPress={() => void changeImage('cover')}
            loading={uploadCover.isPending}
            color={colors.text}
            style={[styles.bannerEdit, { backgroundColor: 'rgba(255,255,255,0.9)' }]}
          />
        ) : null}
      </View>

      {/* Photo + quick icons */}
      <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
        <Pressable
          onPress={isOwn ? () => void changeImage('avatar') : undefined}
          disabled={!isOwn}
          accessibilityLabel={isOwn ? 'Change profile photo' : profile.name}
          style={[styles.avatarWrap, { borderColor: colors.background }]}
        >
          <Avatar name={profile.name} uri={profile.avatarUrl} size={112} />
          {isOwn ? (
            <View style={[styles.camera, { backgroundColor: colors.primary }]}>
              {uploadAvatar.isPending ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Ionicons name="camera" size={15} color={colors.onPrimary} />
              )}
            </View>
          ) : null}
        </Pressable>
        <View style={[styles.row, { paddingTop: spacing.sm }]}>
          {profile.linkedinUrl ? (
            <IconButton
              icon="logo-linkedin"
              label="LinkedIn"
              color="#0A66C2"
              onPress={() => void Linking.openURL(profile.linkedinUrl!)}
            />
          ) : null}
          {profile.githubUrl ? (
            <IconButton
              icon="logo-github"
              label="GitHub"
              onPress={() => void Linking.openURL(profile.githubUrl!)}
            />
          ) : null}
          {isOwn ? (
            <IconButton
              icon="create-outline"
              label="Edit profile"
              onPress={() => router.push('/profile/edit')}
            />
          ) : null}
        </View>
      </View>

      {/* Identity */}
      <View style={{ gap: 4, marginTop: spacing.sm }}>
        <View style={[styles.row, { gap: 8 }]}>
          <AppText variant="title" style={{ flexShrink: 1 }}>
            {profile.name}
          </AppText>
          <Ionicons
            name="shield-checkmark-outline"
            size={22}
            color={colors.primary}
            accessibilityLabel="Verified Mittyverse member"
          />
        </View>
        <AppText style={{ fontSize: 17, lineHeight: 23 }}>
          {profile.headline ??
            (isStudent ? 'Young Maker @ Mittyverse Makerspace' : 'Mentor @ Mittyverse')}
        </AppText>
        <AppText>
          {['Mittyverse Makerspace', isStudent ? profile.batch?.name : 'Mentor']
            .filter(Boolean)
            .join(' · ')}
        </AppText>
        {profile.location ? <AppText muted>{profile.location}</AppText> : null}
      </View>

      {/* Actions */}
      <View
        style={[styles.row, { gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.md }]}
      >
        {isOwn && isStudent ? (
          <Button title="Add project" icon="add" onPress={addProject} style={{ flex: 1 }} />
        ) : null}
        <Button
          title="Download"
          icon="download-outline"
          variant={isOwn && isStudent ? 'outline' : 'primary'}
          onPress={() => void download()}
          loading={downloading}
          style={{ flex: 1 }}
        />
      </View>

      {isStudent ? <StatsCard profile={profile} /> : null}

      {extra ? (
        <>
          <View style={[styles.band, { backgroundColor: colors.surfaceAlt }]} />
          <View style={{ paddingVertical: spacing.sm }}>{extra}</View>
        </>
      ) : null}

      {profile.bio || isOwn ? (
        <Section title="About">
          <AppText muted={!profile.bio}>
            {profile.bio ?? 'Apne baare mein likho: kya banana pasand hai, kya seekh rahe ho.'}
          </AppText>
        </Section>
      ) : null}

      {profile.skills.length ? (
        <Section title="Skills">
          <View style={[styles.row, { flexWrap: 'wrap', gap: 6 }]}>
            {profile.skills.map((s) => (
              <Chip key={s} label={s} tone="primary" />
            ))}
          </View>
        </Section>
      ) : null}

      {isStudent ? (
        <>
          <Section title="Projects" onAdd={isOwn ? addProject : undefined}>
            {profile.projects.length ? (
              profile.projects.map((p, i) => (
                <ProjectRow key={p.id} project={p} last={i === profile.projects.length - 1} />
              ))
            ) : (
              <AppText muted>
                {isOwn
                  ? 'Apna pehla project add karo, sabko dikhao kya banaya!'
                  : 'Abhi koi project nahi.'}
              </AppText>
            )}
          </Section>

          <Section title="Recent classes">
            {profile.recentClasses.length ? (
              profile.recentClasses.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => router.push({ pathname: '/lessons/[id]', params: { id: c.id } })}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.row,
                    styles.listRow,
                    { gap: spacing.md, opacity: pressed ? 0.6 : 1 },
                  ]}
                >
                  <View style={[styles.dateBox, { backgroundColor: colors.primarySoft }]}>
                    <AppText variant="label" color={colors.primary}>
                      {new Date(c.date).getUTCDate()}
                    </AppText>
                    <AppText variant="caption" color={colors.primary} style={{ fontSize: 11 }}>
                      {formatDate(c.date, { day: undefined, year: undefined })}
                    </AppText>
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="label">{c.title}</AppText>
                    <AppText variant="caption" muted numberOfLines={1}>
                      with {c.mentor.name}
                    </AppText>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              ))
            ) : (
              <AppText muted>Abhi koi class attend nahi ki.</AppText>
            )}
          </Section>

          {profile.mentors.length ? (
            <Section title="My mentors">
              <View style={[styles.row, { gap: spacing.lg, flexWrap: 'wrap' }]}>
                {profile.mentors.map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() => router.push({ pathname: '/users/[id]', params: { id: m.id } })}
                    style={{ alignItems: 'center', gap: 6, width: 84 }}
                    accessibilityRole="button"
                    accessibilityLabel={m.name}
                  >
                    <Avatar name={m.name} uri={m.avatarUrl} size={56} />
                    <AppText variant="caption" numberOfLines={2} style={{ textAlign: 'center' }}>
                      {m.name}
                    </AppText>
                  </Pressable>
                ))}
              </View>
            </Section>
          ) : null}

          {isOwn ? (
            <Section title="Fees">
              <MyFees />
            </Section>
          ) : null}

          <Section title="Gallery">
            {profile.gallery.length ? (
              <PhotoGrid items={profile.gallery} />
            ) : (
              <AppText muted>Abhi koi photo nahi.</AppText>
            )}
          </Section>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  banner: { height: 150, marginHorizontal: -16, marginTop: -16, overflow: 'hidden' },
  bannerText: { position: 'absolute', left: 20, top: 22 },
  bannerEdit: { position: 'absolute', right: 14, top: 14, borderRadius: 22 },
  bannerBack: { position: 'absolute', left: 14, top: 14, borderRadius: 22 },
  circle: { position: 'absolute', borderRadius: 999 },
  circleLg: { width: 220, height: 220, right: -60, top: -70, opacity: 0.5 },
  circleSm: { width: 120, height: 120, right: 90, bottom: -70, opacity: 0.6 },
  avatarWrap: { marginTop: -64, borderWidth: 4, borderRadius: 64 },
  camera: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  band: { height: 8, marginHorizontal: -16, marginVertical: 12 },
  projectRow: {
    alignItems: 'flex-start',
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  thumb: { width: 64, height: 64 },
  listRow: { minHeight: 56 },
  dateBox: {
    width: 52,
    height: 52,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
