import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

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
import { PickupHistory } from '@/features/pickups/PickupHistory';
import { Portrait } from '@/features/pickups/FamilyPass';
import { CardWallet } from '@/features/pickups/IdentityCard';
import {
  displayDay,
  type ParentCard,
  type Member,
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
  const [guest, setGuest] = useState<false | 'member' | 'setup'>(false);
  const [newCard, setNewCard] = useState('');
  const qc = useQueryClient();
  const notices = usePickupNotices();
  const lastChange = notices.data?.find((n) => n.childId === childId)?.updatedAt;
  useEffect(() => {
    if (lastChange) void qc.invalidateQueries({ queryKey: ['pickups', userId, childId] });
  }, [qc, userId, childId, lastChange]);
  const [guestName, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [editing, setEditing] = useState<Member | null>(null);
  const [childFile, setChildFile] = useState<UploadFile | null>(null);
  const [file, setFile] = useState<UploadFile | null>(null);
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
  const defaultChildPhoto =
    card?.pickupChildPhoto ?? card?.familyCards.find((member) => member.childPhoto)?.childPhoto;
  const ready = card?.pickupChildPhoto && card.pickupParentPhoto;
  function closeForm() {
    setGuest(false);
    setName('');
    setRelationship('');
    setFile(null);
    setChildFile(null);
    setEditing(null);
  }
  const action = useMutation({
    mutationFn: async (
      kind:
        | 'child'
        | 'parent'
        | 'pickChild'
        | 'pick'
        | 'member'
        | { revoke: string }
        | { approve: string }
        | { reject: string },
    ) => {
      if (!card) return;
      if (kind === 'pickChild' || kind === 'pick' || kind === 'child' || kind === 'parent') {
        const selected = await pickMedia('images');
        if (!selected) return;
        if (kind === 'pickChild') {
          setChildFile(selected);
          return;
        }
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
      if (kind === 'member') {
        const saved = await apiUpload<{ number: string }>(
          path + '/members' + (editing ? '/' + editing.number : ''),
          file,
          {
            guestName: guestName.trim(),
            relationship: relationship.trim(),
          },
          childFile ? { childFile } : {},
        );
        setNewCard(saved.number);
        closeForm();
      }
      await q.refetch();
    },
    onError: () => {
      void q.refetch();
    },
    gcTime: 0,
  });
  const busy = action.isPending;
  const guestReady =
    (file || editing?.photo) &&
    (childFile || editing?.childPhoto || defaultChildPhoto) &&
    guestName.trim().length >= 2 &&
    relationship.trim().length >= 2;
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
          {!guest ? (
            <>
              <Button
                title="Create pass"
                icon="id-card-outline"
                disabled={busy}
                onPress={() => {
                  action.reset();
                  closeForm();
                  setGuest('member');
                }}
              />
              {ready || card.familyCards.length ? (
                <CardWallet
                  key={newCard}
                  initial={newCard}
                  card={card}
                  busy={busy}
                  revoke={(member) => action.mutate({ revoke: member.number })}
                  edit={(member) => {
                    action.reset();
                    if (member) {
                      setEditing(member);
                      setName(member.name);
                      setRelationship(member.relationship);
                      setGuest('member');
                    } else {
                      setEditing(null);
                      setGuest('setup');
                    }
                  }}
                />
              ) : (
                <Card style={{ gap: 12 }}>
                  <AppText variant="heading">Child & parent ID</AppText>
                  <AppText muted>
                    Create your pickup ID with a clear photo of your child and yourself.
                  </AppText>
                </Card>
              )}
            </>
          ) : (
            <Card style={{ gap: 16 }}>
              <AppText variant="heading">
                {guest === 'setup'
                  ? 'Edit parent ID'
                  : editing
                    ? 'Edit family pass'
                    : 'Create family pass'}
              </AppText>
              <View style={{ gap: 6 }}>
                <AppText variant="label">Child</AppText>
                <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                  <Portrait
                    label="Child"
                    photo={childFile?.uri ?? editing?.childPhoto ?? defaultChildPhoto}
                    onPick={
                      busy
                        ? undefined
                        : () => action.mutate(guest === 'member' ? 'pickChild' : 'child')
                    }
                  />
                  <View style={{ flex: 1, gap: 4 }}>
                    <AppText variant="heading">{card.child.name}</AppText>
                    <AppText muted>
                      {[card.child.grade, card.child.batch?.name].filter(Boolean).join(' · ')}
                    </AppText>
                    {!(childFile || editing?.childPhoto || defaultChildPhoto) ? (
                      <Button
                        title="Add child photo"
                        variant="outline"
                        disabled={busy}
                        onPress={() => action.mutate(guest === 'member' ? 'pickChild' : 'child')}
                      />
                    ) : null}
                  </View>
                </View>
              </View>
              {guest === 'setup' ? (
                <>
                  <AppText variant="label">Parent</AppText>
                  <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                    <Portrait
                      label="Parent"
                      photo={card.pickupParentPhoto}
                      onPick={
                        busy || (pass && !pass.collectedAt)
                          ? undefined
                          : () => action.mutate('parent')
                      }
                    />
                    <View style={{ flex: 1, gap: 4 }}>
                      <AppText variant="heading">{card.parent.name}</AppText>
                      <AppText muted>Parent / Guardian</AppText>
                      {!card.pickupParentPhoto ? (
                        <Button
                          title="Add parent photo"
                          variant="outline"
                          disabled={busy}
                          onPress={() => action.mutate('parent')}
                        />
                      ) : null}
                    </View>
                  </View>
                  <AppText variant="caption" muted>
                    Choose clear face photos. JPG, PNG or WebP up to 8 MB.
                  </AppText>
                  <Button title="Save pickup ID" disabled={busy || !ready} onPress={closeForm} />
                </>
              ) : (
                <>
                  <AppText variant="label">Parent / Family member</AppText>
                  <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                    <Portrait
                      label="pickup person"
                      photo={file?.uri ?? editing?.photo}
                      onPick={busy ? undefined : () => action.mutate('pick')}
                    />
                    <Button
                      title={file || editing ? 'Change photo' : 'Add face photo'}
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
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {['Mother', 'Father', 'Brother', 'Sister'].map((relation) => (
                      <ChoiceChip
                        key={relation}
                        label={relation}
                        selected={relationship === relation}
                        onPress={() => setRelationship(relation)}
                      />
                    ))}
                  </View>
                  <TextField
                    label="Relationship to child"
                    value={relationship}
                    maxLength={80}
                    onChangeText={setRelationship}
                    editable={!busy}
                  />
                  <Button
                    title={editing ? 'Save changes' : 'Create family ID'}
                    loading={busy && action.variables === 'member'}
                    disabled={busy || !guestReady}
                    onPress={() => action.mutate('member')}
                  />
                </>
              )}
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
          )}
          {card.otherParent ? (
            <AppText muted>Another linked parent has arranged today’s pickup.</AppText>
          ) : null}
          {pass?.collectedAt ? (
            <Card style={{ backgroundColor: colors.successSoft }}>
              <AppText variant="heading">Pickup completed</AppText>
              <AppText>{displayDay(card.day)}</AppText>
            </Card>
          ) : pass && !pass.requestedById ? (
            <Button
              title="Cancel outdated pass"
              variant="danger"
              disabled={busy}
              onPress={() => action.mutate({ reject: pass.id })}
            />
          ) : null}
          <PickupHistory items={card.history ?? []} />
          {busy && (action.variables === 'child' || action.variables === 'parent') ? (
            <AppText muted>Updating photo…</AppText>
          ) : null}
          {action.error ? (
            <AppText accessibilityRole="alert" color={colors.danger}>
              {action.error.message}
            </AppText>
          ) : null}
        </>
      )}
    </Screen>
  );
}
