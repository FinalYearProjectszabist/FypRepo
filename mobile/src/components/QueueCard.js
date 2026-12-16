import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { parseError } from '../lib/api';
import { confirm, nowInPakistan, timeOf } from '../lib/bookings';
import { bookingApi, queueApi } from '../lib/endpoints';
import { durationLabel } from '../lib/stations';
import { colors, shadow } from '../lib/theme';
import { Alert, Button } from './ui';

/** Module 5 — Virtual Queue Position and Wait Time (the driver's own place in line). */
export default function QueueCard({ entry, onChange }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  if (!entry) return null;
  const turn = entry.status === 'NOTIFIED';

  const claim = async () => {
    setBusy('claim');
    setError('');
    try {
      const b = await bookingApi.create({
        vehicleId: entry.vehicleId, stationId: entry.stationId, chargerId: entry.offeredChargerId,
        startAt: nowInPakistan(), currentPercent: entry.currentPercent, targetPercent: entry.targetPercent,
      });
      onChange?.();
      router.push({ pathname: '/booking/[id]', params: { id: b.id, fresh: 'booked' } });
    } catch (e) {
      setError(parseError(e).message);
      onChange?.();
    } finally {
      setBusy('');
    }
  };

  const leave = async () => {
    if (!(await confirm('Leave the queue?', `You will lose your place at ${entry.stationName}.`, 'Leave'))) return;
    setBusy('leave');
    try {
      await queueApi.leave(entry.id);
      onChange?.();
    } catch (e) {
      setError(parseError(e).message);
    } finally {
      setBusy('');
    }
  };

  return (
    <View style={{ backgroundColor: turn ? colors.successSoft : '#fff', borderRadius: 16, borderWidth: 1,
      borderColor: turn ? colors.success : colors.border, padding: 16, marginBottom: 16, ...shadow }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name={turn ? 'notifications' : 'people'} size={20} color={turn ? colors.successText : colors.brand} />
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, flex: 1 }}>
          {turn ? "It's your turn!" : 'Virtual queue'}
        </Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{entry.vehicleName}</Text>
      </View>
      <Text style={{ color: colors.muted, marginTop: 2 }}>{entry.stationName}</Text>

      {turn ? (
        <Text style={{ color: colors.successText, marginTop: 10, lineHeight: 20 }}>
          <Text style={{ fontWeight: '800' }}>{entry.offeredChargerLabel}</Text> is free and held for you until{' '}
          <Text style={{ fontWeight: '800' }}>{timeOf(entry.claimDeadline)}</Text>. Book it now or it goes to the next driver.
        </Text>
      ) : (
        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          {[
            [`#${entry.position}`, entry.peopleAhead === 0 ? 'Next in line' : `${entry.peopleAhead} ahead of you`],
            [entry.estimatedWaitMinutes ? `~${durationLabel(entry.estimatedWaitMinutes)}` : 'Any moment', 'Estimated wait'],
            [timeOf(entry.estimatedStartAt), 'Expected start'],
          ].map(([v, k]) => (
            <View key={k} style={{ flex: 1 }}>
              <Text style={{ color: colors.brand, fontWeight: '800', fontSize: 20 }}>{v}</Text>
              <Text style={{ color: colors.muted, fontSize: 11 }}>{k}</Text>
            </View>
          ))}
        </View>
      )}
      {!turn ? (
        <Text style={{ color: colors.faint, fontSize: 11, marginTop: 8 }}>
          {entry.queueLength} in line · your session ~{durationLabel(entry.sessionMinutes)} · we'll alert you when a charger frees up
        </Text>
      ) : null}
      <Alert>{error}</Alert>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        {turn ? <Button title="Book it now" icon="flash" loading={busy === 'claim'} onPress={claim} style={{ flex: 1 }} /> : null}
        <Button title="Leave queue" variant="secondary" small loading={busy === 'leave'} onPress={leave}
          style={{ flex: turn ? 0.7 : 1 }} />
      </View>
    </View>
  );
}
