import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { dayOf } from '../lib/bookings';
import { reviewApi } from '../lib/endpoints';
import { colors } from '../lib/theme';
import { SectionLabel, Stars } from './ui';

/** Module 6 — Rating System on the station page: average, star distribution, latest reviews + host replies. */
export default function ReviewsSection({ stationId }) {
  const [data, setData] = useState(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    reviewApi.forStation(stationId).then(setData).catch(() => setData(null));
  }, [stationId]);
  if (!data) return null;
  const written = data.distribution.reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...data.distribution);
  const shown = all ? data.reviews : data.reviews.slice(0, 3);
  return (
    <View style={{ marginTop: 22 }}>
      <SectionLabel>Ratings & reviews</SectionLabel>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14 }}>
        <View style={{ alignItems: 'center', width: 84 }}>
          <Text style={{ color: colors.text, fontSize: 32, fontWeight: '800' }}>{Number(data.rating).toFixed(1)}</Text>
          <Stars value={Number(data.rating)} size={12} />
          <Text style={{ color: colors.faint, fontSize: 11, marginTop: 3 }}>{data.reviewCount} {data.reviewCount === 1 ? 'rating' : 'ratings'}</Text>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          {[5, 4, 3, 2, 1].map((s) => (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ color: colors.muted, fontSize: 11, width: 10 }}>{s}</Text>
              <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.slateSoft }}>
                <View style={{ width: `${(data.distribution[s - 1] / max) * 100}%`, height: 6, borderRadius: 3, backgroundColor: '#f59e0b' }} />
              </View>
              <Text style={{ color: colors.faint, fontSize: 11, width: 18, textAlign: 'right' }}>{data.distribution[s - 1]}</Text>
            </View>
          ))}
          {!written ? <Text style={{ color: colors.faint, fontSize: 11 }}>No written reviews yet</Text> : null}
        </View>
      </View>
      {shown.map((r) => (
        <View key={r.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.brand, fontWeight: '800' }}>{r.authorName[0]}</Text>
            </View>
            <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{r.authorName}</Text>
            <Stars value={r.stars} size={12} />
          </View>
          <Text style={{ color: colors.faint, fontSize: 11, marginTop: 3, marginLeft: 36 }}>{dayOf(r.createdAt)} · verified booking</Text>
          {r.comment ? <Text style={{ color: colors.textSoft, marginTop: 4, marginLeft: 36, lineHeight: 20 }}>{r.comment}</Text> : null}
          {r.ownerReply ? (
            <View style={{ marginTop: 8, marginLeft: 36, padding: 10, borderRadius: 10, backgroundColor: colors.surfaceAlt, borderLeftWidth: 3, borderLeftColor: colors.brand }}>
              <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Reply from {data.hostName || 'the host'}</Text>
              <Text style={{ color: colors.textSoft, marginTop: 2 }}>{r.ownerReply}</Text>
            </View>
          ) : null}
        </View>
      ))}
      {data.reviews.length > 3 ? (
        <Pressable onPress={() => setAll(!all)} style={{ paddingVertical: 10, alignItems: 'center' }}>
          <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 13 }}>{all ? 'Show less' : `Show all ${data.reviews.length} reviews`}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
