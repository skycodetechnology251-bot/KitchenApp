import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api';
import { dayLabel, money } from '../format';
import { useAuth } from '../state';
import { colors, shadow } from '../theme';
import { Button, Divider, ErrorNote, Loading, Pill, Row } from '../ui';
import { Bump, Celebrate, FadeIn, GrowBar, Pulse } from '../motion';

const HEADLINES = {
  placed: ['The kitchen has your order', 'Chopping boards are out — we’ll confirm it shortly'],
  confirmed: ['Confirmed — you’re on the chef’s list', 'Cooked fresh for your slot'],
  preparing: ['Sizzling away in the kitchen', 'Smells good from here. Packing comes next'],
  out_for_delivery: ['On its way to you!', 'Keep your delivery code handy for the rider'],
  delivered: ['Delivered. Enjoy every bite!', 'Tell us how it tasted — it helps other hungry people choose'],
  cancelled: ['This order was cancelled', 'Any money paid is back in your wallet'],
};

/** Live order status: big coloured header, progress, delivery code, then the details. */
export default function OrderScreen({ route, navigation }) {
  const { id, justPlaced } = route.params;
  const { refresh } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [stars, setStars] = useState({});
  useEffect(() => { if (order?.my_ratings) setStars(order.my_ratings); }, [order?.id, order?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const rate = async (dishId, n) => {
    setStars((s) => ({ ...s, [dishId]: n }));
    try { await api.rateOrder(id, [{ dish_id: dishId, stars: n }]); } catch (e) { setError(e.message); }
  };

  const load = useCallback(async () => {
    try { setError(null); setOrder(await api.order(id)); } catch (e) { setError(e.message); }
  }, [id]);

  // Check for status changes every 30 seconds while this screen is open.
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const cancel = () => {
    Alert.alert('Cancel this order?', order.wallet_used + order.online_paid ? `${money(order.wallet_used + order.online_paid)} goes back to your wallet.` : 'The kitchen will not cook it.', [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order', style: 'destructive', onPress: async () => {
          setCancelling(true);
          try { setOrder(await api.cancelOrder(id)); refresh().catch(() => {}); } catch (e) { setError(e.message); } finally { setCancelling(false); }
        },
      },
    ]);
  };

  if (!order) {
    return (
      <SafeAreaView className="flex-1 bg-canvas">
        {error ? <View className="p-4"><ErrorNote message={error} onRetry={load} /></View> : <Loading />}
      </SafeAreaView>
    );
  }

  const cancelled = order.status === 'cancelled';
  const done = order.status === 'delivered';
  const stepIndex = order.steps.findIndex((s) => s.key === order.status);
  const [headline, sub] = HEADLINES[order.status] || [order.status_label, ''];
  const headerBg = cancelled ? colors.muted : colors.emerald;

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView contentContainerClassName="pb-10">
        <SafeAreaView edges={['top']} style={{ backgroundColor: headerBg }}>
          <View className="gap-1 px-4 pb-6 pt-2">
            <Row className="justify-between">
              <Pressable onPress={() => (justPlaced ? navigation.navigate('Tabs', { screen: 'Today' }) : navigation.goBack())} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back">
                <Text className="text-[32px] font-normal leading-[34px] text-white">‹</Text>
              </Pressable>
              <Text className="text-[13.5px] font-semibold text-white/[0.85]">{order.number}</Text>
              <View className="w-5" />
            </Row>
            {justPlaced && !cancelled ? <View className="mt-4"><Celebrate size={64} /></View> : null}
            <FadeIn key={order.status} delay={justPlaced ? 250 : 0}>
              <Text className="mt-3 text-[26px] font-extrabold leading-8 text-white">{headline}</Text>
              <Text className="text-[13.5px] font-semibold text-white/[0.85]">{sub}</Text>
            </FadeIn>
            {!cancelled ? (
              <View className="mt-3 self-start rounded-full bg-white/20 px-3 py-1.5">
                <Text className="text-[13px] font-bold text-white">{done ? 'Delivered' : `Arriving ${dayLabel(order.delivery_date)} · ${order.meal.slot_label}`}</Text>
              </View>
            ) : null}
            {!cancelled ? (
              <View className="mt-5 flex-row gap-1.5" accessibilityLabel={`Step ${stepIndex + 1} of ${order.steps.length}`}>
                {order.steps.map((s, i) => (i === stepIndex && !done
                  ? <Pulse key={s.key} min={0.55} style={{ flex: 1 }}><GrowBar on delay={300 + i * 120} style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', width: '100%' }} /></Pulse>
                  : <GrowBar key={s.key} on={i <= stepIndex} delay={i * 120} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' }} />))}
              </View>
            ) : null}
          </View>
        </SafeAreaView>

        <View className="gap-4 p-4">
          {justPlaced ? (
            <FadeIn delay={500}><View className="flex-row items-center gap-3 rounded-lg bg-white p-4" style={shadow}>
              <View className="h-[34px] w-[34px] items-center justify-center rounded-full bg-emerald"><Text className="font-black text-white">✓</Text></View>
              <View className="flex-1"><Text className="text-base font-extrabold text-ink">Order placed — nice pick!</Text><Text className="text-small text-slate">{order.branch.name} has your order.</Text></View>
            </View></FadeIn>
          ) : null}
          <ErrorNote message={error} onRetry={load} />

          {order.delivery_code ? (
            <View className="rounded-lg bg-white p-4" style={shadow}>
              <Row className="justify-between">
                <View className="flex-1">
                  <Text className="text-base font-extrabold text-ink">Delivery code</Text>
                  <Text className="text-small text-slate">Share with the rider at your door</Text>
                </View>
                <Row className="gap-1.5">
                  {order.delivery_code.split('').map((d, i) => <FadeIn key={i} index={i} distance={8}><View className="h-11 w-9 items-center justify-center rounded-sm bg-emerald-tint"><Text className="text-[22px] font-black text-emerald-dark">{d}</Text></View></FadeIn>)}
                </Row>
              </Row>
            </View>
          ) : null}

          <View className="rounded-lg bg-white p-4" style={shadow}>
            <Text className="text-base font-extrabold text-ink">{order.branch.name}</Text>
            <Text className="text-small text-slate">{order.meal.name} · {dayLabel(order.delivery_date)}</Text>
            <Divider dashed />
            {order.items.map((i, k) => (
              <View key={k} className="mb-2">
                <Row className="justify-between">
                  <Text className="flex-1 text-body text-ink">{i.quantity} × {i.name}</Text>
                  <Text className="text-body text-ink">{money(i.line_total)}</Text>
                </Row>
                {order.can_rate ? (
                  <Row className="mt-1 gap-0.5" accessibilityLabel={`Rate ${i.name}`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Pressable key={n} onPress={() => rate(i.dish_id, n)} hitSlop={6} accessibilityRole="radio" accessibilityState={{ checked: stars[i.dish_id] === n }} accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}>
                        <Bump value={n <= (stars[i.dish_id] || 0)} amount={1.35}><Text className={n <= (stars[i.dish_id] || 0) ? 'text-2xl text-emerald' : 'text-2xl text-line'}>★</Text></Bump>
                      </Pressable>
                    ))}
                    {!stars[i.dish_id] ? <Text className="ml-1.5 text-small text-slate">How was it?</Text> : <Text className="ml-1.5 text-small font-bold text-emerald">Thanks — the kitchen will see this!</Text>}
                  </Row>
                ) : null}
              </View>
            ))}
            <Divider dashed />
            <Row className="justify-between"><Text className="text-base font-extrabold text-ink">Total</Text><Text className="text-base font-extrabold text-ink">{money(order.total)}</Text></Row>
            {order.wallet_used ? <Row className="mt-1 justify-between"><Text className="text-small text-slate">Paid from wallet</Text><Text className="text-small text-emerald">− {money(order.wallet_used)}</Text></Row> : null}
            {order.online_paid ? <Row className="mt-1 justify-between"><Text className="text-small text-slate">Paid online</Text><Text className="text-small text-emerald">− {money(order.online_paid)}</Text></Row> : null}
            {order.amount_due && order.payment_status === 'pending' ? (
              <Row className="mt-1 justify-between"><Text className="text-small text-slate">Pay at the door</Text><Text className="text-small font-extrabold text-ink">{money(order.amount_due)}</Text></Row>
            ) : null}
            <View className="mt-3">
              <Pill tone={order.payment_status === 'paid' ? 'ok' : order.payment_status === 'refunded' ? 'neutral' : 'warn'}>
                {order.payment_status === 'paid' ? 'Paid' : order.payment_status === 'refunded' ? 'Refunded to wallet' : 'Payment due on delivery'}
              </Pill>
            </View>
          </View>

          <View className="rounded-lg bg-white p-4" style={shadow}>
            <Text className="text-base font-extrabold text-ink">Delivery at {order.address?.label}</Text>
            <Text className="text-small text-slate">{order.address?.text}</Text>
          </View>

          {order.branch.phone ? <Button kind="plain" title={`Call ${order.branch.name}`} onPress={() => Linking.openURL(`tel:${order.branch.phone.replace(/\s/g, '')}`)} /> : null}
          {order.can_cancel ? <Button kind="danger" title="Cancel order" onPress={cancel} loading={cancelling} /> : null}
        </View>
      </ScrollView>
    </View>
  );
}
