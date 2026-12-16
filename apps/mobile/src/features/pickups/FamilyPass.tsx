import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card } from '@/components/ui';
import { useAppTheme } from '@/theme';

import type { FamilyCard } from './pickups.api';

export function Portrait({
  photo,
  label,
  onPick,
}: {
  photo?: string | null;
  label: string;
  onPick?: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole={onPick ? 'button' : 'image'}
      accessibilityLabel={(onPick ? 'Choose photo for ' : '') + label}
      disabled={!onPick}
      onPress={onPick}
      style={[styles.portrait, { backgroundColor: colors.primarySoft }]}
    >
      {photo ? (
        <Image
          source={{ uri: photo }}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          cachePolicy="none"
        />
      ) : (
        <Ionicons name="person-outline" size={36} color={colors.primary} />
      )}
      {onPick ? (
        <View style={[styles.edit, { backgroundColor: colors.primary }]}>
          <Ionicons name={photo ? 'pencil' : 'add'} size={16} color="white" />
        </View>
      ) : null}
    </Pressable>
  );
}

function Person({
  photo,
  label,
  name,
  detail,
  onPick,
}: {
  photo: string | null;
  label: string;
  name: string;
  detail?: string | null;
  onPick?: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <Portrait photo={photo} label={label} onPick={onPick} />
      <View style={{ gap: 4, flex: 1 }}>
        <AppText variant="overline" color={colors.primary}>
          {label}
        </AppText>
        <AppText variant="heading">{name}</AppText>
        {detail ? (
          <AppText variant="caption" muted>
            {detail}
          </AppText>
        ) : null}
        {onPick && !photo ? (
          <AppText variant="label" color={colors.primary} onPress={onPick}>
            Add photo
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

export function FamilyPass({
  card,
  onPick,
}: {
  card: FamilyCard;
  onPick?: (who: 'child' | 'parent') => void;
}) {
  const { colors } = useAppTheme();
  const { child, parent, pass } = card;
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <LinearGradient
        colors={[colors.primaryDark, colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.strip}
      >
        <Image
          source={require('../../../assets/brand/mark-white.png')}
          style={{ height: 28, width: 32 }}
          contentFit="contain"
        />
        <AppText variant="overline" color="white" style={{ flex: 1 }}>
          Mittyverse • Pickup card
        </AppText>
        <Ionicons name="id-card-outline" size={24} color="white" />
      </LinearGradient>
      <Person
        label="Child"
        name={child.name}
        photo={card.pickupChildPhoto}
        detail={[child.batch?.name, child.grade].filter(Boolean).join(' · ')}
        onPick={onPick ? () => onPick('child') : undefined}
      />
      <View style={{ height: 1, marginHorizontal: 16, backgroundColor: colors.border }} />
      <Person
        label={pass?.code && !pass.delegated ? 'Parent · Picking up' : 'Parent'}
        name={parent.name}
        detail={parent.email}
        photo={card.pickupParentPhoto}
        onPick={onPick ? () => onPick('parent') : undefined}
      />
      {pass?.delegated && pass.guestName ? (
        <View style={{ backgroundColor: colors.primarySoft }}>
          <Person
            label="Picking up today"
            name={pass.guestName}
            detail={pass.relationship}
            photo={pass.guestPhoto}
          />
        </View>
      ) : null}
    </Card>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16 },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  portrait: {
    height: 104,
    width: 90,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  edit: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderTopLeftRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
