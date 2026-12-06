import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { addDays, dayLabel, isoDate, money, shortDay, timeLeft } from '../format';
import { useBasket, usePlace } from '../state';
import { colors, mealColor, radius, shadow, space, type } from '../theme';
import { FadeIn, Bump } from '../motion';
import { AddButton, Button, Chip, DishImage, Empty, ErrorNote, FoodMark, Loading, OfferRibbon, Pill, RatingPill, Row } from '../ui';

const DAYS_AHEAD = 7;

/** The kitchen's full menu, laid out like a restaurant page. */
export default function MenuScreen({ navigation, route }) {
  const { place } = usePlace();
  const { count, subtotal, basket, setQty, qtyOf } = useBasket();
  const [date, setDate] = useState(route.params?.date || isoDate());
  const [mealId, setMealId] = useState(route.params?.mealId || null);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [veg, setVeg] = useState(false);
  const [nonVeg, setNonVeg] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    if (route.params?.date) setDate(route.params.date);
    if (route.params?.mealId) setMealId(route.params.mealId);
  }, [route.params?.date, route.params?.mealId]);

  useEffect(() => {
    if (route.params?.focusSearch) setTimeout(() => searchRef.current?.focus(), 300);
  }, [route.params?.focusSearch]);

  const load = useCallback(async () => {
    if (!place?.branch) return;
    setLoading(true);
    setError(null);
    try {
      setData(await api.menu(place.branch.id, date));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [place?.branch?.id, date]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const meals = data?.meals || [];
  const current = useMemo(() => meals.find((m) => m.meal.id === mealId)
    || meals.find((m) => m.meal.is_open && m.items.length) || meals[0], [meals, mealId]);
  const days = useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, i) => isoDate(addDays(new Date(), i))), []);

  if (!place?.branch) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <Empty title="Where are you?" body="Set a delivery location to see the menu from your nearest kitchen."
          action={<Button title="Set location" onPress={() => navigation.navigate('Place')} />} />
      </SafeAreaView>
    );
  }

  const ctx = current ? { branchId: place.branch.id, mealId: current.meal.id, mealName: current.meal.name, mealSlug: current.meal.slug, date } : null;
  const q = query.trim().toLowerCase();
  const items = (current?.items || []).filter((i) =>
    (!veg || i.dish.food_type === 'veg') && (!nonVeg || i.dish.food_type !== 'veg')
    && (!q || i.dish.name.toLowerCase().includes(q) || (i.dish.description || '').toLowerCase().includes(q)));
  const left = current ? timeLeft(current.meal.cutoff_at) : null;
  const closed = current && !current.meal.is_open;

  const header = (
    <View>
      {/* Kitchen info card */}
      <View style={styles.info}>
        <Text style={styles.kitchen}>{place.branch.name}</Text>
        <Text style={type.small}>Home-style South Indian · Cooked fresh for each meal</Text>
        <View style={styles.infoRow}>
          <View style={styles.infoCell}>
            <Text style={styles.infoBig}>{current ? current.meal.slot_label : '—'}</Text>
            <Text style={styles.infoSmall}>Delivery slot</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoCell}>
            <Text style={[styles.infoBig, closed && { color: colors.bad }]}>{current ? (closed ? 'Closed' : current.meal.cutoff_label) : '—'}</Text>
            <Text style={styles.infoSmall}>{closed ? 'for this day' : `Order by${left ? ` · ${left} left` : ''}`}</Text>
          </View>
        </View>
      </View>

      {/* Day strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
        {days.map((d) => {
          const { dow, num } = shortDay(d);
          const on = d === date;
          return (
            <Pressable key={d} onPress={() => setDate(d)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.day, on && styles.dayOn]}>
              <Text style={[styles.dow, on && { color: colors.chilli }]}>{dow}</Text>
              <Text style={[styles.dnum, on && { color: colors.chilli }]}>{num}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Meal tabs with underline */}
      <View style={styles.tabs}>
        {meals.map(({ meal }) => {
          const on = current?.meal.id === meal.id;
          return (
            <Pressable key={meal.id} onPress={() => setMealId(meal.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={styles.tab}>
              <Text style={[styles.tabText, on && { color: colors.ink, fontWeight: '800' }]} numberOfLines={1}>{meal.name}</Text>
              <View style={[styles.tabLine, on && { backgroundColor: mealColor(meal.slug) }]} />
            </Pressable>
          );
        })}
      </View>

      {/* Search + filters */}
      <View style={styles.tools}>
        <View style={styles.searchBox}>
          <Text style={{ color: colors.chilli, fontSize: 16 }}>⌕</Text>
          <TextInput ref={searchRef} value={query} onChangeText={setQuery} placeholder="Search in this menu" placeholderTextColor={colors.faint}
            style={styles.searchInput} accessibilityLabel="Search in this menu" returnKeyType="search" />
          {query ? <Pressable onPress={() => setQuery('')} hitSlop={10}><Text style={{ color: colors.faint }}>✕</Text></Pressable> : null}
        </View>
        <Row style={{ gap: space(2), marginTop: space(3) }}>
          <Chip label="Veg" on={veg} onPress={() => { setVeg(!veg); setNonVeg(false); }} left={<FoodMark type="veg" size={12} />} />
          <Chip label="Non-veg" on={nonVeg} onPress={() => { setNonVeg(!nonVeg); setVeg(false); }} left={<FoodMark type="non_veg" size={12} />} />
        </Row>
      </View>

      {current ? (
        <Text style={styles.listTitle}>{current.meal.name} · {dayLabel(date)} ({items.length})</Text>
      ) : null}
      <View style={{ paddingHorizontal: space(4) }}><ErrorNote message={error} onRetry={load} /></View>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {loading && !data ? <Loading /> : (
        <FlatList
          data={items}
          keyExtractor={(i) => String(i.menu_item_id)}
          ListHeaderComponent={header}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: count ? 110 : space(10) }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.chilli} />}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={<Text style={[type.small, { textAlign: 'center', padding: space(8) }]}>
            {q || veg || nonVeg ? 'No dishes match your search or filter.' : 'The kitchen has not put this meal on the menu for this day yet.'}
          </Text>}
          renderItem={({ item, index }) => (
            <FadeIn index={index}><DishRow item={item} closed={closed} qty={qtyOf(ctx, item.menu_item_id)}
              onOpen={() => navigation.navigate('Dish', { item, ctx, closed })}
              onQty={(qq) => setQty(ctx, { menuItemId: item.menu_item_id, name: item.dish.name, price: item.price, slug: item.dish.slug, foodType: item.dish.food_type, portionsLeft: item.portions_left }, qq)} /></FadeIn>
          )}
        />
      )}

      {count > 0 ? (
        <Pressable onPress={() => navigation.navigate('Basket')} accessibilityRole="button" style={styles.cartBar}
          accessibilityLabel={`View cart, ${count} items, ${money(subtotal)}`}>
          <View>
            <Text style={styles.cartSmall}>{count} {count === 1 ? 'item' : 'items'} added · {basket.mealName}</Text>
            <Text style={styles.cartBig}>{money(subtotal)}</Text>
          </View>
          <Text style={styles.cartBig}>View cart ›</Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

function DishRow({ item, qty, onQty, onOpen, closed }) {
  const d = item.dish;
  const n = d.nutrition;
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${d.name}, ${money(item.price)}`} style={[styles.dish, item.sold_out && { opacity: 0.55 }]}>
      <View style={{ flex: 1, gap: 5, paddingRight: space(2) }}>
        <Row style={{ gap: 6 }}>
          <FoodMark type={d.food_type} />
          {item.sold_out ? <Pill tone="bad">Sold out</Pill> : item.portions_left <= 5 ? <Pill tone="warn">Only {item.portions_left} left</Pill>
            : n.protein_g >= 20 ? <Pill tone="red">High protein</Pill> : null}
        </Row>
        <Text style={styles.dishName}>{d.name}</Text>
        <Row style={{ gap: 8 }}>
          <Text style={styles.price}>{money(item.price)}</Text>
          {item.was_price ? <Text style={{ color: colors.faint, textDecorationLine: 'line-through' }}>{money(item.was_price)}</Text> : null}
          <RatingPill dish={d} />
          {d.rating != null ? <Text style={type.small}>{d.rating_count} ratings</Text> : null}
        </Row>
        {item.was_price ? <OfferRibbon amount={Math.round(item.was_price - item.price)} style={{ alignSelf: 'flex-start', borderRadius: 6 }} /> : null}
        {n.calories ? (
          <Row style={{ gap: 6 }}>
            <Pill tone="ok" solid>{n.calories} kcal</Pill>
            {n.protein_g ? <Text style={type.small}>{n.protein_g}g protein</Text> : null}
          </Row>
        ) : null}
        {d.description ? <Text style={type.small} numberOfLines={2}>{d.description}</Text> : null}
      </View>
      <View style={styles.imgCol}>
        <DishImage uri={d.photo_url} name={d.name} style={styles.photo} />
        {!item.sold_out ? (
          <View style={styles.addWrap}><AddButton value={qty} onChange={onQty} max={item.portions_left} label={d.name} disabled={closed} /></View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  info: { margin: space(4), padding: space(4), borderRadius: radius.xl, backgroundColor: colors.surface, alignItems: 'center', ...shadow },
  kitchen: { fontSize: 22, fontWeight: '800', color: colors.ink, marginBottom: 2 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: space(4), paddingTop: space(3), borderTopWidth: 1, borderTopColor: colors.line, alignSelf: 'stretch' },
  infoCell: { flex: 1, alignItems: 'center' },
  infoDivider: { width: 1, height: 32, backgroundColor: colors.line },
  infoBig: { fontSize: 14.5, fontWeight: '800', color: colors.ink },
  infoSmall: { fontSize: 12, color: colors.muted, marginTop: 2 },
  days: { paddingHorizontal: space(4), gap: space(2) },
  day: { width: 54, paddingVertical: 7, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, alignItems: 'center' },
  dayOn: { borderColor: colors.chilli, backgroundColor: colors.chilliTint },
  dow: { fontSize: 11.5, color: colors.muted, fontWeight: '600' },
  dnum: { fontSize: 18, fontWeight: '800', color: colors.ink },
  tabs: { flexDirection: 'row', marginTop: space(3), borderBottomWidth: 1, borderBottomColor: colors.line },
  tab: { flex: 1, alignItems: 'center', paddingTop: space(3) },
  tabText: { fontSize: 14.5, fontWeight: '600', color: colors.muted, paddingBottom: space(2) },
  tabLine: { height: 3, alignSelf: 'stretch', marginHorizontal: space(3), borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: 'transparent' },
  tools: { padding: space(4), paddingBottom: space(2) },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: space(2), minHeight: 46, paddingHorizontal: space(3), borderRadius: radius.md, backgroundColor: colors.sunk },
  searchInput: { flex: 1, fontSize: 15, color: colors.ink },
  listTitle: { fontSize: 18, fontWeight: '800', color: colors.ink, paddingHorizontal: space(4), paddingTop: space(3), paddingBottom: space(1) },
  sep: { marginHorizontal: space(4), borderTopWidth: 1, borderColor: colors.line, borderStyle: 'dashed' },
  dish: { flexDirection: 'row', paddingHorizontal: space(4), paddingTop: space(5), paddingBottom: space(7) },
  dishName: { fontSize: 17, fontWeight: '800', color: colors.ink },
  price: { fontSize: 15, fontWeight: '700', color: colors.ink },
  imgCol: { width: 136, alignItems: 'center' },
  photo: { width: 136, height: 128, borderRadius: radius.lg },
  addWrap: { position: 'absolute', bottom: -18 },
  cartBar: {
    position: 'absolute', left: space(4), right: space(4), bottom: space(3), minHeight: 60, borderRadius: radius.md,
    backgroundColor: colors.chilli, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space(4), ...shadow,
  },
  cartSmall: { color: 'rgba(255,255,255,0.88)', fontSize: 12.5, fontWeight: '600' },
  cartBig: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
