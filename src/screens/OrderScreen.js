import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api';
import { dayLabel, money } from '../format';
import { useAuth } from '../state';
import { colors, radius, shadow, space, type } from '../theme';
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
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }}>
        {error ? <View style={{ padding: space(4) }}><ErrorNote message={error} onRetry={load} /></View> : <Loading />}
      </SafeAreaView>
    );
  }

  const cancelled = order.status === 'cancelled';
  const done = order.status === 'delivered';
  const stepIndex = order.steps.findIndex((s) => s.key === order.status);
  const [headline, sub] = HEADLINES[order.status] || [order.status_label, ''];
  const headerBg = cancelled ? colors.muted : colors.emerald;

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView contentContainerStyle={{ paddingBottom: space(10) }}>
        <SafeAreaView edges={['top']} style={{ backgroundColor: headerBg }}>
          <View style={styles.header}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Pressable onPress={() => (justPlaced ? navigation.navigate('Tabs', { screen: 'Today' }) : navigation.goBack())} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back">
                <Text style={styles.back}>‹</Text>
              </Pressable>
              <Text style={styles.headerSmall}>{order.number}</Text>
              <View style={{ width: 20 }} />
            </Row>
            {justPlaced && !cancelled ? <View style={{ marginTop: space(4) }}><Celebrate size={64} /></View> : null}
            <FadeIn key={order.status} delay={justPlaced ? 250 : 0}>
              <Text style={styles.headline}>{headline}</Text>
              <Text style={styles.headerSmall}>{sub}</Text>
            </FadeIn>
            {!cancelled ? (
              <View style={styles.slotPill}>
                <Text style={styles.slotText}>{done ? 'Delivered' : `Arriving ${dayLabel(order.delivery_date)} · ${order.meal.slot_label}`}</Text>
              </View>
            ) : null}
            {!cancelled ? (
              <View style={styles.steps} accessibilityLabel={`Step ${stepIndex + 1} of ${order.steps.length}`}>
                {order.steps.map((s, i) => (i === stepIndex && !done
                  ? <Pulse key={s.key} min={0.55} style={{ flex: 1 }}><GrowBar on delay={300 + i * 120} style={[styles.stepBar, { flex: 0, width: '100%' }]} /></Pulse>
                  : <GrowBar key={s.key} on={i <= stepIndex} delay={i * 120} style={styles.stepBar} />))}
              </View>
            ) : null}
          </View>
        </SafeAreaView>

        <View style={{ padding: space(4), gap: space(4) }}>
          {justPlaced ? (
            <View style={[styles.card, { flexDirection: 'row', gap: space(3), alignItems: 'center' }]}>
              <View style={styles.tick}><Text style={{ color: '#fff', fontWeight: '900' }}>✓</Text></View>
              <View style={{ flex: 1 }}><Text style={styles.cardTitle}>Order placed</Text><Text style={type.small}>{order.branch.name} has your order.</Text></View>
            </View>
          ) : null}
          <ErrorNote message={error} onRetry={load} />

          {order.delivery_code ? (
            <View style={styles.card}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Delivery code</Text>
                  <Text style={type.small}>Share with the rider at your door</Text>
                </View>
                <Row style={{ gap: 6 }}>
                  {order.delivery_code.split('').map((d, i) => <View key={i} style={styles.codeBox}><Text style={styles.codeDigit}>{d}</Text></View>)}
                </Row>
              </Row>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{order.branch.name}</Text>
            <Text style={type.small}>{order.meal.name} · {dayLabel(order.delivery_date)}</Text>
            <Divider dashed />
            {order.items.map((i, k) => (
              <View key={k} style={{ marginBottom: space(2) }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={[type.body, { flex: 1 }]}>{i.quantity} × {i.name}</Text>
                  <Text style={type.body}>{money(i.line_total)}</Text>
                </Row>
                {order.can_rate ? (
                  <Row style={{ gap: 2, marginTop: 4 }} accessibilityLabel={`Rate ${i.name}`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Pressable key={n} onPress={() => rate(i.dish_id, n)} hitSlop={6} accessibilityRole="radio" accessibilityState={{ checked: stars[i.dish_id] === n }} accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}>
                        <Bump value={n <= (stars[i.dish_id] || 0)} amount={1.35}><Text style={{ fontSize: 24, color: n <= (stars[i.dish_id] || 0) ? colors.emerald : colors.line }}>★</Text></Bump>
                      </Pressable>
                    ))}
                    {!stars[i.dish_id] ? <Text style={[type.small, { marginLeft: 6 }]}>How was it?</Text> : <Text style={[type.small, { marginLeft: 6, color: colors.emerald }]}>Thanks!</Text>}
                  </Row>
                ) : null}
              </View>
            ))}
            <Divider dashed />
            <Row style={{ justifyContent: 'space-between' }}><Text style={styles.cardTitle}>Total</Text><Text style={styles.cardTitle}>{money(order.total)}</Text></Row>
            {order.wallet_used ? <Row style={{ justifyContent: 'space-between', marginTop: space(1) }}><Text style={type.small}>Paid from wallet</Text><Text style={type.small}>{money(order.wallet_used)}</Text></Row> : null}
            {order.online_paid ? <Row style={{ justifyContent: 'space-between', marginTop: space(1) }}><Text style={type.small}>Paid online</Text><Text style={type.small}>{money(order.online_paid)}</Text></Row> : null}
            {order.amount_due && order.payment_status === 'pending' ? (
              <Row style={{ justifyContent: 'space-between', marginTop: space(1) }}><Text style={type.small}>Pay at the door</Text><Text style={[type.small, { color: colors.ink, fontWeight: '800' }]}>{money(order.amount_due)}</Text></Row>
            ) : null}
            <View style={{ marginTop: space(3) }}>
              <Pill tone={order.payment_status === 'paid' ? 'ok' : order.payment_status === 'refunded' ? 'neutral' : 'warn'}>
                {order.payment_status === 'paid' ? 'Paid' : order.payment_status === 'refunded' ? 'Refunded to wallet' : 'Payment due on delivery'}
              </Pill>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Delivery at {order.address?.label}</Text>
            <Text style={type.small}>{order.address?.text}</Text>
          </View>

          {order.branch.phone ? <Button kind="plain" title={`Call ${order.branch.name}`} onPress={() => Linking.openURL(`tel:${order.branch.phone.replace(/\s/g, '')}`)} /> : null}
          {order.can_cancel ? <Button kind="danger" title="Cancel order" onPress={cancel} loading={cancelling} /> : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: space(4), paddingTop: space(2), paddingBottom: space(6), gap: space(1) },
  back: { color: '#fff', fontSize: 32, lineHeight: 34, fontWeight: '400' },
  headerSmall: { color: 'rgba(255,255,255,0.85)', fontSize: 13.5, fontWeight: '600' },
  headline: { color: '#fff', fontSize: 26, lineHeight: 32, fontWeight: '800', marginTop: space(3) },
  slotPill: { alignSelf: 'flex-start', marginTop: space(3), paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.18)' },
  slotText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  steps: { flexDirection: 'row', gap: 6, marginTop: space(5) },
  stepBar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' },
  card: { padding: space(4), borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  tick: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.ok, alignItems: 'center', justifyContent: 'center' },
  codeBox: { width: 36, height: 44, borderRadius: 8, backgroundColor: colors.okTint, alignItems: 'center', justifyContent: 'center' },
  codeDigit: { fontSize: 22, fontWeight: '900', color: colors.okDark },
});
