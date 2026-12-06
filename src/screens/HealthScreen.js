import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { api } from '../api';
import Ruler from '../Ruler';
import { useAuth } from '../state';
import { FadeIn, Pressy } from '../motion';
import { BottomBar, Button, Checkbox, ErrorNote, FoodMark, Screen, cx } from '../ui';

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
    <KeyboardAvoidingView className="flex-1 bg-white" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={firstTime ? ['top'] : []} bg="#fff" contentClassName="gap-7">
        <FadeIn className="gap-1">
          <Text className="text-display text-ink">Tell us how you eat</Text>
          <Text className="text-body text-slate">We use this to show the right dishes first and flag anything you can’t have. You can change it any time.</Text>
        </FadeIn>

        {/* 1. Food type */}
        <Question title="Food type" required>
          <View className="flex-row gap-2">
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
        <View className="rounded-md bg-canvas p-4">
          <Checkbox checked={consent} onChange={(v) => { setConsent(v); if (!v) setConditions([]); }}>
            I agree to Daily Table using my health details for meal suggestions
          </Checkbox>
        </View>

        {/* 4. Health needs — locked until consent */}
        <Question title="Health needs" hint="tap any that apply">
          {!consent ? <Text className="text-small text-slate">🔒 Tick the box above to add health needs.</Text> : null}
          <View className={consent ? '' : 'opacity-40'} pointerEvents={consent ? 'auto' : 'none'}
            accessibilityState={{ disabled: !consent }}>
            <Pills items={CONDITIONS} selected={conditions} onToggle={toggleIn(conditions, setConditions)} disabled={!consent} />
          </View>
        </Question>

        {/* 5 & 6. Rulers */}
        <Ruler label="Weight" unit="kg" min={30} max={150} step={0.5} major={5} start={60} value={weight} onChange={setWeight} />
        <Ruler label="Height" unit="cm" min={120} max={210} step={1} major={10} start={160} value={height} onChange={setHeight} />

        {/* 7. Spice level */}
        <Question title="Spice level">
          <View className="flex-row gap-2">
            {SPICE.map(([k, label, n]) => (
              <Option key={k} on={spice === k} onPress={() => setSpice(k)} label={label} radio>
                <Text className="text-sm tracking-[-3px]">{'🌶'.repeat(n)}</Text>
              </Option>
            ))}
          </View>
        </Question>

        {/* 8. Dislikes */}
        <Question title="Anything you don’t like?" hint="optional">
          <TextInput value={dislikes} onChangeText={setDislikes} placeholder="e.g. bitter gourd, brinjal" placeholderTextColor="#9C9C9C"
            className="min-h-[60px] rounded-md border border-line p-3 text-[15px] text-ink" style={{ textAlignVertical: 'top' }} multiline maxLength={300} accessibilityLabel="Anything you don’t like?" />
        </Question>

        <ErrorNote message={error} />
      </Screen>

      <BottomBar>
        <Button title="Save" onPress={save} loading={busy === 'save'} disabled={!!busy} />
        {firstTime ? (
          <Pressable onPress={skip} disabled={!!busy} hitSlop={10} className="py-3" accessibilityRole="button">
            <Text className="text-center font-bold text-slate underline">{busy === 'skip' ? 'One moment…' : 'Skip for now'}</Text>
          </Pressable>
        ) : null}
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

function Question({ title, hint, required, children }) {
  return (
    <View className="gap-3">
      <Text className="text-base font-extrabold text-ink" accessibilityRole="header">
        {title}
        {required ? <Text className="text-zred"> *</Text> : null}
        {hint ? <Text className="text-[13.5px] font-medium text-faint">  ({hint})</Text> : null}
      </Text>
      {children}
    </View>
  );
}

function Option({ on, onPress, label, children, radio }) {
  return (
    <Pressy scaleTo={0.95} onPress={onPress} accessibilityRole={radio ? 'radio' : 'button'} accessibilityState={{ checked: on }} accessibilityLabel={label}
      className={cx('flex-1 items-center gap-1.5 rounded-md border-[1.5px] py-3', on ? 'border-zred bg-zred-tint' : 'border-line bg-white')}>
      {children}
      <Text className={cx('text-sm font-bold', on ? 'text-zred-dark' : 'text-ink')}>{label}</Text>
    </Pressy>
  );
}

function Pills({ items, selected, onToggle, disabled }) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {items.map(([k, label]) => {
        const on = selected.includes(k);
        return (
          <Pressy scaleTo={0.93} key={k} onPress={() => onToggle(k)} disabled={disabled} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled }}
            className={cx('rounded-full border-[1.5px] px-3.5 py-[9px]', on ? 'border-zred bg-zred' : 'border-line bg-white')}>
            <Text className={cx('text-sm font-bold', on ? 'text-white' : 'text-ink')}>{on ? '✓ ' : ''}{label}</Text>
          </Pressy>
        );
      })}
    </View>
  );
}
