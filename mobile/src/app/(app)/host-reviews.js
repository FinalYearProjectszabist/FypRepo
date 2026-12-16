import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Alert, Button, Card, Field, Loading, Screen, Stars } from '../../components/ui';
import { parseError } from '../../lib/api';
import { dayOf } from '../../lib/bookings';
import { hostApi } from '../../lib/endpoints';
import { colors } from '../../lib/theme';

function ReviewItem({ r, onSaved }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(r.ownerReply || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async () => {
    if (!text.trim()) { setError("Reply can't be empty"); return; }
    setBusy(true);
    try {
      onSaved(await hostApi.reply(r.id, text.trim()));
      setOpen(false);
      setError('');
    } catch (e) {
      setError(parseError(e).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Stars value={r.stars} size={14} />
        <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{r.authorName}</Text>
        <Text style={{ color: colors.faint, fontSize: 12 }}>{dayOf(r.createdAt)}</Text>
      </View>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{r.stationName}</Text>
      {r.comment ? <Text style={{ color: colors.textSoft, marginTop: 6, lineHeight: 20 }}>{r.comment}</Text> : null}
      {r.ownerReply && !open ? (
        <View style={{ marginTop: 10, padding: 10, borderRadius: 10, backgroundColor: colors.surfaceAlt, borderLeftWidth: 3, borderLeftColor: colors.brand }}>
          <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Your reply</Text>
          <Text style={{ color: colors.textSoft, marginTop: 2 }}>{r.ownerReply}</Text>
        </View>
      ) : null}
      {open ? (
        <View style={{ marginTop: 10 }}>
          <Alert>{error}</Alert>
          <Field label="Reply" placeholder="Thanks for charging with us!" multiline maxLength={500} value={text} onChangeText={setText} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="Cancel" variant="secondary" small style={{ flex: 1 }} onPress={() => setOpen(false)} />
            <Button title="Post reply" small loading={busy} style={{ flex: 1 }} onPress={save} />
          </View>
        </View>
      ) : (
        <Button title={r.ownerReply ? 'Edit reply' : 'Reply'} icon="chatbubble-outline" variant="ghost" small
          style={{ alignSelf: 'flex-start', marginTop: 6 }} onPress={() => setOpen(true)} />
      )}
    </Card>
  );
}

/** Module 6 — Rating System, host side: every rating on the host's listings, with replies. */
export default function HostReviews() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    hostApi.reviews().then(setList).catch((e) => setError(parseError(e).message));
  }, []));
  return (
    <Screen edges={[]}>
      <Alert>{error}</Alert>
      {!list ? (!error ? <Loading /> : null) : list.length ? list.map((r) => (
        <ReviewItem key={r.id} r={r} onSaved={(nr) => setList((l) => l.map((x) => (x.id === nr.id ? nr : x)))} />
      )) : (
        <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 30 }}>
          No ratings yet. Drivers can rate your charger after a completed session.
        </Text>
      )}
    </Screen>
  );
}
