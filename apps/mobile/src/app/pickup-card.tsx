import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Platform, Share, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  TextField,
} from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { ChildSwitcher } from '@/features/parents/ChildSwitcher';
import { useActiveChild } from '@/features/parents/parents.api';
import { FamilyPass, Portrait } from '@/features/pickups/FamilyPass';
import { displayDay, formatCode, type ParentCard } from '@/features/pickups/pickups.api';
import { api, apiUpload, type UploadFile } from '@/services/api/client';
import { useAppTheme } from '@/theme';
import { confirmThen } from '@/utils/confirm';
import { pickMedia } from '@/utils/media';

export default function PickupCardScreen() {
  const child = useActiveChild();
  return child ? <ChildCard key={child.id} childId={child.id} /> : <LoadingView />;
}

function ChildCard({ childId }: { childId: string }) {
  const { colors, spacing } = useAppTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const path = '/pickups/card/' + childId;
  const [guest, setGuest] = useState(false);
  const [guestName, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [file, setFile] = useState<UploadFile | null>(null);
  const [message, setMessage] = useState('');
  const q = useQuery({
    queryKey: ['pickups', userId, childId],
    queryFn: () => api.get<ParentCard>(path),
    refetchInterval: (query) => (query.state.data?.pass?.code ? 30_000 : false),
    gcTime: 0,
  });
  const card = q.data;
  const pass = card?.pass;
  const ready = card?.pickupChildPhoto && card.pickupParentPhoto;
  function closeForm() {
    setGuest(false);
    setName('');
    setRelationship('');
    setFile(null);
  }
  const action = useMutation({
    mutationFn: async (
      kind: 'child' | 'parent' | 'self' | 'guest' | 'cancel' | 'pick' | 'share',
    ) => {
      setMessage('');
      if (!card) return;
      const day = card.day;
      if (kind === 'share' && pass?.code && pass.delegated) {
        const fresh = await api.get<ParentCard>(path);
        if (fresh.pass?.id !== pass.id || fresh.pass?.code !== pass.code)
          throw new Error('Pass no longer active. Refresh the card.');
        const text = [
          'Mittyverse • One-time pickup pass',
          pass.guestName,
          displayDay(day) + ' · Valid until 11:59 pm IST',
          'Code ' + formatCode(pass.code),
          'Show this code and your photo ID to staff. Please do not forward.',
        ].join('\n');
        if (Platform.OS === 'web') {
          if (navigator.share) await navigator.share({ text });
          else if (navigator.clipboard) {
            await navigator.clipboard.writeText(text);
            setMessage('Pass copied. Send it privately to the pickup person.');
          } else setMessage('Select the code above and copy it to a private message.');
        } else await Share.share({ message: text });
        return;
      }
      if (kind === 'pick' || kind === 'child' || kind === 'parent') {
        const selected = await pickMedia('images');
        if (!selected) return;
        if (kind === 'pick') {
          setFile(selected);
          return;
        }
        await apiUpload(path + '/photo/' + kind, selected);
      }
      if (kind === 'self') await api.post(path + '/self', { day });
      if (kind === 'guest' && file) {
        await apiUpload(path + '/guest', file, {
          day,
          guestName: guestName.trim(),
          relationship: relationship.trim(),
        });
        closeForm();
      }
      if (kind === 'cancel' && pass) await api.delete(path + '/' + pass.id);
      await q.refetch();
    },
    onError: () => {
      void q.refetch();
    },
    gcTime: 0,
  });
  const busy = action.isPending;
  const guestReady = file && guestName.trim().length >= 2 && relationship.trim().length >= 2;
  return (
    <Screen
      scroll
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching && !busy}
      style={{ gap: spacing.md }}
    >
      <ScreenHeader back title="Pickup card" />
      <ChildSwitcher />
      {q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : !card ? (
        <LoadingView />
      ) : (
        <>
          <FamilyPass
            card={card}
            onPick={
              pass || busy || guest || card.otherParent ? undefined : (who) => action.mutate(who)
            }
          />
          {card.otherParent ? (
            <Card>
              <AppText>
                Another linked parent has arranged or completed today’s pickup. Check with them
                before coming.
              </AppText>
            </Card>
          ) : pass?.collectedAt ? (
            <Card style={{ backgroundColor: colors.successSoft }}>
              <AppText variant="heading">Pickup completed</AppText>
              <AppText>
                {displayDay(card.day)} ·{' '}
                {new Date(pass.collectedAt).toLocaleTimeString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                  hour: 'numeric',
                  minute: '2-digit',
                })}{' '}
                IST
              </AppText>
            </Card>
          ) : pass?.code ? (
            <View style={{ gap: 12 }}>
              <Card style={{ backgroundColor: colors.primarySoft, alignItems: 'center', gap: 6 }}>
                <AppText variant="overline" color={colors.primary}>
                  One-time pickup code
                </AppText>
                <AppText
                  selectable
                  variant="display"
                  color={colors.primaryDark}
                  style={{ letterSpacing: 3 }}
                >
                  {formatCode(pass.code)}
                </AppText>
                <AppText variant="caption">{displayDay(card.day)} · Until 11:59 pm IST</AppText>
              </Card>
              <AppText muted>
                {pass.delegated
                  ? 'Staff can see the authorization. Share the code privately with the person above. They must bring photo ID.'
                  : 'Show this card and your photo ID to staff when you arrive.'}
              </AppText>
              {pass.delegated ? (
                <Button
                  title="Share pickup pass"
                  icon="share-social-outline"
                  disabled={busy}
                  onPress={() => action.mutate('share')}
                />
              ) : null}
              <Button
                variant="danger"
                title="Cancel pickup"
                disabled={busy}
                onPress={() =>
                  confirmThen(
                    'Cancel pickup?',
                    'The current code will stop working immediately.',
                    'Cancel pickup',
                    () => action.mutate('cancel'),
                  )
                }
              />
            </View>
          ) : !ready ? (
            <AppText muted>
              Tap both photo spaces to add clear face photos. They stay separate from your public
              profiles. Use a JPG, PNG or WebP up to 8 MB.
            </AppText>
          ) : guest ? (
            <Card style={{ gap: 12 }}>
              <AppText variant="heading">Who’s picking up {card.child.name}?</AppText>
              <AppText variant="caption" muted>
                {displayDay(card.day)} · One pickup today
              </AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Portrait
                  label="pickup person"
                  photo={file?.uri}
                  onPick={busy ? undefined : () => action.mutate('pick')}
                />
                <Button
                  title={file ? 'Change photo' : 'Add face photo'}
                  variant="outline"
                  disabled={busy}
                  onPress={() => action.mutate('pick')}
                />
              </View>
              <TextField
                label="Full name as on photo ID"
                value={guestName}
                maxLength={80}
                onChangeText={setName}
                editable={!busy}
              />
              <TextField
                label="Relationship to child"
                placeholder="e.g. Aunt, uncle or driver"
                value={relationship}
                maxLength={80}
                onChangeText={setRelationship}
                editable={!busy}
              />
              <AppText variant="caption" muted>
                Use their photo with permission. Mentors and admins will be notified. The shared
                pass includes the collector’s name, date, code and pickup instructions.
              </AppText>
              <Button
                title="Authorize & notify staff"
                loading={busy && action.variables === 'guest'}
                disabled={busy || !guestReady}
                onPress={() => action.mutate('guest')}
              />
              <Button
                title="Go back"
                variant="ghost"
                disabled={busy}
                onPress={() => {
                  closeForm();
                  action.reset();
                }}
              />
            </Card>
          ) : (
            <View style={{ gap: 12 }}>
              <AppText variant="heading">Today’s pickup</AppText>
              <AppText muted>{displayDay(card.day)} · Bring photo ID for collection.</AppText>
              <Button
                title="I’m picking up"
                icon="id-card-outline"
                loading={busy && action.variables === 'self'}
                disabled={busy}
                onPress={() => action.mutate('self')}
              />
              <Button
                title="Authorize someone else"
                icon="person-add-outline"
                variant="outline"
                disabled={busy}
                onPress={() => {
                  action.reset();
                  setGuest(true);
                }}
              />
            </View>
          )}
          {busy && (action.variables === 'child' || action.variables === 'parent') ? (
            <AppText muted>Updating photo…</AppText>
          ) : null}
          {action.error ? (
            <AppText accessibilityRole="alert" color={colors.danger}>
              {action.error.message}
            </AppText>
          ) : null}
          {message ? <AppText>{message}</AppText> : null}
        </>
      )}
    </Screen>
  );
}
