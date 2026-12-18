import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, Card } from '@/components/ui';
import { useAppTheme } from '@/theme';
import { confirmThen } from '@/utils/confirm';

import { Portrait } from './FamilyPass';
import type { FamilyCard, Member, ParentCard, Person } from './pickups.api';

export function IdentityCard({
  child,
  childPhoto,
  parentName,
  member,
  edit,
}: {
  child: FamilyCard['child'];
  childPhoto: string | null;
  parentName: string;
  member: Omit<Person, 'photo'> & { photo: string | null };
  edit?: (who: 'parent' | 'child') => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Card style={{ padding: 0, overflow: 'hidden', borderRadius: 18 }}>
      <LinearGradient
        colors={[colors.primaryDark, colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.head}
      >
        <Image
          source={require('../../../assets/brand/mark-white.png')}
          contentFit="contain"
          style={{ width: 32, height: 32 }}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="overline" color="#E7D9FF">
            Mittyverse Makerspace
          </AppText>
          <AppText variant="label" color="white">
            Pickup ID
          </AppText>
        </View>
        <Ionicons name="id-card-outline" size={28} color="white" />
      </LinearGradient>
      <View style={styles.people}>
        <View style={styles.col}>
          <AppText variant="overline" color={colors.primary}>
            Child
          </AppText>
          <Portrait
            label="Child"
            photo={childPhoto}
            onPick={edit ? () => edit('child') : undefined}
          />
          <AppText style={styles.name} variant="label">
            {child.name}
          </AppText>
          <AppText variant="caption" muted style={styles.name}>
            {[child.batch?.name, child.grade].filter(Boolean).join(' · ') || 'Student'}
          </AppText>
        </View>
        <View style={{ width: 1, backgroundColor: colors.border }} />
        <View style={styles.col}>
          <AppText variant="overline" color={colors.primary}>
            Cardholder
          </AppText>
          <Portrait
            label={member.relationship}
            photo={member.photo}
            onPick={edit ? () => edit('parent') : undefined}
          />
          <AppText variant="label" style={styles.name}>
            {member.name}
          </AppText>
          <AppText variant="caption" muted style={styles.name}>
            {member.relationship}
          </AppText>
        </View>
      </View>
      <View style={{ padding: 14, gap: 4, backgroundColor: colors.primarySoft }}>
        <AppText variant="caption" muted>
          Parent · {parentName}
        </AppText>
      </View>
    </Card>
  );
}

export function CardWallet({
  card,
  edit,
  revoke,
  busy,
  initial,
}: {
  card: ParentCard;
  edit?: (member: Member | null) => void;
  revoke: (m: Member | null) => void;
  busy: boolean;
  initial: string;
}) {
  const [selected, setSelected] = useState(initial);
  const hasParentCard = !!card.pickupChildPhoto && !!card.pickupParentPhoto;
  const current =
    card.familyCards.find((m) => m.number === selected) ??
    (hasParentCard ? undefined : card.familyCards[0]);
  const parent = {
    name: card.pickupName ?? card.parent.name,
    photo: card.pickupParentPhoto,
    relationship: card.pickupRelationship ?? 'Parent',
    number: card.parentNumber,
  };
  const active = current ?? parent;
  return (
    <View style={{ gap: 12 }}>
      {card.familyCards.length + Number(hasParentCard) > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: 8 }}
        >
          {[...(hasParentCard ? [parent] : []), ...card.familyCards].map((m) => (
            <Pressable
              key={m.number}
              accessibilityRole="tab"
              accessibilityLabel={m.name + ' · ' + m.relationship}
              accessibilityState={{ selected: active.number === m.number }}
              onPress={() => setSelected(m.number)}
              style={[
                styles.tab,
                {
                  borderColor: active.number === m.number ? '#522E90' : '#D6CEDE',
                  backgroundColor: active.number === m.number ? '#EFE6FC' : 'white',
                },
              ]}
            >
              <AppText variant="label" color={active.number === m.number ? '#522E90' : undefined}>
                {m.name}
              </AppText>
              <AppText variant="caption" muted>
                {m.relationship}
              </AppText>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <IdentityCard
        child={card.child}
        childPhoto={current?.childPhoto ?? card.pickupChildPhoto}
        parentName={card.parent.name}
        member={active}
      />
      <Button
        title="Edit card"
        icon="pencil-outline"
        variant="outline"
        disabled={busy}
        onPress={() => edit?.(current ?? null)}
      />
      {active ? (
        <View style={{ gap: 6 }}>
          <Button
            title="Revoke card"
            variant="danger"
            disabled={busy}
            onPress={() =>
              confirmThen(
                'Revoke this card?',
                active.name + ' will lose pickup access for ' + card.child.name + '.',
                'Revoke',
                () => revoke(current ?? null),
              )
            }
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 10,
    minWidth: 108,
    gap: 2,
  },
  head: { padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  people: { paddingVertical: 20, flexDirection: 'row' },
  col: { alignItems: 'center', flex: 1, gap: 6, paddingHorizontal: 6 },
  name: { textAlign: 'center' },
});
