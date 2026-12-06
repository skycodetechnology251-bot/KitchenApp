import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { money } from '../format';
import { useBasket, useFavs } from '../state';
import { Button, DishImage, FoodMark, HeartButton, OfferRibbon, Pill, RatingPill, Row, Stepper } from '../ui';
import { FadeIn, SlideUp } from '../motion';

const ALLERGEN_LABELS = {
  milk: 'Milk', gluten: 'Gluten', peanut: 'Peanut', tree_nuts: 'Tree nuts', sesame: 'Sesame', soy: 'Soy',
  egg: 'Egg', fish: 'Fish', shellfish: 'Shellfish', mustard: 'Mustard',
};

/** Dish details as a bottom sheet: photo, story, nutrition, and "Add item ₹…". */
export default function DishScreen({ route, navigation }) {
  const { item, ctx, closed } = route.params;
  const { setQty, qtyOf } = useBasket();
  const { favs, toggleFav } = useFavs();
  const off = item.was_price ? Math.round(item.was_price - item.price) : 0;
  const d = item.dish;
  const n = d.nutrition;
  const inCart = qtyOf(ctx, item.menu_item_id);
  const [qty, setLocalQty] = useState(inCart || 1);

  const macros = [['Protein', n.protein_g, '#E03C31'], ['Carbs', n.carbs_g, '#F2A93B'], ['Fat', n.fat_g, '#5E9C3A']].filter(([, v]) => v != null);
  const total = macros.reduce((s, [, v]) => s + Number(v), 0) || 1;

  const add = () => {
    setQty(ctx, { menuItemId: item.menu_item_id, name: d.name, price: item.price, slug: d.slug, foodType: d.food_type, portionsLeft: item.portions_left }, qty);
    navigation.goBack();
  };

  return (
    <View className="flex-1 bg-black/[0.55]">
      <Pressable className="flex-1" onPress={() => navigation.goBack()} accessibilityLabel="Close" />
      <Pressable onPress={() => navigation.goBack()} className="mb-3 h-[42px] w-[42px] items-center justify-center self-center rounded-full bg-[#2B2B2B]" accessibilityRole="button" accessibilityLabel="Close">
        <Text className="text-lg font-bold text-white">✕</Text>
      </Pressable>
      <SlideUp className="max-h-[86%] overflow-hidden rounded-t-[24px] bg-white">
        <ScrollView contentContainerClassName="p-4" bounces={false}>
          <View>
            <DishImage uri={d.photo_url} name={d.name} className="h-[230px] w-full rounded-lg" />
            <HeartButton on={favs.has(d.id)} onPress={() => toggleFav(d.id)} label={d.name} style={{ position: 'absolute', top: 10, right: 10 }} />
            {off ? <OfferRibbon amount={off} style={{ position: 'absolute', left: 0, bottom: 12 }} /> : null}
          </View>
          <Row className="mt-4 gap-1.5">
            <FoodMark type={d.food_type} />
            {item.portions_left <= 5 && !item.sold_out ? <Pill tone="warn">Only {item.portions_left} left</Pill> : null}
          </Row>
          <FadeIn>
          <Row className="mt-2 items-start justify-between">
            <Text className="flex-1 text-display text-ink">{d.name}</Text>
            <View className="mt-1 items-end">
              <RatingPill dish={d} large />
              {d.rating != null ? <Text className="mt-0.5 text-small text-slate">{d.rating_count} ratings</Text> : null}
            </View>
          </Row>
          <Text className="mt-1 text-lg font-extrabold text-ink">{item.was_price ? <Text className="text-[15px] font-semibold text-faint line-through">{money(item.was_price)}  </Text> : null}{money(item.price)}</Text>
          </FadeIn>
          {d.description ? <Text className="mt-2 text-body text-slate">{d.description}</Text> : null}

          {n.calories || macros.length ? (
            <View className="mt-4 gap-3 rounded-lg bg-canvas p-4">
              <Row className="justify-between">
                <Text className="text-[15px] font-extrabold text-ink">Nutrition per plate</Text>
                {n.calories ? <Pill tone="ok" solid>{n.calories} kcal</Pill> : null}
              </Row>
              {macros.length ? (
                <>
                  <View className="h-2 flex-row overflow-hidden rounded bg-line">{macros.map(([l, v, c]) => <View key={l} style={{ flex: Number(v) / total, backgroundColor: c }} />)}</View>
                  <Row className="justify-between">
                    {macros.map(([l, v, c]) => (
                      <Row key={l} className="gap-1.5">
                        <View className="h-2 w-2 rounded-full" style={{ backgroundColor: c }} />
                        <Text className="text-small text-slate">{l} <Text className="font-extrabold text-ink">{v}g</Text></Text>
                      </Row>
                    ))}
                  </Row>
                </>
              ) : null}
            </View>
          ) : null}

          <View className="mt-4 gap-3 rounded-lg bg-canvas p-4">
            <Text className="text-[15px] font-extrabold text-ink">Contains</Text>
            {d.allergens.length ? (
              <View className="flex-row flex-wrap gap-2">
                {d.allergens.map((a) => <View key={a} className="rounded-md bg-warn-tint px-2.5 py-1"><Text className="text-[13px] font-bold text-warn">{ALLERGEN_LABELS[a] || a}</Text></View>)}
              </View>
            ) : <Text className="text-small text-slate">No common allergens listed — still, tell the kitchen if you’re unsure.</Text>}
          </View>
        </ScrollView>

        <SafeAreaView edges={['bottom']} className="border-t border-line bg-white px-4 py-3">
          {closed || item.sold_out ? (
            <Text className="py-3 text-center text-small text-slate">
              {item.sold_out ? 'All gone for this meal — try another dish.' : 'Orders for this meal are closed.'}
            </Text>
          ) : (
            <Row className="gap-3">
              <Stepper value={qty} onChange={(v) => setLocalQty(Math.max(1, Math.min(v, item.portions_left, 20)))} max={item.portions_left} label={d.name} />
              <Button className="flex-1" title={inCart ? `Update item ${money(item.price * qty)}` : `Add item ${money(item.price * qty)}`} onPress={add} />
            </Row>
          )}
        </SafeAreaView>
      </SlideUp>
    </View>
  );
}
