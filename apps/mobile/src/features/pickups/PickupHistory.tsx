import { View } from 'react-native';
import { AppText, Card } from '@/components/ui';
import { useAppTheme } from '@/theme';
import { Portrait } from './FamilyPass';
import type { Pass } from './pickups.api';

function when(value: string) {
  return (
    new Date(value).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }) + ' IST'
  );
}
export function PickupHistory({ items }: { items: Pass[] }) {
  const { colors } = useAppTheme();
  if (!items.length) return null;
  return (
    <View style={{ gap: 12 }}>
      <AppText variant="heading">Pickup history</AppText>
      {items.map((item) => (
        <Card key={item.id} style={{ gap: 10 }}>
          <AppText variant="heading" color={item.cancelledAt ? colors.danger : colors.primary}>
            {item.collectedAt
              ? 'Pickup completed'
              : item.approvedAt
                ? 'Approval withdrawn'
                : 'Request rejected'}
          </AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Portrait label="Pickup person" photo={item.guestPhoto} />
            <View style={{ flex: 1, gap: 4 }}>
              <AppText variant="label">{item.guestName ?? 'Person details unavailable'}</AppText>
              {item.relationship ? <AppText>{item.relationship}</AppText> : null}
            </View>
          </View>
          <AppText variant="caption" muted>
            Requested · {when(item.createdAt)}
          </AppText>
          {item.approvedAt ? (
            <AppText variant="caption" muted>
              Approved · {when(item.approvedAt)}
            </AppText>
          ) : null}
          {item.collectedAt ? (
            <AppText variant="label">Pickup time · {when(item.collectedAt)}</AppText>
          ) : null}
          {item.cancelledAt ? (
            <>
              <AppText variant="label">
                {item.approvedAt ? 'Withdrawn' : 'Rejected'} · {when(item.cancelledAt)}
              </AppText>
              <AppText variant="caption" muted>
                Pickup was not completed for this request.
              </AppText>
            </>
          ) : null}
        </Card>
      ))}
    </View>
  );
}
