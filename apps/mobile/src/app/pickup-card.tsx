import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Platform, Share, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  ChoiceChip,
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
import { CardWallet } from '@/features/pickups/IdentityCard';
import {
  displayDay,
  formatCode,
  type ParentCard,
  usePickupNotices,
} from '@/features/pickups/pickups.api';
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
  const [guest, setGuest] = useState<false | 'member' | 'guest'>(false);
  const [newCard, setNewCard] = useState('');
  const qc = useQueryClient();
  const notices = usePickupNotices();
  const lastChange = notices.data?.find((n) => n.childId === childId)?.updatedAt;
  useEffect(() => {
    if (lastChange) void qc.invalidateQueries({ queryKey: ['pickups', userId, childId] });
  }, [qc, userId, childId, lastChange]);
  const [guestName, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [file, setFile] = useState<UploadFile | null>(null);
  const [message, setMessage] = useState('');
  const q = useQuery({
    queryKey: ['pickups', userId, childId],
    queryFn: () => api.get<ParentCard>(path),
    refetchInterval: (query) =>
      query.state.data?.pass && !query.state.data.pass.collectedAt ? 15_000 : false,
    gcTime: 0,
  });
  const card = q.data;
  const refetch = q.refetch;
  useEffect(() => {
    if (!card?.day) return;
    const tomorrow = Date.parse(card.day + 'T00:00:00+05:30') + 86_400_000;
    const timer = setTimeout(() => void refetch(), Math.max(1000, tomorrow - Date.now() + 1000));
    return () => clearTimeout(timer);
  }, [card?.day, refetch]);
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
      kind:
        | 'child'
        | 'parent'
        | 'guest'
        | 'cancel'
        | 'pick'
        | 'share'
        | 'member'
        | { revoke: string }
        | { approve: string }
        | { reject: string },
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
      if (typeof kind === 'object') {
        if ('revoke' in kind) await api.delete(path + '/members/' + kind.revoke);
        if ('approve' in kind) await api.post(path + '/visitor/' + kind.approve + '/approve');
        if ('reject' in kind) await api.delete(path + '/' + kind.reject);
        await qc.invalidateQueries({ queryKey: ['pickups', 'notices'] });
      }
      if (kind === 'member' && file) {
        const saved = await apiUpload<{ number: string }>(path + '/members', file, {
          guestName: guestName.trim(),
          relationship: relationship.trim(),
        });
        setNewCard(saved.number);
        closeForm();
      }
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
          {pass?.requestedById && !pass.collectedAt ? (
            <Card
              style={{
                gap: 12,
                backgroundColor: pass.approvedAt ? colors.successSoft : colors.warningSoft,
              }}
            >
              <AppText variant="heading">
                {pass.approvedAt ? 'Pickup approved' : 'Review visitor'}
              </AppText>
              <AppText>
                Staff sent this photo for {card.child.name} · {displayDay(card.day)}
              </AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Portrait photo={pass.guestPhoto} label="Visitor" />
                <View style={{ flex: 1 }}>
                  <AppText variant="heading">{pass.guestName}</AppText>
                  <AppText>{pass.relationship}</AppText>
                </View>
              </View>
              {!pass.approvedAt ? (
                <Button
                  title="Approve pickup"
                  icon="checkmark-circle-outline"
                  disabled={busy}
                  onPress={() =>
                    confirmThen(
                      'Approve this person?',
                      'Allow ' + pass.guestName + ' to pick up ' + card.child.name + ' once today?',
                      'Approve',
                      () => action.mutate({ approve: pass.id }),
                    )
                  }
                />
              ) : null}
              <Button
                title={pass.approvedAt ? 'Withdraw approval' : 'Reject request'}
                variant="danger"
                disabled={busy}
                onPress={() =>
                  confirmThen(
                    'Block this pickup?',
                    'Staff will not be able to release the child to this visitor.',
                    'Block pickup',
                    () => action.mutate({ reject: pass.id }),
                  )
                }
              />
            </Card>
          ) : null}
          {pass?.code ? (
            <FamilyPass card={card} />
          ) : !guest || (pass && !pass.collectedAt) ? (
            <CardWallet
              key={newCard}
              initial={newCard}
              card={card}
              busy={busy}
              revoke={(m) => action.mutate({ revoke: m.number })}
              edit={
                (pass && !pass.collectedAt) || busy || card.otherParent
                  ? undefined
                  : (who) => action.mutate(who)
              }
            />
          ) : null}
          {card.otherParent ? (
            <Card>
              <AppText>
                Another linked parent has arranged or completed today’s pickup. Check with them
                before coming.
              </AppText>
            </Card>
          ) : pass?.collectedAt && !guest && ready ? (
            <>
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
              <Button
                title="Add family card"
                icon="id-card-outline"
                disabled={busy}
                onPress={() => {
                  action.reset();
                  setGuest('member');
                }}
              />
            </>
          ) : pass?.requestedById && !pass.collectedAt ? null : pass?.code ? (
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
              <AppText variant="heading">
                {guest === 'member'
                  ? 'New family ID for ' + card.child.name
                  : 'Who’s picking up ' + card.child.name + '?'}
              </AppText>
              <AppText variant="caption" muted>
                {guest === 'member'
                  ? 'Reusable until you revoke this card.'
                  : displayDay(card.day) + ' · One pickup today'}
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
              {guest === 'member' ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {['Mother', 'Father', 'Brother', 'Sister'].map((r) => (
                    <ChoiceChip
                      key={r}
                      selected={relationship === r}
                      label={r}
                      onPress={() => setRelationship(r)}
                    />
                  ))}
                </View>
              ) : null}
              <TextField
                label="Relationship to child"
                placeholder="e.g. Aunt, uncle or driver"
                value={relationship}
                maxLength={80}
                onChangeText={setRelationship}
                editable={!busy}
              />
              <AppText variant="caption" muted>
                {guest === 'member'
                  ? 'Use a clear photo with permission. This person can collect your child on future days with their ID.'
                  : 'Use their photo with permission. Mentors and admins will be notified.'}
              </AppText>
              <Button
                title={guest === 'member' ? 'Create family ID' : 'Authorize & notify staff'}
                loading={busy && action.variables === guest}
                disabled={busy || !guestReady}
                onPress={() => action.mutate(guest)}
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
              <AppText muted>
                Show your pickup ID and original photo ID to staff. Family cards stay active until
                revoked.
              </AppText>
              <Button
                title="Add family card"
                icon="id-card-outline"
                disabled={busy}
                onPress={() => {
                  action.reset();
                  setGuest('member');
                }}
              />
              <Button
                title="One-time visitor pass"
                icon="person-add-outline"
                variant="outline"
                disabled={busy}
                onPress={() => {
                  action.reset();
                  setGuest('guest');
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
