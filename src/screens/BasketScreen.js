import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { api } from '../api';
import { dayLabel, money } from '../format';
import { useAuth, useBasket, usePlace } from '../state';
import { colors, mealColor, radius, shadow, space, type } from '../theme';
import { BottomBar, Button, Divider, Empty, ErrorNote, FoodMark, Row, Screen, Stepper } from '../ui';
import { payOnline } from '../payments';

import { Bump, FadeIn } from '../motion';

/** Cart: items, cooking note, wallet, bill details, address, and a big Place order button. */
export default function BasketScreen({ navigation }) {
  const { isGuest, refresh, customer } = useAuth();
  const { place } = usePlace();
  const { basket, lines, count, subtotal, setQty, clear } = useBasket();
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState(place?.addressId || null);
  const [picking, setPicking] = useState(false);
  const [useWallet, setUseWallet] = useState(true);
  const [pay, setPay] = useState('cod');
  const [note, setNote] = useState('');
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState(null);
  const [placing, setPlacing] = useState(false);

  const payload = useCallback(() => ({
    branch_id: basket.branchId,
    meal_id: basket.mealId,
    date: basket.date,
    address_id: addressId,
    use_wallet: useWallet,
    items: lines.map((l) => ({ menu_item_id: l.menuItemId, quantity: l.qty })),
  }), [basket, addressId, useWallet, lines]);

  // Saved addresses: only those served by this cart's kitchen can be used.
  useEffect(() => {
    if (isGuest) return;
    const unsub = navigation.addListener('focus', () => {
      api.addresses().then((list) => {
        setAddresses(list);
        setAddressId((cur) => {
          const ok = (id) => list.some((a) => a.id === id && a.branch?.id === basket.branchId);
          if (cur && ok(cur)) return cur;
          return list.find((a) => a.branch?.id === basket.branchId)?.id || null;
        });
      }).catch(() => {});
    });
    return unsub;
  }, [navigation, isGuest, basket.branchId]);

  // Ask the server for the real price whenever the cart changes.
  useEffect(() => {
    if (isGuest || !count) { setQuote(null); return; }
    let live = true;
    const t = setTimeout(() => {
      api.quote(payload())
        .then((q) => { if (live) { setQuote(q); setError(null); } })
        .catch((e) => { if (live) { setQuote(null); setError(e.message); } });
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [isGuest, count, payload]);

  if (!count) {
    return (
      <Screen edges={[]}>
        <Empty title="Your cart is feeling a little light" body="Good food is always cooking! Add a dish or two and it lands here." action={<Button title="See what’s cooking" onPress={() => navigation.navigate('Tabs', { screen: 'Menu' })} />} />
      </Screen>
    );
  }

  const pays = quote?.payments || { online: false, cod: true };
  const method = pay === 'online' && pays.online ? 'online' : (pays.cod ? 'cod' : 'online');

  const placeOrder = async () => {
    setError(null);
    setPlacing(true);
    try {
      const r = await api.checkoutRaw({ ...payload(), note: note || undefined, pay: quote?.amount_due > 0 ? method : 'cod' });
      if (r.payment_url) {
        const result = await payOnline(r.payment_url, r.payment);
        if (result.status === 'paid' && result.orderId) {
          clear();
          refresh().catch(() => {});
          navigation.replace('Order', { id: result.orderId, justPlaced: true });
        } else if (result.status === 'wallet') {
          refresh().catch(() => {});
          setError(result.message);
        } else {
          setError(result.status === 'pending' ? 'We’re still confirming your payment. Check Orders in a minute.' : 'Payment not finished — no money was taken. Try again, or choose pay on delivery.');
        }
        return;
      }
      clear();
      refresh().catch(() => {});
      navigation.replace('Order', { id: r.data.id, justPlaced: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setPlacing(false);
    }
  };

  const served = addresses.filter((a) => a.branch?.id === basket.branchId);
  const others = addresses.filter((a) => a.branch?.id !== basket.branchId);
  const chosen = served.find((a) => a.id === addressId);
  const ctxOf = { branchId: basket.branchId, mealId: basket.mealId, mealName: basket.mealName, mealSlug: basket.mealSlug, date: basket.date };
  const toPay = quote ? quote.amount_due : subtotal;

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Screen edges={[]} contentStyle={{ gap: space(4) }}>
        {/* Meal + slot strip */}
        <View style={styles.slot}>
          <View style={[styles.slotDot, { backgroundColor: mealColor(basket.mealSlug) }]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.slotTitle}>{basket.mealName} · {dayLabel(basket.date)}</Text>
            <Text style={type.small}>{place?.branch?.name}{quote?.slot_label ? ` · Delivery ${quote.slot_label}` : ''}</Text>
          </View>
        </View>

        {/* Items */}
        <View style={styles.section}>
          {lines.map((l, li) => (
            <FadeIn key={l.menuItemId} index={li}><View style={styles.line}>
              <FoodMark type={l.foodType} size={13} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName} numberOfLines={2}>{l.name}</Text>
                <Text style={type.small}>{money(l.price)}</Text>
              </View>
              <Stepper value={l.qty} max={l.portionsLeft} label={l.name} onChange={(q) => setQty(ctxOf, l, q)} />
              <Bump value={l.qty} amount={1.12}><Text style={styles.lineTotal}>{money(l.price * l.qty)}</Text></Bump>
            </View></FadeIn>
          ))}
          <Divider dashed />
          <Pressable onPress={() => navigation.navigate('Tabs', { screen: 'Menu', params: { mealId: basket.mealId, date: basket.date } })} style={styles.linkRow}>
            <Text style={styles.link}>+ Add more items</Text>
          </Pressable>
          <TextInput value={note} onChangeText={setNote} placeholder="Add a cooking request (less spicy, no onion…)" placeholderTextColor={colors.faint}
            style={styles.note} maxLength={300} multiline />
        </View>

        {isGuest ? (
          <View style={[styles.section, { gap: space(3) }]}>
            <Text style={type.h2}>Log in to place your order</Text>
            <Text style={type.small}>Your cart is saved. Log in with your mobile number to pick an address and pay.</Text>
            <Button title="Log in" onPress={() => navigation.navigate('Login', { reason: 'Log in to place your order.' })} />
          </View>
        ) : (
          <>
            {customer?.needs_phone ? (
              <Pressable onPress={() => navigation.navigate('Profile')} style={[styles.section, styles.walletRow, { backgroundColor: colors.chilliTint }]} accessibilityRole="button">
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>Add your mobile number</Text>
                  <Text style={type.small}>The rider needs it. Takes a few seconds.</Text>
                </View>
                <Text style={styles.link}>Add ›</Text>
              </Pressable>
            ) : null}

            {/* Wallet */}
            <View style={[styles.section, styles.walletRow]}>
              <View style={styles.walletIcon}><Text style={{ color: colors.ok, fontWeight: '900' }}>₹</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>Use wallet balance</Text>
                <Text style={type.small}>Balance {money(quote?.wallet_balance ?? 0)}{quote?.wallet_used ? ` · using ${money(quote.wallet_used)}` : ''}</Text>
              </View>
              <Switch value={useWallet} onValueChange={setUseWallet} trackColor={{ true: colors.ok }} accessibilityLabel="Pay from wallet" />
            </View>

            {/* Bill */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Bill details</Text>
              <Line label="Item total" value={money(quote?.subtotal ?? subtotal)} />
              <Line label="Delivery fee" value={quote?.delivery_fee ? money(quote.delivery_fee) : 'FREE'} valueStyle={!quote?.delivery_fee ? { color: colors.ok } : null} />
              {quote?.wallet_used ? <Line label="Paid from wallet" value={`− ${money(quote.wallet_used)}`} valueStyle={{ color: colors.ok }} /> : null}
              <Divider dashed />
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={styles.toPayLabel}>To pay</Text>
                <Bump value={toPay} amount={1.1}><Text style={styles.toPay}>{money(toPay)}</Text></Bump>
              </Row>
            </View>

            {/* How to pay what's left */}
            {quote?.amount_due ? (
              <View style={[styles.section, { gap: space(2) }]}>
                <Text style={styles.sectionTitle}>How would you like to pay?</Text>
                {pays.online ? (
                  <Pressable onPress={() => setPay('online')} accessibilityRole="radio" accessibilityState={{ checked: method === 'online' }} style={[styles.payOpt, method === 'online' && styles.payOn]}>
                    <View style={[styles.radio, method === 'online' && styles.radioOn]} />
                    <View style={{ flex: 1 }}><Text style={styles.itemName}>Pay online</Text><Text style={type.small}>UPI, cards or netbanking — secure checkout by Razorpay</Text></View>
                  </Pressable>
                ) : null}
                {pays.cod ? (
                  <Pressable onPress={() => setPay('cod')} accessibilityRole="radio" accessibilityState={{ checked: method === 'cod' }} style={[styles.payOpt, method === 'cod' && styles.payOn]}>
                    <View style={[styles.radio, method === 'cod' && styles.radioOn]} />
                    <View style={{ flex: 1 }}><Text style={styles.itemName}>Pay on delivery</Text><Text style={type.small}>Cash or UPI to the rider at your door</Text></View>
                  </Pressable>
                ) : null}
              </View>
            ) : quote ? <Text style={[type.small, { color: colors.ok, fontWeight: '700', paddingHorizontal: space(1) }]}>All paid from your wallet — nothing to pay at the door.</Text> : null}

            {/* Address */}
            <View style={styles.section}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={styles.sectionTitle}>{chosen ? `Delivery at ${chosen.label}` : 'Choose a delivery address'}</Text>
                {served.length > 1 ? <Pressable onPress={() => setPicking(!picking)} hitSlop={10}><Text style={styles.link}>{picking ? 'Done' : 'Change'}</Text></Pressable> : null}
              </Row>
              {chosen && !picking ? <Text style={[type.small, { marginTop: 4 }]} numberOfLines={2}>{chosen.text}</Text> : null}
              {(picking || !chosen) ? served.map((a) => {
                const on = a.id === addressId;
                return (
                  <Pressable key={a.id} onPress={() => { setAddressId(a.id); setPicking(false); }} accessibilityRole="radio" accessibilityState={{ checked: on }} style={styles.addr}>
                    <View style={[styles.radio, on && styles.radioOn]} />
                    <View style={{ flex: 1 }}><Text style={styles.itemName}>{a.label}</Text><Text style={type.small} numberOfLines={2}>{a.text}</Text></View>
                  </Pressable>
                );
              }) : null}
              {others.length ? <Text style={[type.small, { marginTop: space(2) }]}>{others.map((a) => a.label).join(', ')}: served by another kitchen.</Text> : null}
              <Pressable onPress={() => navigation.navigate('AddressForm')} style={styles.linkRow}><Text style={styles.link}>+ Add new address</Text></Pressable>
            </View>
          </>
        )}
        <ErrorNote message={error} />
      </Screen>

      {!isGuest ? (
        <BottomBar>
          <Pressable onPress={placeOrder} disabled={!quote || !addressId || placing || !!customer?.needs_phone} accessibilityRole="button"
            accessibilityLabel={`Place order, ${money(quote?.total ?? subtotal)}`}
            style={({ pressed }) => [styles.place, (!quote || !addressId || customer?.needs_phone) && { opacity: 0.45 }, pressed && { opacity: 0.85 }]}>
            <View>
              <Text style={styles.placeBig}>{money(quote?.total ?? subtotal)}</Text>
              <Text style={styles.placeSmall}>TOTAL</Text>
            </View>
            <Text style={styles.placeBig}>{placing ? (method === 'online' ? 'Opening payment…' : 'Placing…') : quote?.amount_due > 0 && method === 'online' ? `Pay ${money(quote.amount_due)} ›` : 'Place Order ›'}</Text>
          </Pressable>
          {!addressId ? <Text style={[type.small, { textAlign: 'center', marginTop: space(2) }]}>Add an address the kitchen delivers to.</Text> : null}
        </BottomBar>
      ) : null}
    </View>
  );
}

function Line({ label, value, valueStyle }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: space(2) }}>
      <Text style={type.body}>{label}</Text>
      <Text style={[type.body, valueStyle]}>{value}</Text>
    </Row>
  );
}

const styles = StyleSheet.create({
  slot: { flexDirection: 'row', alignItems: 'center', gap: space(3), padding: space(4), borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow },
  slotDot: { width: 12, height: 12, borderRadius: 6 },
  slotTitle: { fontSize: 17, fontWeight: '800', color: colors.ink },
  section: { padding: space(4), borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  line: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(2) },
  itemName: { fontSize: 15, fontWeight: '700', color: colors.ink },
  lineTotal: { width: 58, textAlign: 'right', fontSize: 15, fontWeight: '600', color: colors.ink },
  linkRow: { paddingVertical: space(2) },
  link: { color: colors.chilli, fontWeight: '800', fontSize: 14.5 },
  note: { marginTop: space(2), minHeight: 48, borderRadius: radius.md, backgroundColor: colors.sunk, padding: space(3), fontSize: 14, color: colors.ink, textAlignVertical: 'top' },
  walletRow: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  walletIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.okTint, alignItems: 'center', justifyContent: 'center' },
  toPayLabel: { fontSize: 16, fontWeight: '800', color: colors.ink },
  toPay: { fontSize: 18, fontWeight: '800', color: colors.ink },
  addr: { flexDirection: 'row', gap: space(3), alignItems: 'center', paddingVertical: space(3), borderTopWidth: 1, borderTopColor: colors.line, marginTop: space(2) },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.faint },
  radioOn: { borderColor: colors.chilli, borderWidth: 6 },
  payOpt: { flexDirection: 'row', alignItems: 'center', gap: space(3), padding: space(3), borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  payOn: { borderColor: colors.chilli, borderWidth: 2, backgroundColor: colors.chilliTint },
  place: { minHeight: 56, borderRadius: radius.md, backgroundColor: colors.chilli, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space(4) },
  placeBig: { color: '#fff', fontSize: 17, fontWeight: '800' },
  placeSmall: { color: 'rgba(255,255,255,0.8)', fontSize: 10.5, fontWeight: '700', letterSpacing: 1 },
});
