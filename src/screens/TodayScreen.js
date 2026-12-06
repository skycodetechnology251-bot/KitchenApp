import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { addDays, isoDate, money, timeLeft } from '../format';
import { useAuth, useBasket, usePlace } from '../state';
import { colors, mealColor, radius, shadow, space, type } from '../theme';
import { AddButton, Button, Chip, DishImage, Empty, ErrorNote, FoodMark, OfferRibbon, Pill, RatingPill, Row, SearchBar, SectionTitle } from '../ui';
import { Bump, FadeIn, Pressy, Pulse, SlideUp } from '../motion';

const FILTERS = [
  { key: 'veg', label: 'Pure Veg', test: (i) => i.dish.food_type === 'veg' },
  { key: 'rated', label: 'Rating 4.0+', test: (i) => (i.dish.rating ?? 0) >= 4 },
  { key: 'offers', label: 'Offers', test: (i) => !!i.was_price },
  { key: 'protein', label: 'High protein', test: (i) => (i.dish.nutrition.protein_g || 0) >= 20 },
  { key: 'light', label: 'Under 450 kcal', test: (i) => i.dish.nutrition.calories && i.dish.nutrition.calories < 450 },
];

/** Home: location, search, meals of the day, and the dishes for the meal that is open now. */
export default function TodayScreen({ navigation }) {
  const { customer, isGuest, refresh: refreshMe } = useAuth();
  const { place } = usePlace();
  const { setQty, qtyOf, count, subtotal, basket } = useBasket();
  const [menu, setMenu] = useState(null);
  const [active, setActive] = useState(null);
  const [mealId, setMealId] = useState(null);
  const [filters, setFilters] = useState([]);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      if (place?.branch) {
        // After the last cut-off of the day, show tomorrow so there is always something to order.
        let m = await api.menu(place.branch.id, isoDate());
        if (m.meals.every((x) => !x.meal.is_open)) m = await api.menu(place.branch.id, isoDate(addDays(new Date(), 1)));
        setMenu(m);
      }
      if (!isGuest) {
        refreshMe().catch(() => {});
        const orders = await api.orders();
        setActive(orders.find((o) => !['delivered', 'cancelled'].includes(o.status)) || null);
      } else {
        setActive(null);
      }
    } catch (e) {
      setError(e.message);
    }
  }, [place?.branch?.id, isGuest, refreshMe]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const meals = menu?.meals || [];
  const current = useMemo(() => meals.find((m) => m.meal.id === mealId)
    || meals.find((m) => m.meal.is_open && m.items.length) || meals[0], [meals, mealId]);

  const items = (current?.items || []).filter((i) => filters.every((k) => FILTERS.find((f) => f.key === k).test(i)));
  const ctx = current && place ? { branchId: place.branch.id, mealId: current.meal.id, mealName: current.meal.name, mealSlug: current.meal.slug, date: menu.date } : null;
  const isTomorrow = menu && menu.date !== isoDate();
  const left = current ? timeLeft(current.meal.cutoff_at) : null;
  const toggle = (k) => setFilters((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k]));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top']}>
      <ScrollView
        stickyHeaderIndices={[1]}
        contentContainerStyle={{ paddingBottom: active || count ? 120 : space(8) }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.chilli} />}
      >
        {/* Location header */}
        <View style={styles.header}>
          <Pressable style={{ flex: 1 }} onPress={() => navigation.navigate('Place')} accessibilityRole="button"
            accessibilityLabel={place ? `Delivering to ${place.label}. Change location` : 'Set delivery location'}>
            <Row style={{ gap: 6 }}>
              <PinIcon />
              <Text style={styles.placeLabel} numberOfLines={1}>{place ? place.label : 'Set location'}</Text>
              <Text style={styles.caret}>⌄</Text>
            </Row>
            <Text style={styles.placeSub} numberOfLines={1}>{place ? `${place.text || ''}${place.text ? ' · ' : ''}${place.branch.name}` : 'Find the kitchen that delivers to you'}</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate(isGuest ? 'Login' : 'Account')} accessibilityRole="button" accessibilityLabel="Account" style={styles.avatar}>
            <Text style={styles.avatarText}>{(customer?.name || 'G')[0].toUpperCase()}</Text>
          </Pressable>
        </View>

        {/* Sticky search */}
        <View style={styles.searchWrap}>
          <SearchBar placeholder={'Search “curd rice” or “dosa”'} onPress={() => navigation.navigate('Menu', { focusSearch: Date.now() })} />
        </View>

        <ErrorNote message={error} onRetry={load} />

        {!place ? (
          <Empty title="Where should we deliver?" body="Share your location or pick a saved address to see today’s menu from your nearest kitchen."
            action={<Button title="Set delivery location" onPress={() => navigation.navigate('Place')} />} />
        ) : (
          <>
            {/* Promo banner */}
            <View style={styles.banner}>
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerKicker}>{isTomorrow ? 'TOMORROW’S MENU IS OUT' : 'COOKED FRESH TODAY'}</Text>
                <Text style={styles.bannerTitle}>Home-style meals from {place.branch.name.replace(' kitchen', '')}</Text>
                {!isGuest && customer ? <Text style={styles.bannerSub}>Wallet balance {money(customer.wallet_balance)}</Text> : null}
              </View>
              <View style={styles.bannerPlate}><View style={styles.bannerPlateIn} /></View>
            </View>

            <SectionTitle style={{ marginHorizontal: space(4) }}>{isTomorrow ? 'Pick a meal for tomorrow' : 'What’s cooking today'}</SectionTitle>

            {/* Meal circles */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space(4), gap: space(4) }}>
              {meals.map(({ meal, items: mi }) => {
                const on = current?.meal.id === meal.id;
                const first = mi[0]?.dish;
                return (
                  <Pressable key={meal.id} onPress={() => setMealId(meal.id)} style={styles.mealItem} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                    <Bump value={on} amount={on ? 1.08 : 1}><View style={[styles.mealRing, { borderColor: on ? mealColor(meal.slug) : 'transparent' }]}>
                      <DishImage uri={first?.photo_url} name={first?.name || meal.name} style={styles.mealCircle} />
                    </View></Bump>
                    <Text style={[styles.mealName, on && { color: colors.ink, fontWeight: '800' }]}>{meal.name}</Text>
                    <Text style={[styles.mealTime, !meal.is_open && { color: colors.faint }]}>{meal.is_open ? `till ${meal.cutoff_label}` : 'Closed'}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space(4), gap: space(2), paddingVertical: space(4) }}>
              {FILTERS.map((f) => (
                <Chip key={f.key} label={f.label} on={filters.includes(f.key)} onPress={() => toggle(f.key)}
                  left={f.key === 'veg' ? <FoodMark type="veg" size={12} /> : null} />
              ))}
            </ScrollView>

            {/* Meal plan nudge */}
            <Pressy onPress={() => (isGuest ? navigation.navigate('Login', { reason: 'Log in to start a meal plan.' }) : navigation.navigate('Plans'))} accessibilityRole="button" style={styles.planCard}>
              <View style={styles.planIcon}><Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>↻</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: colors.ink, fontSize: 15 }}>Lunch sorted, every weekday</Text>
                <Text style={type.small}>Start a meal plan — we order for you each day.</Text>
              </View>
              <Text style={{ color: colors.faint, fontSize: 20 }}>›</Text>
            </Pressy>

            {current ? (
              <SectionTitle style={{ marginHorizontal: space(4), marginTop: 0 }}>
                {`${items.length} ${current.meal.name} dishes${current.meal.is_open && left ? ` · order in ${left}` : ''}`}
              </SectionTitle>
            ) : null}

            {/* Dish cards */}
            <View style={{ paddingHorizontal: space(4), gap: space(5) }}>
              {items.length === 0 ? <Text style={[type.small, { textAlign: 'center', paddingVertical: space(6) }]}>Nothing matches those filters — loosen one and the menu comes back.</Text> : null}
              {items.map((item, i) => (
                <FadeIn key={`${current.meal.id}-${item.menu_item_id}`} index={i}><DishCard item={item} closed={!current.meal.is_open} slot={current.meal.slot_label}
                  qty={qtyOf(ctx, item.menu_item_id)}
                  onOpen={() => navigation.navigate('Dish', { item, ctx, closed: !current.meal.is_open })}
                  onQty={(q) => setQty(ctx, { menuItemId: item.menu_item_id, name: item.dish.name, price: item.price, slug: item.dish.slug, foodType: item.dish.food_type, portionsLeft: item.portions_left }, q)} /></FadeIn>
              ))}
              {current?.items.length ? (
                <Button kind="plain" title={`See the full ${place.branch.name} menu`} right="›" onPress={() => navigation.navigate('Menu', { mealId: current.meal.id, date: menu.date })} />
              ) : null}
            </View>
          </>
        )}
      </ScrollView>

      {/* Floating cart / live-order bar */}
      {count ? (
        <SlideUp key="cart" style={styles.floatWrap}>
          <Pressy onPress={() => navigation.navigate('Basket')} style={[styles.float, { backgroundColor: colors.chilli }]} accessibilityRole="button">
            <View>
              <Text style={styles.floatSmall}>{count} {count === 1 ? 'item' : 'items'} added · {basket.mealName}</Text>
              <Bump value={subtotal} amount={1.08} style={{ alignSelf: 'flex-start' }}><Text style={styles.floatBig}>{money(subtotal)}</Text></Bump>
            </View>
            <Text style={styles.floatBig}>View cart ›</Text>
          </Pressy>
        </SlideUp>
      ) : active ? (
        <SlideUp key="live" style={styles.floatWrap}>
        <Pressy onPress={() => navigation.navigate('Order', { id: active.id })} style={[styles.float, { backgroundColor: colors.okDark }]} accessibilityRole="button">
          <Pulse style={styles.liveDot} />
          <View style={{ flex: 1 }}>
            <Text style={styles.floatBig} numberOfLines={1}>{active.meal.name} · {active.status_label}</Text>
            <Text style={styles.floatSmall}>{active.meal.slot_label}{active.delivery_code ? ` · Code ${active.delivery_code}` : ''}</Text>
          </View>
          <Text style={styles.floatBig}>Track ›</Text>
        </Pressy>
        </SlideUp>
      ) : null}
    </SafeAreaView>
  );
}

/**
 * Scan order: 1) the photo, 2) bold name + green rating, 3) muted practical details.
 * Offers wear the blue→gold ribbon so they never compete with the red ADD.
 */
function DishCard({ item, qty, onQty, onOpen, closed, slot }) {
  const d = item.dish;
  const off = item.was_price ? Math.round(item.was_price - item.price) : 0;
  return (
    <Pressy scaleTo={0.98} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${d.name}, ${money(item.price)}`} style={[styles.card, (item.sold_out || closed) && { opacity: 0.7 }]}>
      <View>
        <DishImage uri={d.photo_url} name={d.name} style={styles.cardImg} />
        <View style={styles.imgShade} />
        {off ? <OfferRibbon amount={off} style={styles.ribbon} />
          : item.sold_out ? <Text style={styles.imgOffer}>All gone for today</Text>
          : item.portions_left <= 5 ? <Text style={styles.imgOffer}>Only {item.portions_left} left — hurry!</Text> : null}
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardRow}>
          <View style={[styles.cardRow, { flex: 1, gap: 6 }]}>
            <FoodMark type={d.food_type} size={14} />
            <Text style={styles.cardName} numberOfLines={1}>{d.name}</Text>
          </View>
          <RatingPill dish={d} />
        </View>
        <View style={[styles.cardRow, { marginTop: 4 }]}>
          <Text style={[type.small, { flex: 1 }]} numberOfLines={1}>{d.nutrition.calories ? `${d.nutrition.calories} kcal` : d.food_type_label}{d.nutrition.protein_g >= 20 ? ' · High protein' : ''}</Text>
          <Text style={styles.cardPrice}>{item.was_price ? <Text style={styles.was}>{money(item.was_price)} </Text> : null}{money(item.price)}</Text>
        </View>
        <View style={styles.cardFoot}>
          <Text style={[type.small, { flex: 1 }]} numberOfLines={1}>🛵  {closed ? 'Orders closed' : slot}</Text>
          {!item.sold_out ? <AddButton value={qty} onChange={onQty} max={item.portions_left} label={d.name} disabled={closed} /> : null}
        </View>
      </View>
    </Pressy>
  );
}

function PinIcon() {
  return (
    <View style={{ width: 16, height: 20, alignItems: 'center' }} accessibilityElementsHidden>
      <View style={{ width: 15, height: 15, borderRadius: 8, borderBottomRightRadius: 0, backgroundColor: colors.chilli, transform: [{ rotate: '45deg' }], alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: '#fff' }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingHorizontal: space(4), paddingTop: space(2), paddingBottom: space(3) },
  placeLabel: { fontSize: 18, fontWeight: '800', color: colors.ink, flexShrink: 1 },
  caret: { fontSize: 16, color: colors.ink, marginTop: -6 },
  placeSub: { fontSize: 13, color: colors.muted, marginTop: 2, marginLeft: 22 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E9EEF9', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '800', fontSize: 17, color: '#3E4A9E' },
  searchWrap: { paddingHorizontal: space(4), paddingVertical: space(2), backgroundColor: colors.surface },
  banner: { margin: space(4), marginBottom: 0, padding: space(5), borderRadius: radius.xl, backgroundColor: colors.chilli, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  bannerKicker: { color: '#FFD9D5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  bannerTitle: { color: '#fff', fontSize: 22, lineHeight: 27, fontWeight: '800', marginTop: 6 },
  bannerSub: { color: '#FFE7E4', fontSize: 13, marginTop: 8, fontWeight: '600' },
  bannerPlate: { width: 92, height: 92, borderRadius: 46, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', marginRight: -30 },
  bannerPlateIn: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#fff', borderWidth: 6, borderColor: '#F7B9B3' },
  mealItem: { alignItems: 'center', width: 80 },
  mealRing: { padding: 3, borderRadius: 44, borderWidth: 2.5 },
  mealCircle: { width: 70, height: 70, borderRadius: 35 },
  mealName: { marginTop: 6, fontSize: 14, fontWeight: '600', color: colors.muted },
  mealTime: { fontSize: 11.5, color: colors.ok, fontWeight: '600', marginTop: 1 },
  card: { borderRadius: radius.xl, backgroundColor: colors.surface, padding: space(2.5), ...shadow },
  cardImg: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg },
  imgShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 56, backgroundColor: 'rgba(0,0,0,0.2)', borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  ribbon: { position: 'absolute', left: 0, bottom: 12 },
  planCard: { flexDirection: 'row', alignItems: 'center', gap: space(3), marginHorizontal: space(4), marginBottom: space(4), padding: space(3), borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow },
  planIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.offerBlue, alignItems: 'center', justifyContent: 'center', borderRightWidth: 8, borderRightColor: colors.offerGold },
  imgMark: { position: 'absolute', top: 12, left: 12 },
  imgOffer: { position: 'absolute', left: 12, bottom: 12, color: '#fff', fontWeight: '800', fontSize: 14 },
  cardBody: { paddingHorizontal: space(1.5), paddingTop: space(3), paddingBottom: space(1) },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  cardName: { fontSize: 17, fontWeight: '800', color: colors.ink, letterSpacing: -0.3, flexShrink: 1 },
  cardPrice: { fontSize: 15, fontWeight: '700', color: colors.ink },
  was: { color: colors.faint, fontWeight: '400', textDecorationLine: 'line-through' },
  cardFoot: { flexDirection: 'row', alignItems: 'center', gap: space(3), marginTop: space(3), paddingTop: space(3), borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: colors.line },
  floatWrap: { position: 'absolute', left: space(4), right: space(4), bottom: space(3) },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#7CF0A0' },
  float: { minHeight: 60, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space(4), gap: space(3), ...shadow },
  floatSmall: { color: 'rgba(255,255,255,0.88)', fontSize: 12.5, fontWeight: '600' },
  floatBig: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
