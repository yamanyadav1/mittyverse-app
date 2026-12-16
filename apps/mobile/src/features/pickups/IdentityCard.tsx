import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, ChoiceChip } from '@/components/ui';
import { useAppTheme } from '@/theme';
import { confirmThen } from '@/utils/confirm';

import { Portrait } from './FamilyPass';
import type { FamilyCard, Member, ParentCard, Person } from './pickups.api';

export function IdentityCard({
  child,
  childPhoto,
  parentName,
  member,
  number,
  edit,
}: {
  child: FamilyCard['child'];
  childPhoto: string | null;
  parentName: string;
  member: Omit<Person, 'photo'> & { photo: string | null };
  number: string;
  edit?: (who: 'parent' | 'child') => void;
}) {
  const { colors } = useAppTheme();
  const complete = !!childPhoto && !!member.photo;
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
          style={{ width: 40, height: 40 }}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="overline" color="#E7D9FF">
            Mittyverse Makerspace
          </AppText>
          <AppText variant="heading" color="white">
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
        <AppText variant="overline" color={colors.primary}>
          {complete ? 'Card number' : 'Photos required'}
        </AppText>
        {complete ? (
          <AppText
            selectable
            variant="heading"
            color={colors.primaryDark}
            style={{ letterSpacing: 1.4 }}
          >
            {number.slice(0, 1)}-{number.slice(1, 6)}-{number.slice(6)}
          </AppText>
        ) : null}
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
  edit?: (who: 'child' | 'parent') => void;
  revoke: (m: Member) => void;
  busy: boolean;
  initial: string;
}) {
  const [selected, setSelected] = useState(initial);
  const [feedback, setFeedback] = useState('');
  const current = card.familyCards.find((m) => m.number === selected);
  const parent = {
    name: card.parent.name,
    photo: card.pickupParentPhoto,
    relationship: 'Parent',
    number: card.parentNumber,
  };
  const active = current ?? parent;
  async function share(m: Member) {
    const text = [
      'Mittyverse • Family pickup ID',
      m.name + ' · ' + m.relationship,
      'Card number ' + m.number,
      'Present this number with your original photo ID. Do not forward.',
    ].join('\n');
    try {
      if (Platform.OS !== 'web') await Share.share({ message: text });
      else if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setFeedback('ID copied. Send it privately to the cardholder.');
      }
    } catch {
      setFeedback('Sharing closed. You can copy the card number above.');
    }
  }
  return (
    <View style={{ gap: 12 }}>
      {card.familyCards.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: 8 }}
        >
          {[parent, ...card.familyCards].map((m) => (
            <ChoiceChip
              key={m.number}
              label={m === parent ? 'My ID' : m.relationship + ' · ' + m.name.split(' ')[0]}
              selected={active.number === m.number}
              onPress={() => {
                setSelected(m.number);
                setFeedback('');
              }}
            />
          ))}
        </ScrollView>
      ) : null}
      <IdentityCard
        child={card.child}
        childPhoto={card.pickupChildPhoto}
        parentName={card.parent.name}
        member={active}
        number={active.number}
        edit={current ? undefined : edit}
      />
      {current ? (
        <View style={{ gap: 6 }}>
          <Button
            title="Share family ID"
            variant="outline"
            icon="share-social-outline"
            disabled={busy}
            onPress={() => void share(current)}
          />
          {feedback ? <AppText variant="caption">{feedback}</AppText> : null}
          <Button
            title="Revoke card"
            variant="danger"
            disabled={busy}
            onPress={() =>
              confirmThen(
                'Revoke this card?',
                current.name + ' will lose pickup access for ' + card.child.name + '.',
                'Revoke',
                () => revoke(current),
              )
            }
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  people: { paddingVertical: 18, flexDirection: 'row' },
  col: { alignItems: 'center', flex: 1, gap: 6, paddingHorizontal: 6 },
  name: { textAlign: 'center' },
});
