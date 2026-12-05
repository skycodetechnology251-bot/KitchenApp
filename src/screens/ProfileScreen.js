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

  // Google sign-ins add (and verify) a mobile number here; the rider needs it.
  const needsPhone = !!customer?.needs_phone;
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [devCode, setDevCode] = useState(null);
  const [phoneBusy, setPhoneBusy] = useState(false);

  const sendCode = async () => {
    setError(null);
    setPhoneBusy(true);
    try {
      const r = await api.phoneOtp(phone);
      setDevCode(r.dev_code || null);
      setCodeSent(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setPhoneBusy(false);
    }
  };

  const verifyPhone = async () => {
    setError(null);
    setPhoneBusy(true);
    try {
      setCustomer(await api.phoneVerify(phone, code));
    } catch (e) {
      setError(e.message);
      setCode('');
    } finally {
      setPhoneBusy(false);
    }
  };

  // Email + password login: anyone can add one (e.g. people who joined with mobile or Google).
  const [pwEmail, setPwEmail] = useState('');
  const [current, setCurrent] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwDone, setPwDone] = useState(false);
  const pwOk = newPw.length >= 8 && /[A-Za-z]/.test(newPw) && /\d/.test(newPw);

  const savePassword = async () => {
    setError(null);
    setPwBusy(true);
    try {
      setCustomer(await api.setPassword({ password: newPw, current_password: current || undefined, email: customer?.email ? undefined : pwEmail.trim() }));
      setCurrent('');
      setNewPw('');
      setPwDone(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setPwBusy(false);
    }
  };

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
        {needsPhone ? (
          <View style={styles.phoneCard}>
            <Text style={styles.phoneTitle}>Add your mobile number</Text>
            <Text style={type.small}>Needed before your first order, so the rider can call you. We’ll check it with a 6-digit code.</Text>
            {!codeSent ? (
              <>
                <Field value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))} keyboardType="number-pad"
                  placeholder="10-digit mobile number" autoComplete="tel" accessibilityLabel="Mobile number" />
                <Button title="Send code" onPress={sendCode} loading={phoneBusy} disabled={phone.length !== 10} />
              </>
            ) : (
              <>
                <Field value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad"
                  placeholder={`Code sent to ${phone}`} autoComplete="sms-otp" textContentType="oneTimeCode" accessibilityLabel="6-digit code" />
                {devCode ? <Text style={[type.small, { color: colors.info }]}>Test mode: your code is {devCode}</Text> : null}
                <Button title="Verify number" onPress={verifyPhone} loading={phoneBusy} disabled={code.length !== 6} />
                <Pressable onPress={() => { setCodeSent(false); setCode(''); }}><Text style={styles.link}>Change number</Text></Pressable>
              </>
            )}
          </View>
        ) : customer?.phone ? (
          <Text style={[type.small, { marginBottom: space(4) }]}>Mobile: +91 {customer.phone} ✓</Text>
        ) : null}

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

        {!firstTime ? (
          <View style={styles.pwCard}>
            <Text style={styles.phoneTitle}>{customer?.has_password ? 'Change password' : 'Log in with email too'}</Text>
            <Text style={type.small}>
              {customer?.has_password ? `You log in with ${customer.email}.` : 'Add a password so you can log in with your email and password, as well as your mobile number.'}
            </Text>
            {!customer?.email ? <Field value={pwEmail} onChangeText={setPwEmail} placeholder="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel="Email" /> : null}
            {customer?.has_password ? <Field value={current} onChangeText={setCurrent} placeholder="Current password" secureTextEntry autoComplete="password" accessibilityLabel="Current password" /> : null}
            <Field value={newPw} onChangeText={(v) => { setNewPw(v); setPwDone(false); }} placeholder="New password" secureTextEntry autoComplete="new-password"
              accessibilityLabel="New password" hint="At least 8 characters, with letters and numbers." />
            {pwDone ? <Text style={[type.small, { color: colors.ok, fontWeight: '700' }]}>Password saved.</Text> : null}
            <Button kind="outline" title={customer?.has_password ? 'Change password' : 'Save password'} onPress={savePassword} loading={pwBusy}
              disabled={!pwOk || (customer?.has_password && !current) || (!customer?.email && !pwEmail.includes('@'))} />
          </View>
        ) : null}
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
  phoneCard: { gap: space(3), padding: space(4), borderRadius: radius.lg, backgroundColor: colors.chilliTint, marginBottom: space(5) },
  phoneTitle: { fontSize: 17, fontWeight: '800', color: colors.ink },
  pwCard: { gap: space(3), padding: space(4), borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, marginTop: space(6) },
  link: { color: colors.chilli, fontWeight: '700', textAlign: 'center', paddingVertical: space(1) },
});
