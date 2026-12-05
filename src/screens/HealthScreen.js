import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../api';
import Ruler from '../Ruler';
import { useAuth } from '../state';
import { colors, radius, space, type } from '../theme';
import { BottomBar, Button, Checkbox, ErrorNote, FoodMark, Screen } from '../ui';

const DIETS = [['veg', 'Vegetarian'], ['egg', 'Eggetarian'], ['non_veg', 'Non-veg']];
const ALLERGIES = [['peanut', 'Peanut'], ['tree_nuts', 'Tree nuts'], ['milk', 'Milk'], ['gluten', 'Gluten'],
  ['sesame', 'Sesame'], ['soy', 'Soy'], ['egg', 'Egg'], ['shellfish', 'Shellfish']];
const CONDITIONS = [['diabetes', 'Diabetes'], ['high_bp', 'High blood pressure'], ['high_cholesterol', 'High cholesterol'],
  ['thyroid', 'Thyroid'], ['pcos', 'PCOS'], ['heart_care', 'Heart care'], ['weight_management', 'Weight management']];
const SPICE = [['mild', 'Mild', 1], ['medium', 'Medium', 2], ['spicy', 'Spicy', 3]];

/**
 * Food & health form. Shown once right after sign-up (Save or Skip for now),
 * and later from Account → Food & health to edit.
 */
export default function HealthScreen({ navigation, route }) {
  const { customer, setCustomer } = useAuth();
  const firstTime = !route?.params?.edit;
  const h = customer?.health || {};
  const [diet, setDiet] = useState(h.diet || null);
  const [allergies, setAllergies] = useState(h.allergies || []);
  const [consent, setConsent] = useState(!!h.consent);
  const [conditions, setConditions] = useState(h.conditions || []);
  const [weight, setWeight] = useState(h.weight_kg ?? null);
  const [height, setHeight] = useState(h.height_cm ?? null);
  const [spice, setSpice] = useState(h.spice_level || 'medium');
  const [dislikes, setDislikes] = useState(h.dislikes || '');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const toggleIn = (list, setList) => (k) => setList(list.includes(k) ? list.filter((x) => x !== k) : [...list, k]);

  const done = (me) => {
    setCustomer(me); // on first run, the app opens normally once needs_health is false
    if (!firstTime) navigation.goBack();
  };

  const save = async () => {
    if (!diet) { setError('Choose a food type: Vegetarian, Eggetarian or Non-veg.'); return; }
    setError(null);
    setBusy('save');
    try {
      done(await api.saveHealth({
        diet, allergies, consent, conditions: consent ? conditions : [],
        weight_kg: weight, height_cm: height, spice_level: spice, dislikes: dislikes.trim() || null,
      }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  const skip = async () => {
    setBusy('skip');
    try { done(await api.skipHealth()); } catch (e) { setError(e.message); } finally { setBusy(null); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.surface }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={firstTime ? ['top'] : []} bg={colors.surface} contentStyle={{ gap: space(7) }}>
        <View style={{ gap: space(1) }}>
          <Text style={type.display}>Tell us how you eat</Text>
          <Text style={[type.small, { fontSize: 15, lineHeight: 21 }]}>We use this to show the right dishes first and flag anything you can’t have. You can change it any time.</Text>
        </View>

        {/* 1. Food type */}
        <Question title="Food type" required>
          <View style={styles.seg}>
            {DIETS.map(([k, label]) => (
              <Option key={k} on={diet === k} onPress={() => setDiet(k)} label={label} radio>
                <FoodMark type={k} size={15} />
              </Option>
            ))}
          </View>
        </Question>

        {/* 2. Allergies */}
        <Question title="Allergies" hint="tap any that apply">
          <Pills items={ALLERGIES} selected={allergies} onToggle={toggleIn(allergies, setAllergies)} />
        </Question>

        {/* 3. Consent */}
        <View style={styles.consent}>
          <Checkbox checked={consent} onChange={(v) => { setConsent(v); if (!v) setConditions([]); }}>
            I agree to Daily Table using my health details for meal suggestions
          </Checkbox>
        </View>

        {/* 4. Health needs — locked until consent */}
        <Question title="Health needs" hint="tap any that apply">
          {!consent ? <Text style={type.small}>🔒 Tick the box above to add health needs.</Text> : null}
          <View style={!consent && { opacity: 0.4 }} pointerEvents={consent ? 'auto' : 'none'}
            accessibilityState={{ disabled: !consent }}>
            <Pills items={CONDITIONS} selected={conditions} onToggle={toggleIn(conditions, setConditions)} disabled={!consent} />
          </View>
        </Question>

        {/* 5 & 6. Rulers */}
        <Ruler label="Weight" unit="kg" min={30} max={150} step={0.5} major={5} start={60} value={weight} onChange={setWeight} />
        <Ruler label="Height" unit="cm" min={120} max={210} step={1} major={10} start={160} value={height} onChange={setHeight} />

        {/* 7. Spice level */}
        <Question title="Spice level">
          <View style={styles.seg}>
            {SPICE.map(([k, label, n]) => (
              <Option key={k} on={spice === k} onPress={() => setSpice(k)} label={label} radio>
                <Text style={{ fontSize: 14, letterSpacing: -3 }}>{'🌶'.repeat(n)}</Text>
              </Option>
            ))}
          </View>
        </Question>

        {/* 8. Dislikes */}
        <Question title="Anything you don’t like?" hint="optional">
          <TextInput value={dislikes} onChangeText={setDislikes} placeholder="e.g. bitter gourd, brinjal" placeholderTextColor={colors.faint}
            style={styles.text} multiline maxLength={300} accessibilityLabel="Anything you don’t like?" />
        </Question>

        <ErrorNote message={error} />
      </Screen>

      <BottomBar>
        <Button kind="go" title="Save" onPress={save} loading={busy === 'save'} disabled={!!busy} />
        {firstTime ? (
          <Pressable onPress={skip} disabled={!!busy} hitSlop={10} style={{ paddingVertical: space(3) }} accessibilityRole="button">
            <Text style={styles.skip}>{busy === 'skip' ? 'One moment…' : 'Skip for now'}</Text>
          </Pressable>
        ) : null}
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

function Question({ title, hint, required, children }) {
  return (
    <View style={{ gap: space(3) }}>
      <Text style={styles.q} accessibilityRole="header">
        {title}
        {required ? <Text style={{ color: colors.chilli }}> *</Text> : null}
        {hint ? <Text style={styles.hint}>  ({hint})</Text> : null}
      </Text>
      {children}
    </View>
  );
}

function Option({ on, onPress, label, children, radio }) {
  return (
    <Pressable onPress={onPress} accessibilityRole={radio ? 'radio' : 'button'} accessibilityState={{ checked: on }} accessibilityLabel={label}
      style={[styles.opt, on && styles.optOn]}>
      {children}
      <Text style={[styles.optText, on && { color: colors.goDark }]}>{label}</Text>
    </Pressable>
  );
}

function Pills({ items, selected, onToggle, disabled }) {
  return (
    <View style={styles.pills}>
      {items.map(([k, label]) => {
        const on = selected.includes(k);
        return (
          <Pressable key={k} onPress={() => onToggle(k)} disabled={disabled} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled }}
            style={[styles.pill, on && styles.pillOn]}>
            <Text style={[styles.pillText, on && { color: '#fff' }]}>{on ? '✓ ' : ''}{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  q: { fontSize: 16, fontWeight: '800', color: colors.ink },
  hint: { fontSize: 13.5, fontWeight: '500', color: colors.faint },
  seg: { flexDirection: 'row', gap: space(2) },
  opt: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: space(3), borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line },
  optOn: { borderColor: colors.go, backgroundColor: colors.goTint },
  optText: { fontWeight: '700', color: colors.ink, fontSize: 14 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  pill: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line },
  pillOn: { backgroundColor: colors.go, borderColor: colors.go },
  pillText: { fontWeight: '700', color: colors.ink, fontSize: 14 },
  consent: { padding: space(4), borderRadius: radius.md, backgroundColor: colors.paper },
  text: { minHeight: 60, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: space(3), fontSize: 15, color: colors.ink, textAlignVertical: 'top' },
  skip: { textAlign: 'center', color: colors.muted, fontWeight: '700', textDecorationLine: 'underline' },
});
