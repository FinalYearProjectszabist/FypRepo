import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Alert, Badge, Button, Card, Chip, Field, Loading, Screen, Title } from '../../../components/ui';
import { parseError } from '../../../lib/api';
import { dayOf } from '../../../lib/bookings';
import { adminHostApi } from '../../../lib/endpoints';
import { BUSINESS_TYPE_LABEL, HOST_TYPE_LABEL, VERIFICATION } from '../../../lib/marketplace';
import { colors } from '../../../lib/theme';

const FILTERS = [['PENDING', 'Pending'], ['VERIFIED', 'Verified'], ['REJECTED', 'Rejected'], [null, 'All']];

function Row({ label, value }) {
  if (!value) return null;
  return (
    <View style={{ flexDirection: 'row', marginTop: 3 }}>
      <Text style={{ color: colors.muted, width: 110, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: colors.text, flex: 1, fontSize: 13, fontWeight: '600' }}>{value}</Text>
    </View>
  );
}

function HostCard({ h, onChange }) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const v = VERIFICATION[h.status];
  const act = async (key, fn) => {
    setBusy(key);
    setError('');
    try {
      onChange(await fn());
      setRejecting(false);
    } catch (e) {
      setError(parseError(e).message);
    } finally {
      setBusy('');
    }
  };
  return (
    <Card style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name={h.hostType === 'BUSINESS' ? 'storefront' : 'home'} size={22} color={colors.brand} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>{h.displayName}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {HOST_TYPE_LABEL[h.hostType]}{h.businessType ? ` · ${BUSINESS_TYPE_LABEL[h.businessType]}` : ''}
          </Text>
        </View>
        <Badge label={v.label} icon={v.icon} color={v.color} bg={v.bg} />
      </View>
      <View style={{ marginTop: 10 }}>
        <Row label="Account" value={`${h.userName} · ${h.userEmail}`} />
        <Row label="NTN / SECP" value={h.registrationNumber} />
        <Row label="CNIC" value={h.cnic} />
        <Row label="Phone" value={h.contactPhone} />
        <Row label="Address" value={`${h.address}, ${h.city}`} />
        <Row label="Listings" value={String(h.listingCount)} />
        <Row label="Submitted" value={h.submittedAt ? dayOf(h.submittedAt) : null} />
        <Row label="Note" value={h.reviewNote} />
      </View>
      <Alert>{error}</Alert>
      {rejecting ? (
        <View style={{ marginTop: 10 }}>
          <Field label="What needs fixing?" placeholder="CNIC photo unclear / NTN doesn't match" value={note} onChangeText={setNote} maxLength={300} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="Back" variant="secondary" small style={{ flex: 1 }} onPress={() => setRejecting(false)} />
            <Button title="Send back" variant="danger" small style={{ flex: 1 }} loading={busy === 'reject'} disabled={!note.trim()}
              onPress={() => act('reject', () => adminHostApi.reject(h.id, note.trim()))} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {h.status !== 'REJECTED' ? (
            <Button title="Reject" icon="close" variant="secondary" small style={{ flex: 1 }} onPress={() => setRejecting(true)} />
          ) : null}
          {h.status !== 'VERIFIED' ? (
            <Button title="Verify" icon="shield-checkmark" small style={{ flex: 1 }} loading={busy === 'verify'}
              onPress={() => act('verify', () => adminHostApi.verify(h.id))} />
          ) : null}
        </View>
      )}
    </Card>
  );
}

/** Module 6 — Verification Badge, admin side: check host / business partner details and verify them. */
export default function Verify() {
  const [filter, setFilter] = useState('PENDING');
  const [list, setList] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback((f) => {
    setList(null);
    adminHostApi.list(f).then(setList).catch((e) => setError(parseError(e).message));
  }, []);
  useFocusEffect(useCallback(() => { load(filter); }, [load, filter]));

  return (
    <Screen>
      <Title sub="Check home owners and business partners. Verified hosts' listings go live with a badge.">Host verification</Title>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 14 }}>
        {FILTERS.map(([v, l]) => <Chip key={l} label={l} active={filter === v} onPress={() => setFilter(v)} />)}
      </ScrollView>
      <Alert>{error}</Alert>
      {list === null ? (!error ? <Loading /> : null) : list.length ? list.map((h) => (
        <HostCard key={h.id} h={h}
          onChange={(nh) => setList((l) => (filter && nh.status !== filter ? l.filter((x) => x.id !== nh.id) : l.map((x) => (x.id === nh.id ? nh : x))))} />
      )) : (
        <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 30 }}>Nothing here.</Text>
      )}
    </Screen>
  );
}
