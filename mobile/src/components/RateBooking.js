import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { parseError } from '../lib/api';
import { reviewApi } from '../lib/endpoints';
import { colors } from '../lib/theme';
import { Alert, Button, Field, Stars } from './ui';

const WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/** Module 6 — Rating System: star rating form on a completed booking (or the stars already given). */
export default function RateBooking({ booking, onRated }) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (booking.reviewStars) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, backgroundColor: colors.successSoft, marginTop: 14 }}>
        <Ionicons name="checkmark-circle" size={18} color={colors.successText} />
        <Text style={{ color: colors.successText, fontWeight: '700', flex: 1 }}>You rated this session</Text>
        <Stars value={booking.reviewStars} size={14} />
      </View>
    );
  }
  if (!booking.canReview) return null;

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await reviewApi.create(booking.id, { stars, comment: comment.trim() || null });
      onRated?.();
    } catch (e) {
      setError(parseError(e).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ marginTop: 14, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' }}>
      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>How was charging at {booking.stationName}?</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Your rating helps other drivers and the host.</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12, alignItems: 'center' }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Pressable key={i} onPress={() => setStars(i)} hitSlop={6} accessibilityLabel={`${i} stars`}>
            <Ionicons name={stars >= i ? 'star' : 'star-outline'} size={32} color="#f59e0b" />
          </Pressable>
        ))}
        <Text style={{ color: colors.textSoft, fontWeight: '700', marginLeft: 4 }}>{WORDS[stars]}</Text>
      </View>
      {stars ? (
        <View style={{ marginTop: 12 }}>
          <Alert>{error}</Alert>
          <Field label="Comment (optional)" placeholder="Easy parking, friendly host…" multiline maxLength={500}
            value={comment} onChangeText={setComment} />
          <Button title="Submit rating" icon="star" loading={busy} onPress={submit} />
        </View>
      ) : null}
    </View>
  );
}
