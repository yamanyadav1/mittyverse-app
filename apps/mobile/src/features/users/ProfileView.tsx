import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useState, type ComponentProps, type PropsWithChildren, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Button, Chip } from '@/components/ui';
import { useMyAttendance } from '@/features/attendance/attendance.api';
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

const MARK = require('../../../assets/brand/mark-white.png');

interface ProfileViewProps {
  profile: Profile;
  isOwn: boolean;
  /** Extra sections (e.g. attendance + fees when a mentor views a student). */
  extra?: ReactNode;
  /** Shows a back button on the cover (when opened from another screen). */
  showBack?: boolean;
}

function RoundIcon({
  icon,
  onPress,
  label,
  loading,
  style,
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  loading?: boolean;
  style?: object;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.roundIcon, { opacity: pressed ? 0.7 : 1 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <Ionicons name={icon} size={20} color={colors.text} />
      )}
    </Pressable>
  );
}

/** A row with icon, title and chevron that opens its content right below (one tap). */
function Row({
  icon,
  title,
  badge,
  open,
  onToggle,
  children,
  last,
}: PropsWithChildren<{
  icon: IconName;
  title: string;
  badge?: string;
  open: boolean;
  onToggle: () => void;
  last?: boolean;
}>) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <View style={!last && { borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        style={({ pressed }) => [
          styles.rowBtn,
          { gap: spacing.md, backgroundColor: pressed ? colors.surfaceAlt : 'transparent' },
        ]}
      >
        <Ionicons name={icon} size={20} color={colors.text} />
        <AppText variant="label" style={{ flex: 1 }}>
          {title}
        </AppText>
        {badge ? (
          <View
            style={[
              styles.badge,
              { backgroundColor: colors.primarySoft, borderRadius: radius.pill },
            ]}
          >
            <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
              {badge}
            </AppText>
          </View>
        ) : null}
        <Ionicons
          name={open ? 'chevron-down' : 'chevron-forward'}
          size={18}
          color={colors.textMuted}
        />
      </Pressable>
      {open ? (
        <View style={{ gap: spacing.md, paddingBottom: spacing.md, paddingHorizontal: 4 }}>
          {children}
        </View>
      ) : null}
    </View>
  );
}

function ProjectItem({ project }: { project: Project }) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <View style={[styles.row, { gap: spacing.md, alignItems: 'flex-start' }]}>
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
          <Ionicons name="construct" size={24} color={colors.primary} />
        </View>
      )}
      <View style={{ flex: 1, gap: 3 }}>
        <AppText variant="label">{project.title}</AppText>
        <AppText variant="caption" muted>
          {formatDate(project.createdAt, { day: undefined })}
          {project.techStack.length ? ` · ${project.techStack.join(', ')}` : ''}
        </AppText>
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
        <AppText numberOfLines={3}>{project.description}</AppText>
        {project.demoUrl || project.repoUrl ? (
          <View style={[styles.row, { gap: spacing.md, marginTop: 2 }]}>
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

function Stat({ value, label }: { value: string; label: string }) {
  const { colors, radius } = useAppTheme();
  return (
    <View
      style={[
        styles.stat,
        { borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surface },
      ]}
    >
      <AppText variant="heading" style={{ fontSize: 20 }}>
        {value}
      </AppText>
      <AppText variant="caption" muted>
        {label}
      </AppText>
    </View>
  );
}

/** Own attendance % (only the student can load their own report). */
function OwnAttendanceStat() {
  const q = useMyAttendance();
  return <Stat value={q.data ? `${q.data.summary.percentage}%` : '–'} label="Attendance" />;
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
 * Profile: cover card with overlapping photo, name + verified badge, headline,
 * three stats, then one-tap rows (About, Skills, Projects, …) and the PDF download.
 */
export function ProfileView({ profile, isOwn, extra, showBack }: ProfileViewProps) {
  const { colors, spacing, radius } = useAppTheme();
  const uploadAvatar = useUploadAvatar();
  const uploadCover = useUploadCover();
  const [downloading, setDownloading] = useState(false);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const isStudent = profile.role === 'STUDENT';
  const toggle = (key: string) => () => setOpenRow((cur) => (cur === key ? null : key));
  const publicProjects = profile.projects.filter((p) => p.visibility === 'PUBLIC').length;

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

  const rows: {
    key: string;
    icon: IconName;
    title: string;
    badge?: string;
    content: ReactNode;
  }[] = [];

  if (profile.bio || isOwn)
    rows.push({
      key: 'about',
      icon: 'person-outline',
      title: 'About',
      content: (
        <AppText muted={!profile.bio}>
          {profile.bio ?? 'Apne baare mein likho: kya banana pasand hai, kya seekh rahe ho.'}
        </AppText>
      ),
    });

  if (profile.skills.length || isOwn)
    rows.push({
      key: 'skills',
      icon: 'ribbon-outline',
      title: 'Skills',
      content: profile.skills.length ? (
        <View style={[styles.row, { flexWrap: 'wrap', gap: 6 }]}>
          {profile.skills.map((s) => (
            <Chip key={s} label={s} tone="primary" />
          ))}
        </View>
      ) : (
        <AppText muted>Edit profile mein apni skills add karo.</AppText>
      ),
    });

  if (isStudent) {
    rows.push({
      key: 'projects',
      icon: 'briefcase-outline',
      title: 'Projects',
      badge: `Public (${publicProjects})`,
      content: (
        <>
          {profile.projects.length ? (
            profile.projects.map((p) => <ProjectItem key={p.id} project={p} />)
          ) : (
            <AppText muted>
              {isOwn
                ? 'Apna pehla project add karo, sabko dikhao kya banaya!'
                : 'Abhi koi project nahi.'}
            </AppText>
          )}
          {isOwn ? (
            <Button title="Add project" icon="add" variant="outline" onPress={addProject} />
          ) : null}
        </>
      ),
    });

    rows.push({
      key: 'classes',
      icon: 'calendar-outline',
      title: 'Recent Classes',
      content: profile.recentClasses.length ? (
        profile.recentClasses.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => router.push({ pathname: '/lessons/[id]', params: { id: c.id } })}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, { gap: spacing.md, opacity: pressed ? 0.6 : 1 }]}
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
      ),
    });

    rows.push({
      key: 'mentors',
      icon: 'people-outline',
      title: 'My Mentors',
      content: profile.mentors.length ? (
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
      ) : (
        <AppText muted>Abhi koi mentor assign nahi hua.</AppText>
      ),
    });

    if (isOwn)
      rows.push({
        key: 'fees',
        icon: 'wallet-outline',
        title: 'Fees & Payments',
        content: <MyFees />,
      });

    rows.push({
      key: 'gallery',
      icon: 'images-outline',
      title: 'Gallery',
      badge: profile._count.gallery ? String(profile._count.gallery) : undefined,
      content: profile.gallery.length ? (
        <PhotoGrid items={profile.gallery} />
      ) : (
        <AppText muted>Abhi koi photo nahi.</AppText>
      ),
    });
  }

  return (
    <View style={{ gap: spacing.md }}>
      {/* Cover card */}
      <View style={[styles.cover, { backgroundColor: colors.primary, borderRadius: radius.lg }]}>
        {profile.coverUrl ? (
          <Image
            source={{ uri: profile.coverUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : (
          <>
            <View style={[styles.glow, { backgroundColor: colors.accent }]} />
            <Image source={MARK} style={styles.coverMark} contentFit="contain" />
          </>
        )}
        {showBack ? (
          <RoundIcon
            icon="arrow-back"
            label="Go back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={styles.coverLeft}
          />
        ) : null}
        {isOwn ? (
          <RoundIcon
            icon="camera-outline"
            label="Change cover photo"
            onPress={() => void changeImage('cover')}
            loading={uploadCover.isPending}
            style={styles.coverRight}
          />
        ) : null}
      </View>

      {/* Photo + identity */}
      <View style={[styles.row, { gap: spacing.md, marginTop: -56, paddingHorizontal: 12 }]}>
        <Pressable
          onPress={isOwn ? () => void changeImage('avatar') : undefined}
          disabled={!isOwn}
          accessibilityLabel={isOwn ? 'Change profile photo' : profile.name}
          style={[styles.avatarWrap, { borderColor: colors.background }]}
        >
          <Avatar name={profile.name} uri={profile.avatarUrl} size={100} />
          {isOwn ? (
            <View style={[styles.camera, { backgroundColor: colors.primary }]}>
              {uploadAvatar.isPending ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Ionicons name="camera" size={14} color={colors.onPrimary} />
              )}
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={{ gap: 4 }}>
        <View style={[styles.row, { gap: 6 }]}>
          <AppText variant="title" style={{ flexShrink: 1, fontSize: 22 }}>
            {profile.name}
          </AppText>
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={colors.primary}
            accessibilityLabel="Verified Mittyverse member"
          />
        </View>
        <AppText>
          {profile.headline ??
            (isStudent ? 'Young Maker @ Mittyverse Makerspace' : 'Mentor @ Mittyverse')}
        </AppText>
        {profile.location || profile.batch ? (
          <AppText muted>
            {[isStudent ? profile.batch?.name : null, profile.location].filter(Boolean).join(' · ')}
          </AppText>
        ) : null}
        <View
          style={[
            styles.orgPill,
            { backgroundColor: colors.primarySoft, borderRadius: radius.pill },
          ]}
        >
          <Ionicons name="school" size={13} color={colors.primary} />
          <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
            Mittyverse Makerspace
          </AppText>
        </View>
        <View style={[styles.row, { gap: spacing.sm, marginTop: 4 }]}>
          {profile.linkedinUrl ? (
            <RoundIcon
              icon="logo-linkedin"
              label="LinkedIn"
              onPress={() => void Linking.openURL(profile.linkedinUrl!)}
              style={{ backgroundColor: colors.surfaceAlt }}
            />
          ) : null}
          {profile.githubUrl ? (
            <RoundIcon
              icon="logo-github"
              label="GitHub"
              onPress={() => void Linking.openURL(profile.githubUrl!)}
              style={{ backgroundColor: colors.surfaceAlt }}
            />
          ) : null}
        </View>
      </View>

      {isStudent ? (
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Stat value={String(profile._count.projects)} label="Projects" />
          <Stat value={String(profile.mentors.length)} label="Mentors" />
          {isOwn ? (
            <OwnAttendanceStat />
          ) : (
            <Stat value={String(profile.stats.classesAttended)} label="Classes" />
          )}
        </View>
      ) : null}

      {extra ? <View style={{ gap: spacing.md }}>{extra}</View> : null}

      {rows.length ? (
        <View
          style={[
            styles.rows,
            { borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: spacing.md },
          ]}
        >
          {rows.map((r, i) => (
            <Row
              key={r.key}
              icon={r.icon}
              title={r.title}
              badge={r.badge}
              open={openRow === r.key}
              onToggle={toggle(r.key)}
              last={i === rows.length - 1}
            >
              {r.content}
            </Row>
          ))}
        </View>
      ) : null}

      <Button
        title="Download Profile (PDF)"
        icon="download-outline"
        size="lg"
        onPress={() => void download()}
        loading={downloading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  cover: { height: 140, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    right: -70,
    top: -120,
    opacity: 0.5,
  },
  coverMark: { width: 150, height: 120, opacity: 0.2, marginLeft: 120, marginTop: 30 },
  coverLeft: { position: 'absolute', left: 12, top: 12, backgroundColor: 'rgba(255,255,255,0.92)' },
  coverRight: {
    position: 'absolute',
    right: 12,
    top: 12,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  roundIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: { borderWidth: 4, borderRadius: 56 },
  camera: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orgPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4,
  },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12, borderWidth: 1, gap: 2 },
  rows: { borderWidth: 1 },
  rowBtn: { flexDirection: 'row', alignItems: 'center', minHeight: 54 },
  badge: { paddingHorizontal: 10, paddingVertical: 3 },
  thumb: { width: 56, height: 56 },
  dateBox: {
    width: 50,
    height: 50,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
