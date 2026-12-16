import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  Card,
  ChoiceChip,
  ErrorView,
  LoadingView,
  TextField,
} from '@/components/ui';
import { api, apiUpload, type UploadFile } from '@/services/api/client';
import { useAppTheme } from '@/theme';
import type { StudentListItem } from '@/types/models';
import { confirmThen } from '@/utils/confirm';

import { Portrait } from './FamilyPass';
import { IdentityCard } from './IdentityCard';
import {
  displayDay,
  noticeTitle,
  usePickupNotices,
  type Desk,
  type VerifiedID,
} from './pickups.api';

export function StudentDirectory({
  students,
  onSelect,
}: {
  students: StudentListItem[];
  onSelect: (id: string) => void;
}) {
  const { colors } = useAppTheme();
  const [search, setSearch] = useState('');
  const [count, setCount] = useState(20);
  const list = students.filter((s) =>
    s.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );
  const notices = usePickupNotices();
  return (
    <View style={{ gap: 12 }}>
      <TextField
        placeholder="Search by child’s name"
        icon="search-outline"
        value={search}
        onChangeText={(v) => {
          setSearch(v);
          setCount(20);
        }}
      />
      <AppText variant="overline" muted>
        {search ? 'Search results' : 'All students'} · {list.length}
      </AppText>
      <Card style={{ paddingVertical: 0 }}>
        {list.slice(0, count).map((s, index) => {
          const notice = notices.data?.find((n) => n.childId === s.id);
          return (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              accessibilityLabel={'Open pickup for ' + s.name}
              onPress={() => onSelect(s.id)}
              style={{
                flexDirection: 'row',
                gap: 12,
                paddingVertical: 13,
                alignItems: 'center',
                borderTopWidth: index ? 1 : 0,
                borderTopColor: colors.border,
              }}
            >
              <Avatar uri={s.avatarUrl} name={s.name} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label">{s.name}</AppText>
                <AppText variant="caption" muted>
                  {s.batch?.name ?? 'No batch'} · {s.id.slice(-5).toUpperCase()}
                </AppText>
                {notice ? (
                  <AppText
                    variant="caption"
                    color={notice.cancelledAt ? colors.danger : colors.primary}
                  >
                    {noticeTitle(notice).split(' · ')[0]}
                  </AppText>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" color={colors.primary} size={20} />
            </Pressable>
          );
        })}
        {!list.length ? (
          <AppText style={{ paddingVertical: 20 }} muted>
            No students found.
          </AppText>
        ) : null}
      </Card>
      {list.length > count ? (
        <Button variant="outline" title="Show more" onPress={() => setCount(count + 20)} />
      ) : null}
    </View>
  );
}

async function capture() {
  if (Platform.OS !== 'web') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted)
      throw new Error('Enable camera access in phone settings to take a visitor photo.');
  }
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.65,
    allowsEditing: true,
    aspect: [4, 5],
  });
  const photo = result.assets?.[0];
  if (!photo) return null;
  return { uri: photo.uri, type: photo.mimeType ?? 'image/jpeg', name: 'visitor.jpg' };
}

function VisitorForm({
  desk,
  path,
  sent,
  close,
}: {
  desk: Desk;
  path: string;
  sent: () => void;
  close: () => void;
}) {
  const { colors } = useAppTheme();
  const [parentId, setParent] = useState(desk.parents.length === 1 ? desk.parents[0]?.id : '');
  const [guestName, setName] = useState('');
  const [relationship, setRelation] = useState('');
  const [photo, setPhoto] = useState<UploadFile | null>(null);
  const camera = useMutation({
    mutationFn: capture,
    onSuccess: (p) => {
      if (p) setPhoto(p);
    },
    gcTime: 0,
  });
  const parent = desk.parents.find((p) => p.id === parentId);
  const send = useMutation({
    mutationFn: async () => {
      if (!parent || !photo) throw new Error('Choose a linked parent and take a photo.');
      await apiUpload(path + '/visitor', photo, {
        parentId: parent.id,
        day: desk.day,
        guestName: guestName.trim(),
        relationship: relationship.trim(),
      });
    },
    onSuccess: sent,
    gcTime: 0,
  });
  const busy = camera.isPending || send.isPending;
  return (
    <Card style={{ gap: 12 }}>
      <AppText variant="heading">Visitor without a card</AppText>
      <AppText muted>
        Ask permission to take a clear face photo. The selected parent will review it in their app.
      </AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Portrait
          label="Visitor"
          photo={photo?.uri}
          onPick={busy ? undefined : () => camera.mutate()}
        />
        <Button
          variant="outline"
          icon="camera-outline"
          title={photo ? 'Retake' : 'Take photo'}
          disabled={busy}
          onPress={() => camera.mutate()}
        />
      </View>
      {camera.error ? <AppText color={colors.danger}>{camera.error.message}</AppText> : null}
      <TextField
        label="Visitor’s full name"
        value={guestName}
        maxLength={80}
        onChangeText={setName}
        editable={!busy}
      />
      <TextField
        label="Relationship to child"
        value={relationship}
        maxLength={80}
        onChangeText={setRelation}
        editable={!busy}
      />
      <AppText variant="label">Send to linked parent</AppText>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {desk.parents.map((p) => (
          <ChoiceChip
            key={p.id}
            label={p.name}
            selected={p.id === parentId}
            onPress={() => setParent(p.id)}
          />
        ))}
      </View>
      {send.error ? <AppText color={colors.danger}>{send.error.message}</AppText> : null}
      <Button
        title="Request parent approval"
        loading={send.isPending}
        disabled={
          busy || !parent || !photo || guestName.trim().length < 2 || relationship.trim().length < 2
        }
        onPress={() =>
          confirmThen(
            'Send for approval?',
            'Share the photo, name and relationship with ' + parent?.name + ' for today’s pickup?',
            'Send',
            () => send.mutate(),
          )
        }
      />
      <Button title="Cancel" variant="ghost" disabled={busy} onPress={close} />
    </Card>
  );
}

function ConfirmHandover({
  name,
  confirm,
  busy,
}: {
  name: string;
  confirm: () => void;
  busy: boolean;
}) {
  const [checked, setChecked] = useState(false);
  const { colors } = useAppTheme();
  return (
    <Card style={{ gap: 12 }}>
      <AppText variant="label">
        Match the child and guardian against the centre’s records. Check {name}’s original photo ID
        and face.
      </AppText>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        onPress={() => setChecked(!checked)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}
      >
        <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={26} color={colors.primary} />
        <AppText variant="label" style={{ flex: 1 }}>
          I checked the guardian record, child and collector’s ID.
        </AppText>
      </Pressable>
      <Button
        title="Confirm pickup"
        disabled={!checked}
        loading={busy}
        onPress={() =>
          confirmThen(
            'Confirm pickup?',
            'Release the child to ' + name + ' only after the app confirms success.',
            'Confirm',
            confirm,
          )
        }
      />
    </Card>
  );
}

export function PickupDesk({
  student,
  openCode,
}: {
  student: StudentListItem;
  openCode: () => void;
}) {
  const { colors } = useAppTheme();
  const qc = useQueryClient();
  const path = '/pickups/desk/' + student.id;
  const [visitor, setVisitor] = useState(false);
  const [number, setNumber] = useState('');
  const notices = usePickupNotices();
  const latest = notices.data?.find((n) => n.childId === student.id);
  const q = useQuery({
    queryKey: ['pickups', 'desk', student.id],
    queryFn: () => api.get<Desk>(path),
    gcTime: 0,
    staleTime: 0,
    refetchInterval: (query) => (query.state.data?.active?.visitor ? 5000 : 15000),
  });
  const desk = q.data;
  const reload = () => qc.invalidateQueries({ queryKey: ['pickups'] });
  const check = useMutation({
    mutationFn: () => api.post<VerifiedID>(path + '/check', { number }),
    gcTime: 0,
  });
  const collect = useMutation({
    mutationFn: (input: { number: string; revision: string } | { id: string }) =>
      'id' in input
        ? api.post(path + '/visitor/' + input.id + '/collect', { checkedIdentity: true })
        : api.post(path + '/collect', { ...input, checkedIdentity: true }),
    onSettled: async () => {
      check.reset();
      await reload();
    },
    gcTime: 0,
  });
  const active = desk?.active;
  const person = active?.visitor;
  const verified = check.data;
  const resetID = check.reset;
  useEffect(() => {
    if (!verified) return;
    const timer = setTimeout(() => {
      resetID();
      setNumber('');
    }, 120_000);
    return () => clearTimeout(timer);
  }, [verified, resetID]);
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  if (!desk) return <LoadingView />;
  return (
    <View style={{ gap: 14 }}>
      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        {person?.childPhoto ? (
          <Portrait label="Child" photo={person.childPhoto} />
        ) : (
          <Avatar name={student.name} uri={student.avatarUrl} size={52} />
        )}
        <View style={{ flex: 1 }}>
          <AppText variant="heading">{student.name}</AppText>
          <AppText variant="caption" muted>
            {student.batch?.name ?? 'No batch'} · {student.id.slice(-5).toUpperCase()}
          </AppText>
          <AppText variant="caption" muted>
            {displayDay(desk.day)}
          </AppText>
        </View>
      </Card>
      {collect.error ? (
        <AppText color={colors.danger}>Pickup not confirmed. {collect.error.message}</AppText>
      ) : null}
      {active?.collectedAt ? (
        <Card style={{ backgroundColor: colors.successSoft }}>
          <AppText variant="heading">Pickup confirmed</AppText>
          <AppText>Collection completed for {student.name} today.</AppText>
        </Card>
      ) : active && person ? (
        <View style={{ gap: 12 }}>
          <Card
            style={{
              gap: 12,
              backgroundColor: person.approvedAt ? colors.successSoft : colors.warningSoft,
            }}
          >
            <AppText variant="heading">
              {person.approvedAt ? 'Parent approved' : 'Waiting for approval'}
            </AppText>
            <AppText>
              {person.approvedAt ? 'Approved by ' : 'Sent to '}
              {person.parent}
            </AppText>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Portrait label="Visitor" photo={person.photo} />
              <View style={{ flex: 1 }}>
                <AppText variant="heading">{person.name}</AppText>
                <AppText>{person.relationship}</AppText>
              </View>
            </View>
            {!person.approvedAt ? (
              <AppText variant="label" color={colors.danger}>
                Pickup locked. Do not release the child.
              </AppText>
            ) : null}
          </Card>
          {person.approvedAt ? (
            <ConfirmHandover
              key={active.id}
              name={person.name}
              busy={collect.isPending}
              confirm={() => collect.mutate({ id: active.id })}
            />
          ) : null}
          <Button
            variant="outline"
            title="Refresh status"
            icon="refresh-outline"
            onPress={() => void q.refetch()}
          />
        </View>
      ) : active ? (
        <Card style={{ gap: 12 }}>
          <AppText>
            A one-time pass is active. Ask for the code or have the parent cancel it before changing
            collectors.
          </AppText>
          <Button title="Enter one-time code" onPress={openCode} />
        </Card>
      ) : !desk.parents.length ? (
        <AppText muted>No linked parent. Pickup is locked until a parent is linked.</AppText>
      ) : visitor ? (
        <VisitorForm
          path={path}
          desk={desk}
          sent={() => {
            setVisitor(false);
            void reload();
          }}
          close={() => setVisitor(false)}
        />
      ) : verified ? (
        <View style={{ gap: 12 }}>
          <IdentityCard {...verified} />
          <ConfirmHandover
            name={verified.member.name}
            busy={collect.isPending}
            confirm={() => collect.mutate({ number: verified.number, revision: verified.revision })}
          />
          <Button title="Close ID" variant="ghost" onPress={() => check.reset()} />
        </View>
      ) : (
        <>
          {latest?.cancelledAt ? (
            <AppText color={colors.danger}>
              Previous pickup cancelled or declined. That request cannot be used.
            </AppText>
          ) : null}
          <Card style={{ gap: 12 }}>
            <TextField
              label="Family ID number"
              placeholder="P-12345-ABCDE"
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!check.isPending}
              value={number}
              onChangeText={(v) => {
                setNumber(
                  v
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 11),
                );
                check.reset();
                collect.reset();
              }}
            />
            <Button
              title="Check family ID"
              icon="id-card-outline"
              disabled={!/^[PF][0-9A-F]{10}$/.test(number)}
              loading={check.isPending}
              onPress={() => check.mutate()}
            />
            {check.error ? <AppText color={colors.danger}>{check.error.message}</AppText> : null}
          </Card>
          <Button
            title="Visitor without a card"
            variant="outline"
            icon="camera-outline"
            onPress={() => setVisitor(true)}
          />
        </>
      )}
    </View>
  );
}
