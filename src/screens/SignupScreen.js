import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, Text, View } from 'react-native';
import { api } from '../api';
import { getSiteUrl } from '../config';
import { useAuth } from '../state';
import { Button, Checkbox, ErrorNote, Field, PasswordField, Screen } from '../ui';
import { FadeIn } from '../motion';

const LINK = 'font-bold text-zred underline';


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
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Screen edges={['bottom']} bg="#fff">
        <FadeIn>
          <Text className="text-display text-ink">Create your account</Text>
          <Text className="mb-6 mt-1 text-small text-slate">Takes a minute. Next we’ll ask how you like to eat.</Text>
        </FadeIn>
        <ErrorNote message={error} />

        {step === 'details' ? (
          <View className="gap-5">
            <Field label="Full name *" value={name} onChangeText={setName} placeholder="e.g. Priya" autoComplete="name" textContentType="name"
              error={errors.name} maxLength={80} />

            <View className="gap-1.5">
              <Text className="text-sm font-bold text-ink">Mobile number *</Text>
              <View className="flex-row items-center">
                <Text className="pr-3 text-[17px] font-bold text-ink">+91</Text>
                <Field className="flex-1" value={phone} onChangeText={(v) => setPhone(formatPhone(v))} placeholder="98410 23456"
                  keyboardType="number-pad" autoComplete="tel" textContentType="telephoneNumber" accessibilityLabel="Mobile number" />
              </View>
              {errors.phone ? <Text className="text-small text-bad">{errors.phone}</Text>
                : <Text className="text-small text-slate">We’ll send a 6-digit code to check it’s your number.</Text>}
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

            <View className="gap-1">
              <Checkbox checked={terms} onChange={setTerms} accessibilityLabel="I agree to the Terms and Privacy policy">
                <Text className="text-body text-ink">
                  I agree to the <Text className={LINK} onPress={() => Linking.openURL(`${getSiteUrl()}/legal/terms`)}>Terms</Text> and{' '}
                  <Text className={LINK} onPress={() => Linking.openURL(`${getSiteUrl()}/legal/privacy`)}>Privacy policy</Text> *
                </Text>
              </Checkbox>
              {errors.terms ? <Text className="ml-[34px] text-small text-bad">{errors.terms}</Text> : null}
            </View>

            <Button kind="go" title="Create account" onPress={start} loading={busy} />
          </View>
        ) : (
          <View className="gap-4">
            <Text className="text-body text-ink">Enter the 6-digit code sent to +91 {phone} to finish.</Text>
            <Field value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad"
              autoComplete="sms-otp" textContentType="oneTimeCode" placeholder="6-digit code" accessibilityLabel="6-digit code" autoFocus />
            {devCode ? <Text className="text-small text-info">Test mode: your code is {devCode}</Text> : null}
            <Button kind="go" title="Create account" onPress={finish} loading={busy} disabled={code.length !== 6} />
            <Pressable onPress={() => { setStep('details'); setCode(''); }} hitSlop={10}><Text className="text-center font-bold text-zred">Change my details</Text></Pressable>
          </View>
        )}

        <Pressable onPress={() => navigation.goBack()} className="mt-8" hitSlop={10} accessibilityRole="link">
          <Text className="text-center text-body text-ink">Already have an account? <Text className="font-bold text-zred">Log in</Text></Text>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}
