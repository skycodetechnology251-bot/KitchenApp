import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { api } from '../api';
import { dayLabel, money } from '../format';
import { useAuth, useBasket, usePlace } from '../state';
import { colors, mealColor, shadow } from '../theme';
import { BottomBar, Button, Divider, Empty, ErrorNote, FoodMark, Row, Screen, Stepper, cx } from '../ui';
import { payOnline } from '../payments';

import { Bump, FadeIn, Pressy } from '../motion';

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

  const SECTION = 'rounded-lg bg-white p-4';
  const radio = (on) => cx('h-5 w-5 rounded-full', on ? 'border-[6px] border-zred' : 'border-2 border-faint');
  const blocked = !quote || !addressId || placing || !!customer?.needs_phone;

  return (
    <View className="flex-1 bg-canvas">
      <Screen edges={[]} contentClassName="gap-4">
        {/* Meal + slot strip */}
        <FadeIn>
          <View className="flex-row items-center gap-3 rounded-lg bg-white p-4" style={shadow}>
            <View className="h-3 w-3 rounded-full" style={{ backgroundColor: mealColor(basket.mealSlug) }} />
            <View className="flex-1">
              <Text className="text-[17px] font-extrabold text-ink">{basket.mealName} · {dayLabel(basket.date)}</Text>
              <Text className="text-small text-slate">🛵 {place?.branch?.name}{quote?.slot_label ? ` · Delivery ${quote.slot_label}` : ''}</Text>
            </View>
          </View>
        </FadeIn>

        {/* Items */}
        <View className={SECTION} style={shadow}>
          {lines.map((l, li) => (
            <FadeIn key={l.menuItemId} index={li}>
              <View className="flex-row items-center gap-3 py-2">
                <FoodMark type={l.foodType} size={13} />
                <View className="flex-1">
                  <Text className="text-[15px] font-bold text-ink" numberOfLines={2}>{l.name}</Text>
                  <Text className="text-small text-slate">{money(l.price)}</Text>
                </View>
                <Stepper value={l.qty} max={l.portionsLeft} label={l.name} onChange={(q) => setQty(ctxOf, l, q)} />
                <Bump value={l.qty} amount={1.12}><Text className="w-[58px] text-right text-[15px] font-semibold text-ink">{money(l.price * l.qty)}</Text></Bump>
              </View>
            </FadeIn>
          ))}
          <Divider dashed />
          <Pressable onPress={() => navigation.navigate('Tabs', { screen: 'Menu', params: { mealId: basket.mealId, date: basket.date } })} className="py-2">
            <Text className="text-[14.5px] font-extrabold text-zred">+ Add more items</Text>
          </Pressable>
          <TextInput value={note} onChangeText={setNote} placeholder="Add a cooking request (less spicy, no onion…)" placeholderTextColor={colors.faint}
            className="mt-2 min-h-[48px] rounded-md bg-sunk p-3 text-sm text-ink" style={{ textAlignVertical: 'top' }} maxLength={300} multiline />
        </View>

        {isGuest ? (
          <View className={cx(SECTION, 'gap-3')} style={shadow}>
            <Text className="text-h2 text-ink">Log in to place your order</Text>
            <Text className="text-small text-slate">Your cart is saved. Log in with your mobile number to pick an address and pay.</Text>
            <Button title="Log in" onPress={() => navigation.navigate('Login', { reason: 'Log in to place your order.' })} />
          </View>
        ) : (
          <>
            {customer?.needs_phone ? (
              <Pressy onPress={() => navigation.navigate('Profile')} className="flex-row items-center gap-3 rounded-lg bg-zred-tint p-4" accessibilityRole="button">
                <View className="flex-1">
                  <Text className="text-[15px] font-bold text-ink">Add your mobile number</Text>
                  <Text className="text-small text-slate">The rider needs it. Takes a few seconds.</Text>
                </View>
                <Text className="text-[14.5px] font-extrabold text-zred">Add ›</Text>
              </Pressy>
            ) : null}

            {/* Wallet */}
            <View className={cx(SECTION, 'flex-row items-center gap-3')} style={shadow}>
              <View className="h-9 w-9 items-center justify-center rounded-[10px] bg-emerald-tint"><Text className="font-black text-emerald">₹</Text></View>
              <View className="flex-1">
                <Text className="text-[15px] font-bold text-ink">Use wallet balance</Text>
                <Text className="text-small text-slate">Balance {money(quote?.wallet_balance ?? 0)}{quote?.wallet_used ? ` · using ${money(quote.wallet_used)}` : ''}</Text>
              </View>
              <Switch value={useWallet} onValueChange={setUseWallet} trackColor={{ true: colors.ok }} accessibilityLabel="Pay from wallet" />
            </View>

            {/* Bill */}
            <View className={SECTION} style={shadow}>
              <Text className="text-base font-extrabold text-ink">Bill details</Text>
              <Line label="Item total" value={money(quote?.subtotal ?? subtotal)} />
              <Line label="Delivery fee" value={quote?.delivery_fee ? money(quote.delivery_fee) : 'FREE'} good={!quote?.delivery_fee} />
              {quote?.wallet_used ? <Line label="Paid from wallet" value={`− ${money(quote.wallet_used)}`} good /> : null}
              <Divider dashed />
              <Row className="justify-between">
                <Text className="text-base font-extrabold text-ink">To pay</Text>
                <Bump value={toPay} amount={1.1}><Text className="text-lg font-extrabold text-ink">{money(toPay)}</Text></Bump>
              </Row>
            </View>

            {/* How to pay what's left */}
            {quote?.amount_due ? (
              <View className={cx(SECTION, 'gap-2')} style={shadow}>
                <Text className="text-base font-extrabold text-ink">How would you like to pay?</Text>
                {[['online', pays.online, 'Pay online', 'UPI, cards or netbanking — secure checkout by Razorpay'], ['cod', pays.cod, 'Pay on delivery', 'Cash or UPI to the rider at your door']]
                  .filter(([, ok]) => ok).map(([k, , title, sub]) => (
                    <Pressy key={k} scaleTo={0.98} onPress={() => setPay(k)} accessibilityRole="radio" accessibilityState={{ checked: method === k }}
                      className={cx('flex-row items-center gap-3 rounded-md p-3', method === k ? 'border-2 border-zred bg-zred-tint' : 'border border-line')}>
                      <Bump value={method === k} amount={1.25}><View className={radio(method === k)} /></Bump>
                      <View className="flex-1"><Text className="text-[15px] font-bold text-ink">{title}</Text><Text className="text-small text-slate">{sub}</Text></View>
                    </Pressy>
                  ))}
              </View>
            ) : quote ? <Text className="px-1 text-small font-bold text-emerald">All paid from your wallet — nothing to pay at the door.</Text> : null}

            {/* Address */}
            <View className={SECTION} style={shadow}>
              <Row className="justify-between">
                <Text className="text-base font-extrabold text-ink">{chosen ? `Delivery at ${chosen.label}` : 'Choose a delivery address'}</Text>
                {served.length > 1 ? <Pressable onPress={() => setPicking(!picking)} hitSlop={10}><Text className="text-[14.5px] font-extrabold text-zred">{picking ? 'Done' : 'Change'}</Text></Pressable> : null}
              </Row>
              {chosen && !picking ? <Text className="mt-1 text-small text-slate" numberOfLines={2}>{chosen.text}</Text> : null}
              {(picking || !chosen) ? served.map((a) => {
                const on = a.id === addressId;
                return (
                  <Pressable key={a.id} onPress={() => { setAddressId(a.id); setPicking(false); }} accessibilityRole="radio" accessibilityState={{ checked: on }}
                    className="mt-2 flex-row items-center gap-3 border-t border-line py-3">
                    <View className={radio(on)} />
                    <View className="flex-1"><Text className="text-[15px] font-bold text-ink">{a.label}</Text><Text className="text-small text-slate" numberOfLines={2}>{a.text}</Text></View>
                  </Pressable>
                );
              }) : null}
              {others.length ? <Text className="mt-2 text-small text-slate">{others.map((a) => a.label).join(', ')}: served by another kitchen.</Text> : null}
              <Pressable onPress={() => navigation.navigate('AddressForm')} className="py-2"><Text className="text-[14.5px] font-extrabold text-zred">+ Add new address</Text></Pressable>
            </View>
          </>
        )}
        <ErrorNote message={error} />
      </Screen>

      {!isGuest ? (
        <BottomBar>
          <Pressy onPress={placeOrder} disabled={blocked} accessibilityRole="button" accessibilityLabel={`Place order, ${money(quote?.total ?? subtotal)}`}
            className={cx('min-h-[56px] flex-row items-center justify-between rounded-md bg-zred px-4', (!quote || !addressId || customer?.needs_phone) && 'opacity-50')}>
            <View>
              <Text className="text-[17px] font-extrabold text-white">{money(quote?.total ?? subtotal)}</Text>
              <Text className="text-[10.5px] font-bold tracking-widest text-white/80">TOTAL</Text>
            </View>
            <Text className="text-[17px] font-extrabold text-white">{placing ? (method === 'online' ? 'Opening payment…' : 'Placing…') : quote?.amount_due > 0 && method === 'online' ? `Pay ${money(quote.amount_due)} ›` : 'Place Order ›'}</Text>
          </Pressy>
          {!addressId ? <Text className="mt-2 text-center text-small text-slate">Add an address the kitchen delivers to.</Text> : null}
        </BottomBar>
      ) : null}
    </View>
  );
}

function Line({ label, value, good }) {
  return (
    <Row className="mt-2 justify-between">
      <Text className="text-body text-ink">{label}</Text>
      <Text className={cx('text-body', good ? 'font-semibold text-emerald' : 'text-ink')}>{value}</Text>
    </Row>
  );
}
