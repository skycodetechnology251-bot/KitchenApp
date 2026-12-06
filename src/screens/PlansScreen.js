import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { useAuth } from '../state';
import { colors, radius, shadow, space, type } from '../theme';
import { Button, Empty, ErrorNote, Loading, Row, Screen } from '../ui';
import { Bump, FadeIn, Pressy } from '../motion';

/** Meal plans: we order for the customer on the days they pick, from that day's menu. */
export default function PlansScreen({ navigation }) {
  const { refresh } = useAuth();
  const [plans, setPlans] = useState(null);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);

  const load = useCallback(async () => {
    try { setError(null); setPlans(await api.plans()); } catch (e) { setError(e.message); setPlans([]); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const act = (p, action) => {
    const go = async () => {
      try {
        await api.updatePlan(p.id, { action });
        setNote({ pause: 'Plan paused — enjoy the break!', resume: 'Welcome back! Your plan is on.', end: 'Plan ended.' }[action]);
        refresh().catch(() => {});
        load();
      } catch (e) { setError(e.message); }
    };
    if (action === 'end') {
      Alert.alert('End this meal plan?', 'Orders not yet past their cut-off are cancelled and refunded to your wallet.', [
        { text: 'Keep plan', style: 'cancel' }, { text: 'End plan', style: 'destructive', onPress: go },
      ]);
    } else go();
  };
  const toggleDay = async (p, d) => {
    try {
      const updated = await api.skipPlanDay(p.id, d.date, !d.skipped);
      setPlans((ps) => ps.map((x) => (x.id === p.id ? updated : x)));
      setNote(d.skipped ? `${d.label} is back on.` : `${d.label} skipped — any payment is back in your wallet.`);
      refresh().catch(() => {});
    } catch (e) { setError(e.message); }
  };

  if (!plans) return <Loading />;
  if (!plans.length) {
    return (
      <Screen edges={['bottom']}>
        <ErrorNote message={error} onRetry={load} />
        <Empty title="Never think “what’s for lunch?” again"
          body="Pick the meal and the days. Each day we place the order for you — wallet first, the rest on delivery. Skip or pause any time before the cut-off."
          action={<Button title="Start a meal plan" onPress={() => navigation.navigate('NewPlan')} />} />
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']} contentStyle={{ gap: space(4) }}>
      <ErrorNote message={error} onRetry={load} />
      {note ? <Text style={styles.note}>{note}</Text> : null}
      {plans.map((p, pi) => (
        <FadeIn key={p.id} index={pi}><View style={styles.card}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={type.h2}>{p.meal.name} · {p.days_label}</Text>
              <Text style={type.small}>{p.plates} {p.plates === 1 ? 'plate' : 'plates'} · {p.preference === 'veg' ? 'Veg only' : 'Chef’s choice'} · {p.branch.name}</Text>
            </View>
            <Text style={[styles.status, p.status !== 'active' && { backgroundColor: colors.sunk, color: colors.muted }]}>{p.status === 'active' ? 'Active' : 'Paused'}</Text>
          </Row>
          <Text style={[type.small, { marginTop: space(1) }]}>To {p.address.label} · delivery {p.meal.slot} · change before {p.meal.cutoff}</Text>
          {p.status === 'active' ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space(2), paddingVertical: space(3) }}>
              {p.upcoming.map((d) => (
                <Bump key={d.date} value={d.skipped}><Pressy disabled={!d.can_change} onPress={() => toggleDay(p, d)} accessibilityRole="button"
                  accessibilityLabel={`${d.label}, ${d.skipped ? 'skipped' : 'planned'}. ${d.can_change ? 'Double tap to change.' : 'Past the cut-off.'}`}
                  style={[styles.day, d.skipped && styles.dayOff, !d.can_change && { opacity: 0.55 }]}>
                  <Text style={[styles.dayLabel, d.skipped && { color: colors.muted, textDecorationLine: 'line-through' }]}>{d.label}</Text>
                  <Text style={type.small}>{d.skipped ? 'Skipped' : d.order_id ? 'Ordered' : 'Planned'}</Text>
                </Pressy></Bump>
              ))}
            </ScrollView>
          ) : null}
          <Row style={styles.actions}>
            {p.status === 'active'
              ? <Button kind="outline" small title="Pause" onPress={() => act(p, 'pause')} style={{ flex: 1 }} />
              : <Button small title="Resume" onPress={() => act(p, 'resume')} style={{ flex: 1 }} />}
            <Button kind="plain" small title="End plan" onPress={() => act(p, 'end')} />
          </Row>
        </View></FadeIn>
      ))}
      <Button kind="outline" title="+ New meal plan" onPress={() => navigation.navigate('NewPlan')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: space(4), borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow },
  status: { overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.okTint, color: colors.emerald, fontWeight: '800', fontSize: 12 },
  day: { paddingHorizontal: space(3), paddingVertical: space(2), borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(38,126,62,0.35)', backgroundColor: colors.surface },
  dayOff: { borderColor: colors.line, backgroundColor: colors.sunk },
  dayLabel: { fontWeight: '800', color: colors.ink },
  actions: { gap: space(2), paddingTop: space(3), borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: colors.line },
  note: { color: colors.emerald, fontWeight: '700' },
});
