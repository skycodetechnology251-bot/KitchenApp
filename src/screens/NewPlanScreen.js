import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { api } from '../api';
import { money } from '../format';
import { usePlace } from '../state';
import { FadeIn } from '../motion';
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
    <Screen edges={['bottom']} bg="#fff" contentClassName="gap-6">
      <FadeIn index={0}>
        <Text className="mb-2 text-base font-extrabold text-ink">Which meal?</Text>
        <Row className="flex-wrap gap-2">{opt.meals.map((m) => <Chip key={m.id} label={`${m.name}${m.price ? ` · ${money(m.price)}` : ''}`} on={f.meal_id === m.id} onPress={() => set('meal_id', m.id)} />)}</Row>
        {meal ? <Text className="mt-2 text-small text-slate">Delivery {meal.slot}. Each day’s order is placed before {meal.cutoff}.</Text> : null}
      </FadeIn>

      <FadeIn index={1}>
        <Text className="mb-2 text-base font-extrabold text-ink">On which days?</Text>
        <Row className="flex-wrap gap-2">
          {opt.days.map((d) => <Chip key={d.n} label={d.label} on={f.days.includes(d.n)} onPress={() => set('days', f.days.includes(d.n) ? f.days.filter((x) => x !== d.n) : [...f.days, d.n].sort())} />)}
        </Row>
        <Row className="mt-2 gap-4">
          {[[[1, 2, 3, 4, 5], 'Weekdays'], [[1, 2, 3, 4, 5, 6], 'Mon–Sat'], [[1, 2, 3, 4, 5, 6, 7], 'Every day']].map(([v, l]) => (
            <Pressable key={l} onPress={() => set('days', v)} hitSlop={8}><Text className="font-extrabold text-zred">{l}</Text></Pressable>
          ))}
        </Row>
      </FadeIn>

      <Row className="justify-between">
        <View><Text className="mb-2 text-base font-extrabold text-ink">Plates each day</Text><Text className="text-small text-slate">For the family? Add more.</Text></View>
        <Stepper value={f.plates} onChange={(v) => set('plates', Math.max(1, v))} max={10} label="plates" />
      </Row>

      <FadeIn index={2}>
        <Text className="mb-2 text-base font-extrabold text-ink">Food</Text>
        <Row className="flex-wrap gap-2">
          <Chip label="Chef’s choice" on={f.preference === 'any'} onPress={() => set('preference', 'any')} />
          <Chip label="Veg only" on={f.preference === 'veg'} onPress={() => set('preference', 'veg')} />
        </Row>
        <Text className="mt-2 text-small text-slate">We pick the day’s main plate{f.preference === 'veg' ? ', always vegetarian' : ''}.</Text>
      </FadeIn>

      <FadeIn index={3}>
        <Text className="mb-2 text-base font-extrabold text-ink">Start</Text>
        <Row className="flex-wrap gap-2">
          {START.map(([n, l]) => { const d = ymd(inDays(n)); return <Chip key={n} label={l || inDays(n).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} on={f.starts_on === d} onPress={() => set('starts_on', d)} />; })}
        </Row>
      </FadeIn>

      <FadeIn index={4}>
        <Text className="mb-2 text-base font-extrabold text-ink">Kitchen</Text>
        <Row className="flex-wrap gap-2">{opt.branches.map((b) => <Chip key={b.id} label={b.name} on={f.branch_id === b.id} onPress={() => set('branch_id', b.id)} />)}</Row>
      </FadeIn>

      <FadeIn index={5}>
        <Text className="mb-2 text-base font-extrabold text-ink">Deliver to</Text>
        {opt.addresses.length ? (
          <Row className="flex-wrap gap-2">{opt.addresses.map((a) => <Chip key={a.id} label={a.label} on={f.address_id === a.id} onPress={() => set('address_id', a.id)} />)}</Row>
        ) : <Button kind="outline" small title="+ Add an address" onPress={() => navigation.navigate('AddressForm')} />}
      </FadeIn>

      <TextInput value={f.note} onChangeText={(v) => set('note', v)} maxLength={200} placeholder="Anything the kitchen should know? (less spicy…)" placeholderTextColor="#9C9C9C" className="rounded-md bg-sunk p-3 text-[14.5px] text-ink" />

      {weekly ? <Text className="rounded-md bg-canvas p-3 leading-5 text-ink">About <Text className="font-extrabold">{money(weekly)}</Text> a week ({f.days.length} days × {f.plates} × {money(meal.price)}) — paid from your wallet first, the rest on delivery.</Text> : null}
      <ErrorNote message={error} />
      <Button title={busy ? 'Starting…' : 'Start my plan'} onPress={save} loading={busy} disabled={busy || !f.days.length || !f.address_id} />
    </Screen>
  );
}
