import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { useAuth } from '../state';
import { colors, space, type } from '../theme';
import { Button, ErrorNote, Field, Screen } from '../ui';

/** Create an account with email and password. The mobile number is checked with a code. */
export default function SignupScreen({ navigation }) {
  const { login } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [code, setCode] = useState('');
  const [step, setStep] = useState('details');
  const [devCode, setDevCode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: k === 'phone' ? v.replace(/\D/g, '').slice(0, 10) : v }));

  const ready = form.name.trim() && /\S+@\S+\.\S+/.test(form.email) && form.phone.length === 10
    && form.password.length >= 8 && /[A-Za-z]/.test(form.password) && /\d/.test(form.password);

  const start = async () => {
    setError(null);
    setBusy(true);
    try {
      const r = await api.registerStart({ ...form, name: form.name.trim(), email: form.email.trim() });
      setDevCode(r.dev_code || null);
      setStep('code');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setError(null);
    setBusy(true);
    try {
      const r = await api.register({ ...form, name: form.name.trim(), email: form.email.trim(), code });
      await login(r.token, r.customer);
      navigation.navigate('Tabs', { screen: 'Today' });
    } catch (e) {
      setError(e.message);
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Screen edges={['bottom']} bg={colors.surface}>
        <Text style={type.display}>Create your account</Text>
        <Text style={[type.small, { marginTop: space(1), marginBottom: space(6) }]}>
          Log in later with your mobile number, your email and password, or Google.
        </Text>
        <ErrorNote message={error} />

        {step === 'details' ? (
          <View style={{ gap: space(4) }}>
            <Field label="Full name" value={form.name} onChangeText={set('name')} autoComplete="name" textContentType="name" />
            <Field label="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
            <Field label="Mobile number" value={form.phone} onChangeText={set('phone')} keyboardType="number-pad" autoComplete="tel" placeholder="10 digits" />
            <Field label="Password" value={form.password} onChangeText={set('password')} secureTextEntry autoComplete="new-password" textContentType="newPassword"
              hint="At least 8 characters, with letters and numbers." />
            <Button title="Send code to my mobile" onPress={start} loading={busy} disabled={!ready} />
          </View>
        ) : (
          <View style={{ gap: space(4) }}>
            <Text style={type.body}>Enter the 6-digit code sent to +91 {form.phone} to finish.</Text>
            <Field value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad"
              autoComplete="sms-otp" textContentType="oneTimeCode" placeholder="6-digit code" accessibilityLabel="6-digit code" autoFocus />
            {devCode ? <Text style={[type.small, { color: colors.info }]}>Test mode: your code is {devCode}</Text> : null}
            <Button title="Create account" onPress={finish} loading={busy} disabled={code.length !== 6} />
            <Pressable onPress={() => { setStep('details'); setCode(''); }} hitSlop={10}><Text style={styles.link}>Change my details</Text></Pressable>
          </View>
        )}

        <Pressable onPress={() => navigation.goBack()} style={{ marginTop: space(8) }} hitSlop={10}>
          <Text style={[type.body, { textAlign: 'center' }]}>Already have an account? <Text style={styles.link}>Log in</Text></Text>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  link: { color: colors.chilli, fontWeight: '700', textAlign: 'center' },
});
