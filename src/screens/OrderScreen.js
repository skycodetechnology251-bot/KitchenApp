import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api';
import { dayLabel, money } from '../format';
import { useAuth } from '../state';
import { colors, radius, shadow, space, type } from '../theme';
import { Button, Divider, ErrorNote, Loading, Pill, Row } from '../ui';

const HEADLINES = {
  placed: ['Order received', 'The kitchen will confirm it shortly'],
  confirmed: ['Order confirmed', 'It goes on the stove soon'],
  preparing: ['Your food is being prepared', 'Fresh, for your slot'],
  out_for_delivery: ['On the way', 'Keep your delivery code ready'],
  delivered: ['Delivered', 'Enjoy your meal'],
  cancelled: ['Order cancelled', 'Any wallet money has been returned'],
};

/** Live order status: big coloured header, progress, delivery code, then the details. */
export default function OrderScreen({ route, navigation }) {
  const { id, justPlaced } = route.params;
  const { refresh } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);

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
    Alert.alert('Cancel this order?', order.wallet_used ? `${money(order.wallet_used)} goes back to your wallet.` : 'The kitchen will not cook it.', [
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
  const headerBg = cancelled ? colors.bad : colors.okDark;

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
            <Text style={styles.headline}>{headline}</Text>
            <Text style={styles.headerSmall}>{sub}</Text>
            {!cancelled ? (
              <View style={styles.slotPill}>
                <Text style={styles.slotText}>{done ? 'Delivered' : `Arriving ${dayLabel(order.delivery_date)} · ${order.meal.slot_label}`}</Text>
              </View>
            ) : null}
            {!cancelled ? (
              <View style={styles.steps} accessibilityLabel={`Step ${stepIndex + 1} of ${order.steps.length}`}>
                {order.steps.map((s, i) => <View key={s.key} style={[styles.stepBar, i <= stepIndex && { backgroundColor: '#fff' }]} />)}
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
              <Row key={k} style={{ justifyContent: 'space-between', marginBottom: space(2) }}>
                <Text style={[type.body, { flex: 1 }]}>{i.quantity} × {i.name}</Text>
                <Text style={type.body}>{money(i.line_total)}</Text>
              </Row>
            ))}
            <Divider dashed />
            <Row style={{ justifyContent: 'space-between' }}><Text style={styles.cardTitle}>Total</Text><Text style={styles.cardTitle}>{money(order.total)}</Text></Row>
            {order.wallet_used ? <Row style={{ justifyContent: 'space-between', marginTop: space(1) }}><Text style={type.small}>Paid from wallet</Text><Text style={type.small}>{money(order.wallet_used)}</Text></Row> : null}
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
