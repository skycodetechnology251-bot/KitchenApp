import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { useAuth } from '../state';
import { colors, radius, space, type } from '../theme';
import { BottomBar, Button, ErrorNote, Field, FoodMark, Screen } from '../ui';

const DIETS = [['veg', 'Veg'], ['egg', 'Veg + egg'], ['non_veg', 'Non-veg']];
const ALLERGENS = [['milk', 'Milk'], ['gluten', 'Gluten'], ['peanut', 'Peanut'], ['tree_nuts', 'Tree nuts'], ['sesame', 'Sesame'],
  ['soy', 'Soy'], ['egg', 'Egg'], ['fish', 'Fish'], ['shellfish', 'Shellfish'], ['mustard', 'Mustard']];

export default function ProfileScreen({ navigation, route }) {
  const { customer, setCustomer } = useAuth();
  const firstTime = route.params?.firstTime;
  const [name, setName] = useState(customer?.name || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [diet, setDiet] = useState(customer?.diet || null);
  const [allergies, setAllergies] = useState(customer?.allergies || []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const toggle = (a) => setAllergies((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]));

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const me = await api.updateMe({ name: name.trim(), email: email.trim() || null, diet, allergies });
      setCustomer(me);
      navigation.goBack();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Screen edges={[]}>
        {firstTime ? (
          <View style={{ marginBottom: space(5) }}>
            <Text style={type.title}>Welcome to Daily Table</Text>
            <Text style={type.small}>A few details so the kitchen knows who it’s cooking for.</Text>
          </View>
        ) : null}
        <ErrorNote message={error} />
        <View style={{ gap: space(4) }}>
          <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" placeholder="Name for the rider" />
          <Field label="Email (optional)" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />

          <Text style={styles.label}>What do you eat?</Text>
          <View style={styles.chips}>
            {DIETS.map(([k, v]) => (
              <Pressable key={k} onPress={() => setDiet(k)} accessibilityRole="radio" accessibilityState={{ checked: diet === k }}
                style={[styles.chip, diet === k && styles.chipOn]}>
                <FoodMark type={k} size={12} /><Text style={[styles.chipText, diet === k && { color: '#fff' }]}>{v}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Anything you can’t eat?</Text>
          <View style={styles.chips}>
            {ALLERGENS.map(([k, v]) => {
              const on = allergies.includes(k);
              return (
                <Pressable key={k} onPress={() => toggle(k)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                  style={[styles.chip, on && styles.chipOn]}>
                  <Text style={[styles.chipText, on && { color: '#fff' }]}>{v}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={type.small}>Dishes show what they contain, so you can check before you order.</Text>
        </View>
      </Screen>
      <BottomBar>
        <Button title={firstTime ? 'Start ordering' : 'Save'} onPress={save} loading={busy} disabled={!name.trim()} />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '700', color: colors.ink, marginTop: space(2) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingHorizontal: space(4), borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontWeight: '700', color: colors.ink },
});
