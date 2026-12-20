import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { openWebLink } from '@/utils/web-links';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, type ComponentProps, type PropsWithChildren, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { Achievement, Education, Experience, Profile, Project } from '@/types/models';
import { pickMedia } from '@/utils/media';

import type { MenuItem } from './ProfileTopBar';
import type { SectionKind } from './profileSections.api';
import { useUploadAvatar, useUploadCover } from './users.api';

type IconName = ComponentProps<typeof Ionicons>['name'];

const PROJECT_FALLBACK = require('../../../assets/brand/robotics-pro.jpg');

/** Stitch tints: lavender for skills and icons, lighter lavender for tags. */
const SKILL = { bg: '#EADDFF', fg: '#230C4B' };
const TAG = { bg: '#EBDCFF', fg: '#260059' };

interface ProfileViewProps {
  profile: Profile;
  isOwn: boolean;
  /** Extra sections (e.g. attendance + fees when a mentor views a student). */
  extra?: ReactNode;
  /** ⋮ menu on the cover photo (share / download PDF...). */
  menu?: MenuItem[];
  /** Shown after every section (e.g. a student's sign-up answers for mentors). */
  footer?: ReactNode;
}

const editSection = (kind: SectionKind, id?: string) =>
  router.push({ pathname: '/profile/section', params: { kind, ...(id ? { id } : {}) } });

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });

function IconBtn({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [
        styles.iconBtn,
        { backgroundColor: pressed ? colors.surfaceAlt : 'transparent' },
      ]}
    >
      <Ionicons name={icon} size={20} color={colors.textMuted} />
    </Pressable>
  );
}

/** White card section: serif title, optional + / edit / View All on the right. */
function Section({
  title,
  onAdd,
  onEdit,
  action,
  onAction,
  children,
}: PropsWithChildren<{
  title: string;
  onAdd?: () => void;
  onEdit?: () => void;
  action?: string;
  onAction?: () => void;
}>) {
  const { colors, spacing, radius, shadow } = useAppTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: spacing.md,
          gap: spacing.md,
        },
        shadow.card,
      ]}
    >
      <View style={[styles.row, { gap: 2 }]}>
        <AppText variant="heading" style={{ flex: 1 }}>
          {title}
        </AppText>
        {action && onAction ? (
          <Pressable
            onPress={onAction}
            accessibilityRole="button"
            hitSlop={8}
            style={[styles.row, { gap: 2, marginRight: 4 }]}
          >
            <AppText variant="label" color={colors.primary}>
              {action}
            </AppText>
            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
          </Pressable>
        ) : null}
        {onAdd ? <IconBtn icon="add" label={`Add to ${title}`} onPress={onAdd} /> : null}
        {onEdit ? <IconBtn icon="pencil-outline" label={`Edit ${title}`} onPress={onEdit} /> : null}
      </View>
      {children}
    </View>
  );
}

/** Text clamped to a few lines with "…more" / "Show less". */
function MoreText({ text, lines = 4 }: { text: string; lines?: number }) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  const long = text.length > lines * 45;
  return (
    <View style={{ gap: 2 }}>
      <AppText muted numberOfLines={open || !long ? undefined : lines} style={{ lineHeight: 22 }}>
        {text}
      </AppText>
      {long ? (
        <AppText variant="label" color={colors.primary} onPress={() => setOpen((o) => !o)}>
          {open ? 'Show less' : '…more'}
        </AppText>
      ) : null}
    </View>
  );
}

function Tag({ label }: { label: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: TAG.bg }]}>
      <AppText variant="caption" color={TAG.fg} style={{ fontWeight: '600', fontSize: 11 }}>
        {label}
      </AppText>
    </View>
  );
}

/** Lavender square with an icon, in front of experience / education rows. */
function IconSquare({ icon, alt }: { icon: IconName; alt?: boolean }) {
  const tint = alt ? SKILL : TAG;
  return (
    <View style={[styles.square, { backgroundColor: tint.bg }]}>
      <Ionicons name={icon} size={20} color={tint.fg} />
    </View>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const { colors, radius } = useAppTheme();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/projects/[id]', params: { id: project.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Open project ${project.title}`}
      style={({ pressed }) => [
        styles.project,
        { borderRadius: radius.lg, backgroundColor: pressed ? '#EAEAEA' : colors.surfaceAlt },
      ]}
    >
      <Image
        source={project.coverUrl ? { uri: project.coverUrl } : PROJECT_FALLBACK}
        style={styles.projectImg}
        contentFit="cover"
      />
      <View style={{ padding: 16, gap: 6 }}>
        <AppText variant="label" style={{ fontSize: 16 }} numberOfLines={2}>
          {project.title}
        </AppText>
        <AppText variant="caption" muted numberOfLines={2} style={{ fontSize: 13, lineHeight: 18 }}>
          {project.description}
        </AppText>
        {project.techStack.length ? (
          <View style={[styles.row, { gap: 6, flexWrap: 'wrap', marginTop: 2 }]}>
            {project.techStack.slice(0, 4).map((t) => (
              <Tag key={t} label={t} />
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

function ExperienceItem({ x, alt, onEdit }: { x: Experience; alt: boolean; onEdit?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable disabled={!onEdit} onPress={onEdit} style={[styles.row, styles.item]}>
      <IconSquare icon="briefcase-outline" alt={alt} />
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="label" style={{ fontSize: 16 }}>
          {x.title}
        </AppText>
        <AppText variant="caption" color={colors.primary} style={{ fontSize: 13 }}>
          {[x.company, x.location].filter(Boolean).join(' · ')}
        </AppText>
        <AppText variant="caption" muted style={{ fontSize: 13 }}>
          {monthYear(x.startDate)} – {x.endDate ? monthYear(x.endDate) : 'Present'}
        </AppText>
        {x.description ? (
          <View style={{ marginTop: 4 }}>
            <MoreText text={x.description} lines={2} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

function EducationItem({ x, alt, onEdit }: { x: Education; alt: boolean; onEdit?: () => void }) {
  const years = [x.startYear, x.endYear ?? 'Present'].filter(Boolean).join(' – ');
  return (
    <Pressable disabled={!onEdit} onPress={onEdit} style={[styles.row, styles.item]}>
      <IconSquare icon="school-outline" alt={alt} />
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="label" style={{ fontSize: 16 }}>
          {x.school}
        </AppText>
        {x.degree || x.field || x.activities ? (
          <AppText variant="caption" muted style={{ fontSize: 13 }}>
            {[x.degree, x.field, x.activities].filter(Boolean).join(' · ')}
          </AppText>
        ) : null}
        {x.startYear ? (
          <AppText variant="caption" muted style={{ fontSize: 13 }}>
            {years}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

function AchievementItem({
  x,
  first,
  onEdit,
}: {
  x: Achievement;
  first: boolean;
  onEdit?: () => void;
}) {
  const { colors, radius } = useAppTheme();
  return (
    <Pressable
      onPress={onEdit ?? (() => x.url && void openWebLink(x.url))}
      disabled={!onEdit && !x.url}
      style={[
        styles.row,
        styles.award,
        { backgroundColor: colors.surfaceAlt, borderRadius: radius.lg },
      ]}
    >
      <View style={[styles.awardIcon, { backgroundColor: first ? colors.primary : SKILL.bg }]}>
        <Ionicons
          name={first ? 'trophy' : 'ribbon-outline'}
          size={18}
          color={first ? '#fff' : SKILL.fg}
        />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label" style={{ fontSize: 15 }}>
          {x.title}
        </AppText>
        <AppText variant="caption" muted>
          {[x.issuer, x.date ? monthYear(x.date) : null].filter(Boolean).join(' · ')}
        </AppText>
      </View>
      {x.url && !onEdit ? (
        <Ionicons name="open-outline" size={16} color={colors.textMuted} />
      ) : null}
    </Pressable>
  );
}

/** ⋮ on the cover photo with a small dropdown. */
function CoverMenu({ items }: { items: MenuItem[] }) {
  const { colors, radius, shadow } = useAppTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.menuWrap}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel="Profile options"
        style={[styles.roundBtn, { backgroundColor: 'rgba(255,255,255,0.92)' }, shadow.card]}
      >
        <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
      </Pressable>
      {open ? (
        <View
          style={[
            styles.menu,
            { backgroundColor: colors.surface, borderRadius: radius.lg },
            shadow.raised,
          ]}
        >
          {items.map((m) => (
            <Pressable
              key={m.label}
              onPress={() => {
                setOpen(false);
                m.onPress();
              }}
              accessibilityRole="menuitem"
              style={({ pressed }) => [
                styles.menuItem,
                { backgroundColor: pressed ? colors.surfaceAlt : 'transparent' },
              ]}
            >
              <Ionicons name={m.icon} size={20} color={colors.primary} />
              <AppText variant="label">{m.label}</AppText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Profile (Stitch design): header card, then About, Skills, Projects, Experience… */
export function ProfileView({ profile, isOwn, extra, menu = [], footer }: ProfileViewProps) {
  const { colors, spacing, radius, shadow } = useAppTheme();
  const uploadAvatar = useUploadAvatar();
  const uploadCover = useUploadCover();
  const [allSkills, setAllSkills] = useState(false);
  const isStudent = profile.role === 'STUDENT';

  const changeImage = async (kind: 'avatar' | 'cover') => {
    const file = await pickMedia('images');
    if (!file) return;
    (kind === 'avatar' ? uploadAvatar : uploadCover).mutate(file, {
      onError: (e) => Alert.alert('Upload failed', e.message),
    });
  };

  const menuItems: MenuItem[] = [
    ...menu,
    ...(isOwn
      ? [
          {
            label: 'Change cover photo',
            icon: 'image-outline' as const,
            onPress: () => void changeImage('cover'),
          },
        ]
      : []),
  ];
  const skills = allSkills ? profile.skills : profile.skills.slice(0, 8);
  const projects = profile.projects.slice(0, 2);
  const place = [profile.batch?.name, profile.location].filter(Boolean).join(' · ');

  return (
    <View style={{ gap: spacing.md }}>
      {/* Header card: cover, photo, name */}
      <View
        style={[
          { backgroundColor: colors.surface, borderRadius: radius.lg, zIndex: 5 },
          shadow.card,
        ]}
      >
        <View
          style={[
            styles.cover,
            { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
          ]}
        >
          {profile.coverUrl ? (
            <Image
              source={{ uri: profile.coverUrl }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
          ) : (
            <>
              <LinearGradient
                colors={['#120A2E', '#2A1452', colors.primary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.coverText}>
                <AppText color="#fff" style={styles.coverLine}>
                  Building Solutions.
                </AppText>
                <AppText color="#fff" style={styles.coverLine}>
                  Creating{' '}
                  <AppText color="#B794F6" style={styles.coverLine}>
                    Impact.
                  </AppText>
                </AppText>
              </View>
            </>
          )}
          <LinearGradient
            colors={['rgba(59,17,121,0.2)', 'rgba(59,17,121,0)', 'rgba(59,17,121,0.4)']}
            style={StyleSheet.absoluteFill}
          />
          {uploadCover.isPending ? (
            <View style={styles.coverBusy}>
              <ActivityIndicator color="#fff" />
            </View>
          ) : null}
        </View>
        {menuItems.length ? <CoverMenu items={menuItems} /> : null}

        <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.lg }}>
          <View style={[styles.row, styles.avatarRow]}>
            <Pressable
              onPress={isOwn ? () => void changeImage('avatar') : undefined}
              disabled={!isOwn}
              accessibilityLabel={isOwn ? 'Change profile photo' : profile.name}
              style={[styles.avatarWrap, { backgroundColor: colors.surface }, shadow.raised]}
            >
              <Avatar name={profile.name} uri={profile.avatarUrl} size={88} />
              {uploadAvatar.isPending ? (
                <View style={styles.avatarBusy}>
                  <ActivityIndicator color="#fff" />
                </View>
              ) : null}
            </Pressable>
            {isOwn ? (
              <Pressable
                onPress={() => router.push('/profile/edit')}
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                style={[styles.roundBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <Ionicons name="pencil-outline" size={20} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
          <View style={{ gap: 4 }}>
            <AppText variant="display">{profile.name}</AppText>
            <AppText
              variant="label"
              color={colors.primary}
              style={{ fontSize: 16, lineHeight: 22 }}
            >
              {profile.headline ??
                (isStudent ? 'Young Maker @ Mittyverse Makerspace' : 'Mentor @ Mittyverse')}
            </AppText>
            {place ? (
              <View style={[styles.row, { gap: 4, marginTop: 2 }]}>
                <Ionicons name="location-outline" size={16} color={colors.textMuted} />
                <AppText variant="caption" muted style={{ fontSize: 13 }}>
                  {place}
                </AppText>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {extra ? <View style={{ gap: spacing.md }}>{extra}</View> : null}

      {profile.bio || isOwn ? (
        <Section title="About" onEdit={isOwn ? () => router.push('/profile/edit') : undefined}>
          {profile.bio ? (
            <MoreText text={profile.bio} lines={5} />
          ) : (
            <AppText muted>
              Add a short bio: what you like to build and what you are learning.
            </AppText>
          )}
        </Section>
      ) : null}

      {profile.skills.length || isOwn ? (
        <Section title="Skills" onEdit={isOwn ? () => router.push('/profile/edit') : undefined}>
          {profile.skills.length ? (
            <>
              <View style={[styles.row, { flexWrap: 'wrap', gap: 8 }]}>
                {skills.map((s) => (
                  <View key={s} style={[styles.skill, { backgroundColor: SKILL.bg }]}>
                    <AppText variant="caption" color={SKILL.fg} style={{ fontWeight: '600' }}>
                      {s}
                    </AppText>
                  </View>
                ))}
              </View>
              {profile.skills.length > 8 ? (
                <Pressable
                  onPress={() => setAllSkills((v) => !v)}
                  style={{ alignSelf: 'flex-start' }}
                >
                  <AppText variant="label" color={colors.primary}>
                    {allSkills ? 'Show fewer skills' : `Show all ${profile.skills.length} skills`}
                  </AppText>
                </Pressable>
              ) : null}
            </>
          ) : (
            <AppText muted>Add your skills from Edit Profile.</AppText>
          )}
        </Section>
      ) : null}

      {isStudent || profile.projects.length ? (
        <Section
          title="Projects"
          onAdd={isOwn ? () => router.push('/projects/new') : undefined}
          action={
            profile._count.projects > projects.length
              ? `View all ${profile._count.projects}`
              : undefined
          }
          onAction={() =>
            router.push({ pathname: '/projects/all', params: { userId: profile.id } })
          }
        >
          {projects.length ? (
            <View style={{ gap: spacing.md }}>
              {projects.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </View>
          ) : (
            <AppText muted>
              {isOwn
                ? 'Add your first project to showcase what you have built.'
                : 'No projects yet.'}
            </AppText>
          )}
        </Section>
      ) : null}

      {profile.experiences.length || isOwn ? (
        <Section title="Experience" onAdd={isOwn ? () => editSection('experience') : undefined}>
          {profile.experiences.length ? (
            <View style={{ gap: spacing.md }}>
              {profile.experiences.map((x, i) => (
                <ExperienceItem
                  key={x.id}
                  x={x}
                  alt={i % 2 === 1}
                  onEdit={isOwn ? () => editSection('experience', x.id) : undefined}
                />
              ))}
            </View>
          ) : (
            <AppText muted>Add internships, jobs or volunteering roles.</AppText>
          )}
        </Section>
      ) : null}

      {profile.educations.length || isOwn ? (
        <Section title="Education" onAdd={isOwn ? () => editSection('education') : undefined}>
          {profile.educations.length ? (
            <View style={{ gap: spacing.md }}>
              {profile.educations.map((x, i) => (
                <EducationItem
                  key={x.id}
                  x={x}
                  alt={i % 2 === 1}
                  onEdit={isOwn ? () => editSection('education', x.id) : undefined}
                />
              ))}
            </View>
          ) : (
            <AppText muted>Add your school or university.</AppText>
          )}
        </Section>
      ) : null}

      {profile.achievements.length || isOwn ? (
        <Section
          title="Achievements & Certificates"
          onAdd={isOwn ? () => editSection('achievements') : undefined}
        >
          {profile.achievements.length ? (
            <View style={{ gap: spacing.sm }}>
              {profile.achievements.map((x, i) => (
                <AchievementItem
                  key={x.id}
                  x={x}
                  first={i === 0}
                  onEdit={isOwn ? () => editSection('achievements', x.id) : undefined}
                />
              ))}
            </View>
          ) : (
            <AppText muted>Add competitions, awards and certificates.</AppText>
          )}
        </Section>
      ) : null}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cover: { height: 144, overflow: 'hidden' },
  coverText: { position: 'absolute', left: 20, top: 22 },
  coverLine: { fontSize: 22, lineHeight: 28, fontWeight: '800' },
  coverBusy: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  menuWrap: { position: 'absolute', top: 12, right: 12, alignItems: 'flex-end', zIndex: 10 },
  roundBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menu: { marginTop: 8, minWidth: 210, paddingVertical: 6 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  avatarRow: {
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: -48,
    marginBottom: 8,
  },
  avatarWrap: { padding: 4, borderRadius: 50, overflow: 'hidden' },
  avatarBusy: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 50,
  },
  project: { overflow: 'hidden' },
  projectImg: { width: '100%', aspectRatio: 16 / 9 },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  skill: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  item: { alignItems: 'flex-start', gap: 14 },
  square: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  award: { padding: 12, gap: 12 },
  awardIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
