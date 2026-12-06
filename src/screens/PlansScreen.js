import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { useAuth } from '../state';
import { shadow } from '../theme';
import { Button, Empty, ErrorNote, Loading, Pill, Row, Screen, cx } from '../ui';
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
    <Screen edges={['bottom']} contentClassName="gap-4">
      <ErrorNote message={error} onRetry={load} />
      {note ? <FadeIn key={note}><Text className="font-bold text-emerald">{note}</Text></FadeIn> : null}
      {plans.map((p, pi) => (
        <FadeIn key={p.id} index={pi}>
          <View className="rounded-lg bg-white p-4" style={shadow}>
            <Row className="items-start justify-between">
              <View className="flex-1">
                <Text className="text-h2 text-ink">{p.meal.name} · {p.days_label}</Text>
                <Text className="text-small text-slate">{p.plates} {p.plates === 1 ? 'plate' : 'plates'} · {p.preference === 'veg' ? 'Veg only' : 'Chef’s choice'} · {p.branch.name}</Text>
              </View>
              <Pill tone={p.status === 'active' ? 'ok' : 'neutral'}>{p.status === 'active' ? 'Active' : 'Paused'}</Pill>
            </Row>
            <Text className="mt-1 text-small text-slate">To {p.address.label} · delivery {p.meal.slot} · change before {p.meal.cutoff}</Text>
            {p.status === 'active' ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 py-3">
                {p.upcoming.map((d) => (
                  <Bump key={d.date} value={d.skipped}>
                    <Pressy disabled={!d.can_change} onPress={() => toggleDay(p, d)} accessibilityRole="button"
                      accessibilityLabel={`${d.label}, ${d.skipped ? 'skipped' : 'planned'}. ${d.can_change ? 'Double tap to change.' : 'Past the cut-off.'}`}
                      className={cx('rounded-md border px-3 py-2', d.skipped ? 'border-line bg-sunk' : 'border-emerald/40 bg-white', !d.can_change && 'opacity-50')}>
                      <Text className={cx('font-extrabold', d.skipped ? 'text-slate line-through' : 'text-ink')}>{d.label}</Text>
                      <Text className="text-small text-slate">{d.skipped ? 'Skipped' : d.order_id ? 'Ordered' : 'Planned'}</Text>
                    </Pressy>
                  </Bump>
                ))}
              </ScrollView>
            ) : null}
            <Row className="gap-2 border-t border-dashed border-line pt-3">
              {p.status === 'active'
                ? <Button kind="outline" small title="Pause" onPress={() => act(p, 'pause')} className="flex-1" />
                : <Button small title="Resume" onPress={() => act(p, 'resume')} className="flex-1" />}
              <Button kind="plain" small title="End plan" onPress={() => act(p, 'end')} />
            </Row>
          </View>
        </FadeIn>
      ))}
      <Button kind="outline" title="+ New meal plan" onPress={() => navigation.navigate('NewPlan')} />
    </Screen>
  );
}
