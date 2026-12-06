import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { dayLabel, money } from '../format';
import { useAuth } from '../state';
import { colors } from '../theme';
import { Button, Card, Empty, ErrorNote, MealDot, Pill, Row, statusTone } from '../ui';
import { FadeIn } from '../motion';

export default function OrdersScreen({ navigation }) {
  const { isGuest } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (isGuest) return;
    try {
      setError(null);
      setOrders(await api.orders());
    } catch (e) {
      setError(e.message);
    }
  }, [isGuest]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (isGuest) {
    return (
      <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
        <Empty title="Your orders live here" body="Log in to place orders and follow them to your door."
          action={<Button title="Log in" onPress={() => navigation.navigate('Login', { reason: 'Log in to see your orders.' })} />} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
      <FlatList
        data={orders || []}
        keyExtractor={(o) => String(o.id)}
        contentContainerClassName="gap-3 p-5"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.chilli} />}
        ListHeaderComponent={<View className="mb-2"><Text className="text-display text-ink">Your orders</Text><ErrorNote message={error} onRetry={load} /></View>}
        ListEmptyComponent={orders ? <Empty title="No orders yet — your tummy is waiting" body="Your first home-style meal is a few taps away." action={<Button title="See what’s cooking" onPress={() => navigation.navigate('Menu')} />} /> : null}
        renderItem={({ item: o, index }) => (
          <FadeIn index={index}>
            <Card onPress={() => navigation.navigate('Order', { id: o.id })} accessibilityLabel={`Order ${o.number}, ${o.status_label}`} className="gap-2">
              <Row className="justify-between">
                <Row className="flex-1"><MealDot slug={o.meal.slug} /><Text className="text-h2 text-ink" numberOfLines={1}>{o.meal.name} · {dayLabel(o.delivery_date)}</Text></Row>
                <Pill tone={statusTone(o.status)}>{o.status_label}</Pill>
              </Row>
              <Text className="text-small text-slate" numberOfLines={1}>{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</Text>
              <Row className="justify-between border-t border-dashed border-line pt-2">
                <Text className="text-small text-slate">{o.branch?.name || ''}{o.subscription_id ? ' · meal plan' : ''}</Text>
                <Text className="font-extrabold text-ink">{money(o.total)}</Text>
              </Row>
            </Card>
          </FadeIn>
        )}
      />
    </SafeAreaView>
  );
}
