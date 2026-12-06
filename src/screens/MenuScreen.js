import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { addDays, dayLabel, isoDate, money, shortDay, timeLeft } from '../format';
import { useBasket, usePlace } from '../state';
import { colors, shadow } from '../theme';
import { Bump, FadeIn, Pressy, SlideUp } from '../motion';
import { cx, AddButton, Button, Chip, DishImage, Empty, ErrorNote, FoodMark, Loading, OfferRibbon, Pill, RatingPill, Row } from '../ui';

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
      <SafeAreaView className="flex-1 bg-white" edges={['top']}>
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
      <View className="m-4 items-center rounded-xl bg-white p-4" style={shadow}>
        <Text className="mb-0.5 text-[22px] font-extrabold text-ink">{place.branch.name}</Text>
        <Text className="text-small text-slate">Home-style South Indian · Cooked fresh for each meal</Text>
        <View className="mt-4 flex-row items-center self-stretch border-t border-dashed border-line pt-3">
          <View className="flex-1 items-center">
            <Text className="text-[14.5px] font-extrabold text-ink">{current ? current.meal.slot_label : '—'}</Text>
            <Text className="mt-0.5 text-xs text-slate">🛵 Delivery slot</Text>
          </View>
          <View className="h-8 w-px bg-line" />
          <View className="flex-1 items-center">
            <Text className={cx('text-[14.5px] font-extrabold', closed ? 'text-bad' : 'text-ink')}>{current ? (closed ? 'Closed' : current.meal.cutoff_label) : '—'}</Text>
            <Text className={cx('mt-0.5 text-xs', !closed && left ? 'font-bold text-zred' : 'text-slate')}>{closed ? 'for this day' : `Order by${left ? ` · ${left} left` : ''}`}</Text>
          </View>
        </View>
      </View>

      {/* Day strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4">
        {days.map((d) => {
          const { dow, num } = shortDay(d);
          const on = d === date;
          return (
            <Pressy scaleTo={0.93} key={d} onPress={() => setDate(d)} accessibilityRole="button" accessibilityState={{ selected: on }}
              className={cx('w-[54px] items-center rounded-md border py-[7px]', on ? 'border-zred bg-zred-tint' : 'border-line bg-white')}>
              <Text className={cx('text-[11.5px] font-semibold', on ? 'text-zred' : 'text-slate')}>{dow}</Text>
              <Text className={cx('text-lg font-extrabold', on ? 'text-zred' : 'text-ink')}>{num}</Text>
            </Pressy>
          );
        })}
      </ScrollView>

      {/* Meal tabs with underline */}
      <View className="mt-3 flex-row border-b border-line">
        {meals.map(({ meal }) => {
          const on = current?.meal.id === meal.id;
          return (
            <Pressable key={meal.id} onPress={() => setMealId(meal.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} className="flex-1 items-center pt-3">
              <Text className={cx('pb-2 text-[14.5px]', on ? 'font-extrabold text-ink' : 'font-semibold text-slate')} numberOfLines={1}>{meal.name}</Text>
              <Bump value={on} amount={on ? 1.15 : 1} className="mx-3 self-stretch"><View className={cx('h-[3px] rounded-t-[3px]', on ? 'bg-zred' : 'bg-transparent')} /></Bump>
            </Pressable>
          );
        })}
      </View>

      {/* Search + filters */}
      <View className="p-4 pb-2">
        <View className="min-h-[46px] flex-row items-center gap-2 rounded-md bg-sunk px-3">
          <Text className="text-base text-zred">⌕</Text>
          <TextInput ref={searchRef} value={query} onChangeText={setQuery} placeholder="Search in this menu" placeholderTextColor="#9C9C9C"
            className="flex-1 text-[15px] text-ink" accessibilityLabel="Search in this menu" returnKeyType="search" />
          {query ? <Pressable onPress={() => setQuery('')} hitSlop={10}><Text className="text-faint">✕</Text></Pressable> : null}
        </View>
        <Row className="mt-3 gap-2">
          <Chip label="Veg" on={veg} onPress={() => { setVeg(!veg); setNonVeg(false); }} left={<FoodMark type="veg" size={12} />} />
          <Chip label="Non-veg" on={nonVeg} onPress={() => { setNonVeg(!nonVeg); setVeg(false); }} left={<FoodMark type="non_veg" size={12} />} />
        </Row>
      </View>

      {current ? (
        <Text className="px-4 pb-1 pt-3 text-lg font-extrabold text-ink">{current.meal.name} · {dayLabel(date)} ({items.length})</Text>
      ) : null}
      <View className="px-4"><ErrorNote message={error} onRetry={load} /></View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {loading && !data ? <Loading /> : (
        <FlatList
          data={items}
          keyExtractor={(i) => String(i.menu_item_id)}
          ListHeaderComponent={header}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName={count ? 'pb-[110px]' : 'pb-10'}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.chilli} />}
          ItemSeparatorComponent={() => <View className="mx-4 border-t border-dashed border-line" />}
          ListEmptyComponent={<Text className="p-8 text-center text-small text-slate">
            {q || veg || nonVeg ? 'Nothing matches — try a shorter word or clear a filter.' : 'The chefs haven’t planned this meal for this day yet. Peek at another day?'}
          </Text>}
          renderItem={({ item, index }) => (
            <FadeIn index={index}><DishRow item={item} closed={closed} qty={qtyOf(ctx, item.menu_item_id)}
              onOpen={() => navigation.navigate('Dish', { item, ctx, closed })}
              onQty={(qq) => setQty(ctx, { menuItemId: item.menu_item_id, name: item.dish.name, price: item.price, slug: item.dish.slug, foodType: item.dish.food_type, portionsLeft: item.portions_left }, qq)} /></FadeIn>
          )}
        />
      )}

      {count > 0 ? (
        <SlideUp className="absolute bottom-3 left-4 right-4">
          <Pressy onPress={() => navigation.navigate('Basket')} accessibilityRole="button" style={shadow}
            className="min-h-[60px] flex-row items-center justify-between rounded-md bg-zred px-4"
            accessibilityLabel={`View cart, ${count} items, ${money(subtotal)}`}>
            <View>
              <Text className="text-[12.5px] font-semibold text-white/90">{count} {count === 1 ? 'item' : 'items'} added · {basket.mealName}</Text>
              <Bump value={subtotal} amount={1.08} className="self-start"><Text className="text-base font-extrabold text-white">{money(subtotal)}</Text></Bump>
            </View>
            <Text className="text-base font-extrabold text-white">View cart ›</Text>
          </Pressy>
        </SlideUp>
      ) : null}
    </SafeAreaView>
  );
}

function DishRow({ item, qty, onQty, onOpen, closed }) {
  const d = item.dish;
  const n = d.nutrition;
  return (
    <Pressy scaleTo={0.98} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${d.name}, ${money(item.price)}`}
      className={cx('flex-row bg-white px-4 pb-7 pt-5', item.sold_out && 'opacity-50')}>
      <View className="flex-1 gap-[5px] pr-2">
        <Row className="gap-1.5">
          <FoodMark type={d.food_type} />
          {item.sold_out ? <Pill tone="bad">Sold out</Pill> : item.portions_left <= 5 ? <Pill tone="warn">Only {item.portions_left} left</Pill>
            : n.protein_g >= 20 ? <Pill tone="red">High protein</Pill> : null}
        </Row>
        <Text className="text-[17px] font-extrabold text-ink">{d.name}</Text>
        <Row className="gap-2">
          <Text className="text-[15px] font-bold text-ink">{money(item.price)}</Text>
          {item.was_price ? <Text className="text-faint line-through">{money(item.was_price)}</Text> : null}
          <RatingPill dish={d} />
          {d.rating != null ? <Text className="text-small text-slate">{d.rating_count} ratings</Text> : null}
        </Row>
        {item.was_price ? <OfferRibbon amount={Math.round(item.was_price - item.price)} className="self-start rounded-md" /> : null}
        {n.calories ? (
          <Row className="gap-1.5">
            <Pill tone="ok" solid>{n.calories} kcal</Pill>
            {n.protein_g ? <Text className="text-small text-slate">{n.protein_g}g protein</Text> : null}
          </Row>
        ) : null}
        {d.description ? <Text className="text-small text-slate" numberOfLines={2}>{d.description}</Text> : null}
      </View>
      <View className="w-[136px] items-center">
        <DishImage uri={d.photo_url} name={d.name} className="h-32 w-[136px] rounded-lg" />
        {!item.sold_out ? (
          <View className="absolute -bottom-[18px]"><AddButton value={qty} onChange={onQty} max={item.portions_left} label={d.name} disabled={closed} /></View>
        ) : null}
      </View>
    </Pressy>
  );
}
