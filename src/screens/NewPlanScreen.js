import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../api';
import { money } from '../format';
import { usePlace } from '../state';
import { colors, radius, space, type } from '../theme';
import { Button, Chip, ErrorNote, Loading, Row, Screen, Stepper } from '../ui';

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const START = [[0, 'Today'], [1, 'Tomorrow'], [2, null], [7, 'In a week']];

/** Start a meal plan: meal, days, plates, veg or chef's choice, start date, kitchen and address. */
export default function NewPlanScreen({ navigation }) {
  const { place } = usePlace();
  const [opt, setOpt] = useState(null);
  const [f, setF] = useState({ meal_id: null, days: [1, 2, 3, 4, 5], plates: 1, preference: 'any', starts_on: ymd(inDays(1)), branch_id: place?.branch?.id, address_id: place?.addressId || null, note: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    api.planOptions().then((r) => {
      setOpt(r);
      setF((x) => ({ ...x, meal_id: x.meal_id || r.meals.find((m) => m.slug === 'lunch')?.id || r.meals[0]?.id, branch_id: x.branch_id || r.branches[0]?.id, address_id: x.address_id || r.addresses[0]?.id }));
    }).catch((e) => setError(e.message));
  }, []);

  if (!opt) return error ? <Screen><ErrorNote message={error} /></Screen> : <Loading />;
  const meal = opt.meals.find((m) => m.id === f.meal_id);
  const weekly = meal?.price ? meal.price * f.plates * f.days.length : null;

  const save = async () => {
    setBusy(true); setError(null);
    try { await api.createPlan({ ...f, note: f.note || null }); navigation.replace('Plans'); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <Screen edges={['bottom']} bg={colors.surface} contentStyle={{ gap: space(6) }}>
      <View>
        <Text style={styles.q}>Which meal?</Text>
        <Row style={styles.wrap}>{opt.meals.map((m) => <Chip key={m.id} label={`${m.name}${m.price ? ` · ${money(m.price)}` : ''}`} on={f.meal_id === m.id} onPress={() => set('meal_id', m.id)} />)}</Row>
        {meal ? <Text style={[type.small, { marginTop: space(2) }]}>Delivery {meal.slot}. Each day’s order is placed before {meal.cutoff}.</Text> : null}
      </View>

      <View>
        <Text style={styles.q}>On which days?</Text>
        <Row style={styles.wrap}>
          {opt.days.map((d) => <Chip key={d.n} label={d.label} on={f.days.includes(d.n)} onPress={() => set('days', f.days.includes(d.n) ? f.days.filter((x) => x !== d.n) : [...f.days, d.n].sort())} />)}
        </Row>
        <Row style={{ gap: space(4), marginTop: space(2) }}>
          {[[[1, 2, 3, 4, 5], 'Weekdays'], [[1, 2, 3, 4, 5, 6], 'Mon–Sat'], [[1, 2, 3, 4, 5, 6, 7], 'Every day']].map(([v, l]) => (
            <Pressable key={l} onPress={() => set('days', v)} hitSlop={8}><Text style={styles.link}>{l}</Text></Pressable>
          ))}
        </Row>
      </View>

      <Row style={{ justifyContent: 'space-between' }}>
        <View><Text style={styles.q}>Plates each day</Text><Text style={type.small}>For the family? Add more.</Text></View>
        <Stepper value={f.plates} onChange={(v) => set('plates', Math.max(1, v))} max={10} label="plates" />
      </Row>

      <View>
        <Text style={styles.q}>Food</Text>
        <Row style={styles.wrap}>
          <Chip label="Chef’s choice" on={f.preference === 'any'} onPress={() => set('preference', 'any')} />
          <Chip label="Veg only" on={f.preference === 'veg'} onPress={() => set('preference', 'veg')} />
        </Row>
        <Text style={[type.small, { marginTop: space(2) }]}>We pick the day’s main plate{f.preference === 'veg' ? ', always vegetarian' : ''}.</Text>
      </View>

      <View>
        <Text style={styles.q}>Start</Text>
        <Row style={styles.wrap}>
          {START.map(([n, l]) => { const d = ymd(inDays(n)); return <Chip key={n} label={l || inDays(n).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} on={f.starts_on === d} onPress={() => set('starts_on', d)} />; })}
        </Row>
      </View>

      <View>
        <Text style={styles.q}>Kitchen</Text>
        <Row style={styles.wrap}>{opt.branches.map((b) => <Chip key={b.id} label={b.name} on={f.branch_id === b.id} onPress={() => set('branch_id', b.id)} />)}</Row>
      </View>

      <View>
        <Text style={styles.q}>Deliver to</Text>
        {opt.addresses.length ? (
          <Row style={styles.wrap}>{opt.addresses.map((a) => <Chip key={a.id} label={a.label} on={f.address_id === a.id} onPress={() => set('address_id', a.id)} />)}</Row>
        ) : <Button kind="outline" small title="+ Add an address" onPress={() => navigation.navigate('AddressForm')} />}
      </View>

      <TextInput value={f.note} onChangeText={(v) => set('note', v)} maxLength={200} placeholder="Anything the kitchen should know? (less spicy…)" placeholderTextColor={colors.faint} style={styles.note} />

      {weekly ? <Text style={styles.sum}>About <Text style={{ fontWeight: '800' }}>{money(weekly)}</Text> a week ({f.days.length} days × {f.plates} × {money(meal.price)}) — paid from your wallet first, the rest on delivery.</Text> : null}
      <ErrorNote message={error} />
      <Button title={busy ? 'Starting…' : 'Start my plan'} onPress={save} loading={busy} disabled={busy || !f.days.length || !f.address_id} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  q: { fontSize: 16, fontWeight: '800', color: colors.ink, marginBottom: space(2) },
  wrap: { flexWrap: 'wrap', gap: space(2) },
  link: { color: colors.chilli, fontWeight: '800' },
  note: { borderRadius: radius.md, backgroundColor: colors.sunk, padding: space(3), fontSize: 14.5, color: colors.ink },
  sum: { backgroundColor: colors.paper, borderRadius: radius.md, padding: space(3), color: colors.ink, lineHeight: 20 },
});
