import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { API_URL } from '../config';
import { useAuth } from '../state';
import { colors, radius, space, type } from '../theme';
import { Button, Checkbox, ErrorNote, Field, PasswordField, Screen } from '../ui';

const SITE = API_URL.replace(/\/api\/v1$/, '');

/**
 * Sign-up: full name, mobile (checked with a code), optional email.
 * Password + confirm are needed only when an email is given (to log in with email).
 */
export default function SignupScreen({ navigation }) {
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [code, setCode] = useState('');
  const [step, setStep] = useState('details');
  const [devCode, setDevCode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});

  const digits = phone.replace(/\D/g, '');
  const usesEmail = email.trim() !== '';

  const check = () => {
    const e = {};
    if (!name.trim()) e.name = 'Enter your full name.';
    if (!/^[6-9]\d{9}$/.test(digits)) e.phone = 'Enter a 10-digit Indian mobile number.';
    if (usesEmail && !/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Check the email address.';
    if (usesEmail && password.length < 8) e.password = 'Use at least 8 characters.';
    if (usesEmail && password !== confirm) e.confirm = 'The two passwords don’t match.';
    if (!terms) e.terms = 'Please agree to the Terms and Privacy policy.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const body = () => ({
    name: name.trim(),
    phone: digits,
    email: usesEmail ? email.trim() : undefined,
    password: usesEmail ? password : undefined,
    password_confirmation: usesEmail ? confirm : undefined,
    terms: true,
  });

  const start = async () => {
    setError(null);
    if (!check()) return;
    setBusy(true);
    try {
      const r = await api.registerStart(body());
      setDevCode(r.dev_code || null);
      setStep('code');
    } catch (e) {
      setErrors(Object.fromEntries(Object.entries(e.errors || {}).map(([k, v]) => [k === 'password_confirmation' ? 'confirm' : k, Array.isArray(v) ? v[0] : v])));
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setError(null);
    setBusy(true);
    try {
      const r = await api.register({ ...body(), code });
      await login(r.token, r.customer); // the app moves on to the food & health form by itself
    } catch (e) {
      setError(e.message);
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  const formatPhone = (v) => {
    const d = v.replace(/\D/g, '').slice(0, 10);
    return d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d;
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Screen edges={['bottom']} bg={colors.surface}>
        <Text style={type.display}>Create your account</Text>
        <Text style={[type.small, { marginTop: space(1), marginBottom: space(6) }]}>Takes a minute. Next we’ll ask how you like to eat.</Text>
        <ErrorNote message={error} />

        {step === 'details' ? (
          <View style={{ gap: space(5) }}>
            <Field label="Full name *" value={name} onChangeText={setName} placeholder="e.g. Priya" autoComplete="name" textContentType="name"
              error={errors.name} maxLength={80} />

            <View style={{ gap: space(1.5) }}>
              <Text style={styles.label}>Mobile number *</Text>
              <View style={[styles.phoneRow, errors.phone && { borderColor: colors.bad }]}>
                <Text style={styles.prefix}>+91</Text>
                <Field style={{ flex: 1 }} value={phone} onChangeText={(v) => setPhone(formatPhone(v))} placeholder="98410 23456"
                  keyboardType="number-pad" autoComplete="tel" textContentType="telephoneNumber" accessibilityLabel="Mobile number" />
              </View>
              {errors.phone ? <Text style={[type.small, { color: colors.bad }]}>{errors.phone}</Text>
                : <Text style={type.small}>We’ll send a 6-digit code to check it’s your number.</Text>}
            </View>

            <Field label="Email (optional)" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address"
              autoCapitalize="none" autoComplete="email" textContentType="emailAddress" error={errors.email} />

            {usesEmail ? (
              <>
                <PasswordField label="Password *" value={password} onChangeText={setPassword} placeholder="At least 8 characters"
                  autoComplete="new-password" textContentType="newPassword" error={errors.password} />
                <PasswordField label="Confirm password *" value={confirm} onChangeText={setConfirm} placeholder="Type it again"
                  autoComplete="new-password" textContentType="newPassword" error={errors.confirm}
                  hint="Needed only because you added an email, so you can log in with it." />
              </>
            ) : null}

            <View style={{ gap: space(1) }}>
              <Checkbox checked={terms} onChange={setTerms} accessibilityLabel="I agree to the Terms and Privacy policy">
                <Text style={type.body}>
                  I agree to the <Text style={styles.link} onPress={() => Linking.openURL(`${SITE}/legal/terms`)}>Terms</Text> and{' '}
                  <Text style={styles.link} onPress={() => Linking.openURL(`${SITE}/legal/privacy`)}>Privacy policy</Text> *
                </Text>
              </Checkbox>
              {errors.terms ? <Text style={[type.small, { color: colors.bad, marginLeft: 34 }]}>{errors.terms}</Text> : null}
            </View>

            <Button kind="go" title="Create account" onPress={start} loading={busy} />
          </View>
        ) : (
          <View style={{ gap: space(4) }}>
            <Text style={type.body}>Enter the 6-digit code sent to +91 {phone} to finish.</Text>
            <Field value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad"
              autoComplete="sms-otp" textContentType="oneTimeCode" placeholder="6-digit code" accessibilityLabel="6-digit code" autoFocus />
            {devCode ? <Text style={[type.small, { color: colors.info }]}>Test mode: your code is {devCode}</Text> : null}
            <Button kind="go" title="Create account" onPress={finish} loading={busy} disabled={code.length !== 6} />
            <Pressable onPress={() => { setStep('details'); setCode(''); }} hitSlop={10}><Text style={[styles.link, { textAlign: 'center' }]}>Change my details</Text></Pressable>
          </View>
        )}

        <Pressable onPress={() => navigation.goBack()} style={{ marginTop: space(8) }} hitSlop={10} accessibilityRole="link">
          <Text style={[type.body, { textAlign: 'center' }]}>Already have an account? <Text style={[styles.link, { color: colors.chilli }]}>Log in</Text></Text>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '700', color: colors.ink },
  phoneRow: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md },
  prefix: { fontSize: 17, fontWeight: '700', color: colors.ink, paddingRight: space(3) },
  link: { color: colors.go, fontWeight: '700', textDecorationLine: 'underline' },
});
