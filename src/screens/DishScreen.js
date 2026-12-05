import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { money } from '../format';
import { useBasket } from '../state';
import { colors, radius, space, type } from '../theme';
import { Button, DishImage, FoodMark, Pill, Row, Stepper } from '../ui';

const ALLERGEN_LABELS = {
  milk: 'Milk', gluten: 'Gluten', peanut: 'Peanut', tree_nuts: 'Tree nuts', sesame: 'Sesame', soy: 'Soy',
  egg: 'Egg', fish: 'Fish', shellfish: 'Shellfish', mustard: 'Mustard',
};

/** Dish details as a bottom sheet: photo, story, nutrition, and "Add item ₹…". */
export default function DishScreen({ route, navigation }) {
  const { item, ctx, closed } = route.params;
  const { setQty, qtyOf } = useBasket();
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
    <View style={styles.backdrop}>
      <Pressable style={{ flex: 1 }} onPress={() => navigation.goBack()} accessibilityLabel="Close" />
      <Pressable onPress={() => navigation.goBack()} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>✕</Text>
      </Pressable>
      <View style={styles.sheet}>
        <ScrollView contentContainerStyle={{ padding: space(4) }} bounces={false}>
          <DishImage uri={d.photo_url} name={d.name} style={styles.photo} />
          <Row style={{ marginTop: space(4), gap: 6 }}>
            <FoodMark type={d.food_type} />
            {item.portions_left <= 5 && !item.sold_out ? <Pill tone="warn">Only {item.portions_left} left</Pill> : null}
          </Row>
          <Text style={[type.display, { marginTop: space(2) }]}>{d.name}</Text>
          <Text style={styles.price}>{money(item.price)}</Text>
          {d.description ? <Text style={[type.body, { color: colors.muted, marginTop: space(2) }]}>{d.description}</Text> : null}

          {n.calories || macros.length ? (
            <View style={styles.box}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={styles.boxTitle}>Nutrition per plate</Text>
                {n.calories ? <Pill tone="ok" solid>{n.calories} kcal</Pill> : null}
              </Row>
              {macros.length ? (
                <>
                  <View style={styles.bar}>{macros.map(([l, v, c]) => <View key={l} style={{ flex: Number(v) / total, backgroundColor: c }} />)}</View>
                  <Row style={{ justifyContent: 'space-between' }}>
                    {macros.map(([l, v, c]) => (
                      <Row key={l} style={{ gap: 6 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
                        <Text style={type.small}>{l} <Text style={{ color: colors.ink, fontWeight: '800' }}>{v}g</Text></Text>
                      </Row>
                    ))}
                  </Row>
                </>
              ) : null}
            </View>
          ) : null}

          <View style={styles.box}>
            <Text style={styles.boxTitle}>Contains</Text>
            {d.allergens.length ? (
              <View style={styles.chips}>
                {d.allergens.map((a) => <View key={a} style={styles.chip}><Text style={styles.chipText}>{ALLERGEN_LABELS[a] || a}</Text></View>)}
              </View>
            ) : <Text style={type.small}>No common allergens listed.</Text>}
          </View>
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={styles.footer}>
          {closed || item.sold_out ? (
            <Text style={[type.small, { textAlign: 'center', paddingVertical: space(3) }]}>
              {item.sold_out ? 'Sold out for this meal.' : 'Orders for this meal are closed.'}
            </Text>
          ) : (
            <Row style={{ gap: space(3) }}>
              <Stepper value={qty} onChange={(v) => setLocalQty(Math.max(1, Math.min(v, item.portions_left, 20)))} max={item.portions_left} label={d.name} />
              <Button style={{ flex: 1 }} title={inCart ? `Update item ${money(item.price * qty)}` : `Add item ${money(item.price * qty)}`} onPress={add} />
            </Row>
          )}
        </SafeAreaView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  close: { alignSelf: 'center', width: 42, height: 42, borderRadius: 21, backgroundColor: '#2B2B2B', alignItems: 'center', justifyContent: 'center', marginBottom: space(3) },
  sheet: { maxHeight: '86%', backgroundColor: colors.surface, borderTopLeftRadius: radius.xl + 4, borderTopRightRadius: radius.xl + 4, overflow: 'hidden' },
  photo: { width: '100%', height: 230, borderRadius: radius.lg },
  price: { fontSize: 18, fontWeight: '800', color: colors.ink, marginTop: space(1) },
  box: { marginTop: space(4), padding: space(4), borderRadius: radius.lg, backgroundColor: colors.paper, gap: space(3) },
  boxTitle: { fontSize: 15, fontWeight: '800', color: colors.ink },
  bar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.line },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: colors.warnTint },
  chipText: { color: colors.warn, fontWeight: '700', fontSize: 13 },
  footer: { paddingHorizontal: space(4), paddingTop: space(3), paddingBottom: space(3), borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.surface },
});
