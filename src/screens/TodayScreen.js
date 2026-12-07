import React, { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { addDays, isoDate, money, timeLeft } from '../format';
import { useAuth, useBasket, useFavs, usePlace } from '../state';
import { colors, shadow } from '../theme';
import { cx, AddButton, Button, Chip, HeartButton, DishImage, Empty, ErrorNote, FoodMark, OfferRibbon, Pill, RatingPill, Row, SearchBar, SectionTitle } from '../ui';
import { Bump, FadeIn, Pressy, Pulse, SlideUp } from '../motion';
import { useAutoLocate } from '../autoLocate';

const SORTS = [
  ['relevance', 'Relevance', null],
  ['rating', 'Rating: high to low', (a, b) => (b.dish.rating ?? 0) - (a.dish.rating ?? 0)],
  ['price_asc', 'Price: low to high', (a, b) => a.price - b.price],
  ['price_desc', 'Price: high to low', (a, b) => b.price - a.price],
  ['protein', 'Protein: high to low', (a, b) => (b.dish.nutrition.protein_g || 0) - (a.dish.nutrition.protein_g || 0)],
];

const FILTERS = [
  { key: 'fav', label: '♥ Favourites', test: (i, favs) => favs.has(i.dish.id) },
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
  const locateNote = useAutoLocate(navigation);
  const { setQty, qtyOf, count, subtotal, basket } = useBasket();
  const [menu, setMenu] = useState(null);
  const [active, setActive] = useState(null);
  const [mealId, setMealId] = useState(null);
  const [filters, setFilters] = useState([]);
  const [sort, setSort] = useState('relevance');
  const [sortOpen, setSortOpen] = useState(false);
  const { favs, toggleFav } = useFavs();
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

  const sorter = SORTS.find(([k]) => k === sort)[2];
  const filtered = (current?.items || []).filter((i) => filters.every((k) => FILTERS.find((f) => f.key === k).test(i, favs)));
  const items = sorter ? [...filtered].sort(sorter) : filtered;
  const ctx = current && place ? { branchId: place.branch.id, mealId: current.meal.id, mealName: current.meal.name, mealSlug: current.meal.slug, date: menu.date } : null;
  const isTomorrow = menu && menu.date !== isoDate();
  const left = current ? timeLeft(current.meal.cutoff_at) : null;
  const toggle = (k) => setFilters((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k]));

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <ScrollView
        stickyHeaderIndices={[1]}
        contentContainerClassName={active || count ? 'pb-[120px]' : 'pb-8'}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.chilli} />}
      >
        {/* Location header */}
        <View className="flex-row items-center gap-3 px-4 pb-3 pt-2">
          <Pressable className="flex-1 active:opacity-70" onPress={() => navigation.navigate('Place')} accessibilityRole="button"
            accessibilityLabel={place ? `Delivering to ${place.label}. Change location` : 'Set delivery location'}>
            <Row className="gap-1.5">
              <PinIcon />
              <Text className="shrink text-lg font-extrabold text-ink" numberOfLines={1}>{place ? place.label : 'Set location'}</Text>
              <Text className="-mt-1.5 text-base text-ink">⌄</Text>
            </Row>
            <Text className="ml-[22px] mt-0.5 text-[13px] text-slate" numberOfLines={1}>{place ? `${place.text || ''}${place.text ? ' · ' : ''}${place.branch.name}` : 'Find the kitchen that delivers to you'}</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate(isGuest ? 'Login' : 'Account')} accessibilityRole="button" accessibilityLabel="Account" className="h-10 w-10 items-center justify-center rounded-full bg-zred-tint">
            <Text className="text-[17px] font-extrabold text-zred">{(customer?.name || 'G')[0].toUpperCase()}</Text>
          </Pressable>
        </View>

        {/* Sticky search */}
        <View className="bg-white px-4 py-2">
          <SearchBar placeholder={'Search “curd rice” or “dosa”'} onPress={() => navigation.navigate('Menu', { focusSearch: Date.now() })} />
        </View>

        <ErrorNote message={error} onRetry={load} />
        {locateNote ? <FadeIn><Text className="mx-4 mb-1 rounded-md bg-emerald-tint px-3 py-2 text-small font-bold text-emerald-dark">{locateNote}</Text></FadeIn> : null}

        {!place ? (
          <Empty title="Where should we deliver?" body="Share your location or pick a saved address to see today’s menu from your nearest kitchen."
            action={<Button title="Set delivery location" onPress={() => navigation.navigate('Place')} />} />
        ) : (
          <>
            {/* Promo banner */}
            <View className="mx-4 mt-4 flex-row items-center overflow-hidden rounded-xl bg-zred p-5">
              <View className="flex-1">
                <Text className="text-[11px] font-extrabold tracking-[1.2px] text-[#FFD9D5]">{isTomorrow ? 'TOMORROW’S MENU IS OUT' : 'COOKED FRESH TODAY'}</Text>
                <Text className="mt-1.5 text-[22px] font-extrabold leading-[27px] text-white">Home-style meals from {place.branch.name.replace(' kitchen', '')}</Text>
                {!isGuest && customer ? <Text className="mt-2 text-[13px] font-semibold text-[#FFE7E4]">Wallet balance {money(customer.wallet_balance)}</Text> : null}
              </View>
              <View className="-mr-[30px] h-[92px] w-[92px] items-center justify-center rounded-full bg-white/20"><View className="h-[58px] w-[58px] rounded-full border-[6px] border-[#F7B9B3] bg-white" /></View>
            </View>

            <SectionTitle className="mx-4">{isTomorrow ? 'Pick a meal for tomorrow' : 'What’s cooking today'}</SectionTitle>

            {/* Meal circles */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4 px-4">
              {meals.map(({ meal, items: mi }) => {
                const on = current?.meal.id === meal.id;
                const first = mi[0]?.dish;
                return (
                  <Pressable key={meal.id} onPress={() => setMealId(meal.id)} className="w-20 items-center" accessibilityRole="tab" accessibilityState={{ selected: on }}>
                    <Bump value={on} amount={on ? 1.08 : 1}><View className={cx('rounded-full border-[2.5px] p-[3px]', on ? 'border-zred' : 'border-transparent')}>
                      <DishImage uri={first?.photo_url} name={first?.name || meal.name} className="h-[70px] w-[70px] rounded-full" />
                    </View></Bump>
                    <Text className={cx('mt-1.5 text-sm', on ? 'font-extrabold text-ink' : 'font-semibold text-slate')}>{meal.name}</Text>
                    <Text className={cx('mt-px text-tiny font-semibold', meal.is_open ? 'text-slate' : 'text-faint')}>{meal.is_open ? `till ${meal.cutoff_label}` : 'Closed'}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4 py-4">
              <Chip label={sort === 'relevance' ? 'Sort ⌄' : `${SORTS.find(([k]) => k === sort)[1].split(':')[0]} ⌄`} on={sort !== 'relevance'} onPress={() => setSortOpen(true)} />
              {FILTERS.map((f) => (
                <Chip key={f.key} label={f.label} on={filters.includes(f.key)} onPress={() => toggle(f.key)}
                  left={f.key === 'veg' ? <FoodMark type="veg" size={12} /> : null} />
              ))}
            </ScrollView>

            {/* Meal plan nudge */}
            <Pressy onPress={() => (isGuest ? navigation.navigate('Login', { reason: 'Log in to start a meal plan.' }) : navigation.navigate('Plans'))} accessibilityRole="button" className="mx-4 mb-4 flex-row items-center gap-3 rounded-lg bg-white p-3" style={shadow}>
              <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-md bg-offer-blue"><View className="absolute bottom-0 right-0 top-0 w-2 bg-offer-gold" /><Text className="text-lg font-extrabold text-white">↻</Text></View>
              <View className="flex-1">
                <Text className="text-[15px] font-extrabold text-ink">Lunch sorted, every weekday</Text>
                <Text className="text-small text-slate">Start a meal plan — we order for you each day.</Text>
              </View>
              <Text className="text-xl text-faint">›</Text>
            </Pressy>

            {current ? (
              <SectionTitle className="mx-4 mt-0">
                {`${items.length} ${current.meal.name} dishes${current.meal.is_open && left ? ` · order in ${left}` : ''}`}
              </SectionTitle>
            ) : null}

            {/* Dish cards */}
            <View className="gap-5 px-4">
              {items.length === 0 ? <Text className="py-6 text-center text-small text-slate">Nothing matches those filters — loosen one and the menu comes back.</Text> : null}
              {items.map((item, i) => (
                <FadeIn key={`${current.meal.id}-${item.menu_item_id}`} index={i}><DishCard fav={favs.has(item.dish.id)} onFav={() => toggleFav(item.dish.id)} item={item} closed={!current.meal.is_open} slot={current.meal.slot_label}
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

      {/* Sort sheet */}
      <Modal visible={sortOpen} transparent animationType="fade" onRequestClose={() => setSortOpen(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => setSortOpen(false)} accessibilityLabel="Close" />
        <SlideUp className="rounded-t-[24px] bg-white p-5 pb-10" style={shadow}>
          <View className="mb-4 h-1 w-10 self-center rounded-sm bg-line" />
          <Text className="mb-2 text-title text-ink">Sort by</Text>
          {SORTS.map(([k, l]) => (
            <Pressy key={k} onPress={() => { setSort(k); setSortOpen(false); }} accessibilityRole="radio" accessibilityState={{ selected: sort === k }} className="flex-row items-center justify-between border-b border-sunk py-3.5">
              <Text className={cx('text-body text-ink', sort === k && 'font-extrabold')}>{l}</Text>
              <View className={cx('h-[22px] w-[22px] items-center justify-center rounded-full border-2', sort === k ? 'border-zred' : 'border-line')}>{sort === k ? <View className="h-[11px] w-[11px] rounded-full bg-zred" /> : null}</View>
            </Pressy>
          ))}
        </SlideUp>
      </Modal>

      {/* Floating cart / live-order bar */}
      {count ? (
        <SlideUp key="cart" className="absolute bottom-3 left-4 right-4">
          <Pressy onPress={() => navigation.navigate('Basket')} className="min-h-[60px] flex-row items-center justify-between gap-3 rounded-md bg-zred px-4" style={shadow} accessibilityRole="button">
            <View>
              <Text className="text-[12.5px] font-semibold text-white/90">{count} {count === 1 ? 'item' : 'items'} added · {basket.mealName}</Text>
              <Bump value={subtotal} amount={1.08} style={{ alignSelf: 'flex-start' }}><Text className="text-base font-extrabold text-white">{money(subtotal)}</Text></Bump>
            </View>
            <Text className="text-base font-extrabold text-white">View cart ›</Text>
          </Pressy>
        </SlideUp>
      ) : active ? (
        <SlideUp key="live" className="absolute bottom-3 left-4 right-4">
        <Pressy onPress={() => navigation.navigate('Order', { id: active.id })} className="min-h-[60px] flex-row items-center justify-between gap-3 rounded-md bg-emerald-dark px-4" style={shadow} accessibilityRole="button">
          <Pulse className="h-2.5 w-2.5 rounded-full bg-[#7CF0A0]" />
          <View className="flex-1">
            <Text className="text-base font-extrabold text-white" numberOfLines={1}>{active.meal.name} · {active.status_label}</Text>
            <Text className="text-[12.5px] font-semibold text-white/90">{active.meal.slot_label}{active.delivery_code ? ` · Code ${active.delivery_code}` : ''}</Text>
          </View>
          <Text className="text-base font-extrabold text-white">Track ›</Text>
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
function DishCard({ item, qty, onQty, onOpen, closed, slot, fav, onFav }) {
  const d = item.dish;
  const off = item.was_price ? Math.round(item.was_price - item.price) : 0;
  return (
    <Pressy scaleTo={0.98} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${d.name}, ${money(item.price)}`} className={cx('rounded-xl bg-white p-2.5', (item.sold_out || closed) && 'opacity-70')} style={shadow}>
      <View>
        <DishImage uri={d.photo_url} name={d.name} className="aspect-video w-full rounded-lg" />
        <View className="absolute bottom-0 left-0 right-0 h-14 rounded-b-lg bg-black/20" />
        <HeartButton on={fav} onPress={onFav} label={d.name} className="absolute right-2.5 top-2.5" />
        {off ? <OfferRibbon amount={off} className="absolute bottom-3 left-0" />
          : item.sold_out ? <Text className="absolute bottom-3 left-3 text-sm font-extrabold text-white">All gone for today</Text>
          : item.portions_left <= 5 ? <Text className="absolute bottom-3 left-3 text-sm font-extrabold text-white">Only {item.portions_left} left — hurry!</Text> : null}
      </View>
      <View className="px-1.5 pb-1 pt-3">
        <View className="flex-row items-center gap-3">
          <View className="flex-1 flex-row items-center gap-1.5">
            <FoodMark type={d.food_type} size={14} />
            <Text className="shrink text-[17px] font-extrabold tracking-tight text-ink" numberOfLines={1}>{d.name}</Text>
          </View>
          <RatingPill dish={d} />
        </View>
        <View className="mt-1 flex-row items-center gap-3">
          <Text className="flex-1 text-small text-slate" numberOfLines={1}>{d.nutrition.calories ? `${d.nutrition.calories} kcal` : d.food_type_label}{d.nutrition.protein_g >= 20 ? ' · High protein' : ''}</Text>
          <Text className="text-[15px] font-bold text-ink">{item.was_price ? <Text className="font-normal text-faint line-through">{money(item.was_price)} </Text> : null}{money(item.price)}</Text>
        </View>
        <View className="mt-3 flex-row items-center gap-3 border-t border-dashed border-line pt-3">
          <Text className="flex-1 text-small text-slate" numberOfLines={1}>🛵  {closed ? 'Orders closed' : slot}</Text>
          {!item.sold_out ? <AddButton value={qty} onChange={onQty} max={item.portions_left} label={d.name} disabled={closed} /> : null}
        </View>
      </View>
    </Pressy>
  );
}

function PinIcon() {
  return (
    <View className="h-5 w-4 items-center" accessibilityElementsHidden>
      <View className="h-[15px] w-[15px] rotate-45 items-center justify-center rounded-full rounded-br-none bg-zred">
        <View className="h-[5px] w-[5px] rounded-full bg-white" />
      </View>
    </View>
  );
}
