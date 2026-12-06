import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api } from '../api';
import { useAuth } from '../state';
import { BottomBar, Button, ErrorNote, Field, FoodMark, Screen, cx } from '../ui';
import { Pressy } from '../motion';

const CHIP = 'min-h-[42px] flex-row items-center gap-2 rounded-full border-[1.5px] px-4';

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
  const pwOk = newPw.length >= 8;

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
    <View className="flex-1 bg-canvas">
      <Screen edges={[]}>
        {firstTime ? (
          <View className="mb-5">
            <Text className="text-title text-ink">Welcome to Daily Table</Text>
            <Text className="text-small text-slate">A few details so the kitchen knows who it’s cooking for.</Text>
          </View>
        ) : null}
        <ErrorNote message={error} />
        {needsPhone ? (
          <View className="mb-5 gap-3 rounded-lg bg-zred-tint p-4">
            <Text className="text-[17px] font-extrabold text-ink">Add your mobile number</Text>
            <Text className="text-small text-slate">Needed before your first order, so the rider can call you. We’ll check it with a 6-digit code.</Text>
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
                {devCode ? <Text className="text-small text-info">Test mode: your code is {devCode}</Text> : null}
                <Button title="Verify number" onPress={verifyPhone} loading={phoneBusy} disabled={code.length !== 6} />
                <Pressable onPress={() => { setCodeSent(false); setCode(''); }}><Text className="py-1 text-center font-bold text-zred">Change number</Text></Pressable>
              </>
            )}
          </View>
        ) : customer?.phone ? (
          <Text className="mb-4 text-small text-emerald">Mobile: +91 {customer.phone} ✓</Text>
        ) : null}

        <View className="gap-4">
          <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" placeholder="Name for the rider" />
          <Field label="Email (optional)" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />

          <Text className="mt-2 text-sm font-bold text-ink">What do you eat?</Text>
          <View className="flex-row flex-wrap gap-2">
            {DIETS.map(([k, v]) => (
              <Pressy scaleTo={0.94} key={k} onPress={() => setDiet(k)} accessibilityRole="radio" accessibilityState={{ checked: diet === k }}
                className={cx(CHIP, diet === k ? 'border-zred bg-zred' : 'border-line bg-white')}>
                <FoodMark type={k} size={12} /><Text className={cx('font-bold', diet === k ? 'text-white' : 'text-ink')}>{v}</Text>
              </Pressy>
            ))}
          </View>

          <Text className="mt-2 text-sm font-bold text-ink">Anything you can’t eat?</Text>
          <View className="flex-row flex-wrap gap-2">
            {ALLERGENS.map(([k, v]) => {
              const on = allergies.includes(k);
              return (
                <Pressy scaleTo={0.94} key={k} onPress={() => toggle(k)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                  className={cx(CHIP, on ? 'border-zred bg-zred' : 'border-line bg-white')}>
                  <Text className={cx('font-bold', on ? 'text-white' : 'text-ink')}>{on ? '✓ ' : ''}{v}</Text>
                </Pressy>
              );
            })}
          </View>
          <Text className="text-small text-slate">Dishes show what they contain, so you can check before you order.</Text>
        </View>

        {!firstTime ? (
          <View className="mt-6 gap-3 rounded-lg border border-line bg-white p-4">
            <Text className="text-[17px] font-extrabold text-ink">{customer?.has_password ? 'Change password' : 'Log in with email too'}</Text>
            <Text className="text-small text-slate">
              {customer?.has_password ? `You log in with ${customer.email}.` : 'Add a password so you can log in with your email and password, as well as your mobile number.'}
            </Text>
            {!customer?.email ? <Field value={pwEmail} onChangeText={setPwEmail} placeholder="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel="Email" /> : null}
            {customer?.has_password ? <Field value={current} onChangeText={setCurrent} placeholder="Current password" secureTextEntry autoComplete="password" accessibilityLabel="Current password" /> : null}
            <Field value={newPw} onChangeText={(v) => { setNewPw(v); setPwDone(false); }} placeholder="New password" secureTextEntry autoComplete="new-password"
              accessibilityLabel="New password" hint="At least 8 characters." />
            {pwDone ? <Text className="text-small font-bold text-emerald">Password saved. You’re all set.</Text> : null}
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
