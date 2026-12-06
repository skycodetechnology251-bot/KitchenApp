import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { api } from '../api';
import { useAuth } from '../state';
import { mealColors, shadow } from '../theme';
import { Button, ErrorNote, Field, Screen, cx } from '../ui';
import { Bob, Bump, FadeIn, Pressy } from '../motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LoginBanner from '../LoginBanner';
import { googleAvailable, googleIdToken } from '../google';
import { store } from '../storage';

// Shown until the server sends banners from Admin → Banners (and when offline).
const DEFAULT_BANNER = {
  id: 'default',
  title: 'Home-style meals',
  subtitle: 'From the kitchen down the road',
  image_source: require('../../assets/login-banner.png'),
  bg_color: '#E23744',
  text_color: '#FFFFFF',
};

export default function LoginScreen({ navigation, route }) {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const codeRef = useRef(null);
  const reason = route.params?.reason;
  const [banners, setBanners] = useState([]);

  // Banners come from Admin → Banners. Show the last saved ones at once, then refresh.
  useEffect(() => {
    store.get('loginBanners', []).then((saved) => { if (saved?.length) setBanners(saved); });
    api.banners('app_login')
      .then((list) => { setBanners(list); store.set('loginBanners', list); })
      .catch(() => { /* offline: keep the saved or default hero */ });
  }, []);

  const sendCode = async () => {
    setError(null);
    setBusy(true);
    try {
      const r = await api.requestOtp(phone);
      setDevCode(r.dev_code || null);
      setStep('code');
      setTimeout(() => codeRef.current?.focus(), 250);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (value = code) => {
    setError(null);
    setBusy(true);
    try {
      const r = await api.verifyOtp(phone, value);
      await login(r.token, r.customer);
      if (r.customer.needs_profile) navigation.replace('Profile', { firstTime: true });
      else navigation.goBack();
    } catch (e) {
      setError(e.message);
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  const withGoogle = async () => {
    setError(null);
    setBusy('google');
    try {
      const idToken = await googleIdToken();
      if (!idToken) return; // backed out of the account picker
      const r = await api.google(idToken);
      await login(r.token, r.customer);
      // Without a mobile number the app switches to the "add your number" step by itself.
      if (r.customer.needs_phone) return;
      if (r.customer.needs_profile) navigation.replace('Profile', { firstTime: true });
      else navigation.goBack();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const [mode, setMode] = useState('mobile'); // mobile | email
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const withEmail = async () => {
    setError(null);
    setBusy(true);
    try {
      const r = await api.login(email.trim(), password);
      await login(r.token, r.customer);
      navigation.goBack();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const onCode = (v) => {
    const digits = v.replace(/\D/g, '').slice(0, 6);
    setCode(digits);
    if (digits.length === 6) verify(digits);
  };

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']} bg="#fff" contentClassName="grow p-0 pb-0">
        {!reason ? (
          <LoginBanner banners={banners.length ? banners : [DEFAULT_BANNER]} topInset={insets.top} skipLabel="Skip" onSkip={() => navigation.goBack()} />
        ) : (
        <View className="items-center rounded-b-[28px] bg-zred px-5 pb-8" style={{ paddingTop: insets.top + 12 }}>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" hitSlop={12} className="self-end rounded-full bg-black/20 px-3.5 py-1.5">
            <Text className="text-sm font-bold text-white">{reason ? 'Not now' : 'Skip'}</Text>
          </Pressable>
          <View className="mb-6 mt-8 flex-row items-center gap-3" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {Object.values(mealColors).map((c, i) => (
              <Bob key={c} className="items-center justify-center rounded-full bg-white" style={{ width: 56 + (i % 2) * 18, height: 56 + (i % 2) * 18, marginTop: (i % 2) * -18 }}>
                <View className="h-[62%] w-[62%] rounded-full" style={{ backgroundColor: c }} />
              </Bob>
            ))}
          </View>
          <Text className="text-[40px] font-black tracking-tighter text-white">daily table</Text>
          <Text className="mt-2 text-center text-base font-semibold text-white/90">{reason || 'Home-style meals from the kitchen down the road'}</Text>
        </View>
        )}

        <FadeIn className="flex-1 p-5">
        <View className="mt-2 flex-row items-center gap-3"><View className="h-px flex-1 bg-line" /><Text className="text-sm font-bold text-slate">Log in or sign up</Text><View className="h-px flex-1 bg-line" /></View>
        <View className="mt-5 gap-4">
          <ErrorNote message={error} />
          {step === 'phone' && googleAvailable() ? (
            <>
              <Pressy onPress={withGoogle} disabled={!!busy} accessibilityRole="button" accessibilityLabel="Continue with Google"
                className={cx('min-h-[50px] flex-row items-center justify-center gap-3 rounded-md border border-line bg-white', busy && 'opacity-60')}>
                <GoogleMark />
                <Text className="text-base font-bold text-ink">{busy === 'google' ? 'Signing in…' : 'Continue with Google'}</Text>
              </Pressy>
              <View className="flex-row items-center gap-3"><View className="h-px flex-1 bg-line" /><Text className="text-[13px] font-semibold text-faint">or</Text><View className="h-px flex-1 bg-line" /></View>
            </>
          ) : null}
          {step === 'phone' ? (
            <View className="flex-row rounded-md bg-sunk p-1" accessibilityRole="tablist">
              {[['mobile', 'Mobile number'], ['email', 'Email & password']].map(([k, label]) => (
                <Pressable key={k} onPress={() => { setMode(k); setError(null); }} accessibilityRole="tab" accessibilityState={{ selected: mode === k }}
                  className={cx('flex-1 items-center rounded-sm py-[9px]', mode === k && 'bg-white')} style={mode === k ? shadow : null}>
                  <Text className={cx('text-sm font-bold', mode === k ? 'text-ink' : 'text-slate')}>{label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {step === 'phone' && mode === 'email' ? (
            <>
              <Field value={email} onChangeText={setEmail} placeholder="Email" keyboardType="email-address" autoCapitalize="none"
                autoComplete="email" textContentType="emailAddress" accessibilityLabel="Email" />
              <Field value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry autoComplete="password"
                textContentType="password" accessibilityLabel="Password" onSubmitEditing={withEmail} returnKeyType="go" />
              <Button title="Log in" onPress={withEmail} loading={busy === true} disabled={!email.includes('@') || !password || !!busy} />
              <Text className="text-small text-slate">Forgot your password? Log in with your mobile number, then set a new one in Your details.</Text>
            </>
          ) : step === 'phone' ? (
            <>
              <Text className="text-[15px] font-bold text-ink">Your mobile number</Text>
              <View className="min-h-[54px] flex-row items-center rounded-md border border-line bg-white">
                <Text className="border-r border-line px-4 text-[17px] font-bold text-ink">+91</Text>
                <TextInput
                  value={phone}
                  onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
                  keyboardType="number-pad"
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                  placeholder="98765 43210"
                  placeholderTextColor="#9C9C9C"
                  className="min-h-[52px] flex-1 px-4 text-lg font-semibold tracking-wide text-ink"
                  accessibilityLabel="Mobile number"
                  returnKeyType="done"
                  onSubmitEditing={() => phone.length === 10 && sendCode()}
                />
              </View>
              <Button title="Continue" onPress={sendCode} loading={busy === true} disabled={phone.length !== 10 || !!busy} />
              <Text className="text-small text-slate">We’ll send a 6-digit code by SMS — no spam, promise.</Text>
            </>
          ) : (
            <>
              <Text className="text-[15px] font-bold text-ink">Enter the code sent to +91 {phone}</Text>
              <Pressable onPress={() => codeRef.current?.focus()} className="flex-row justify-between gap-2" accessibilityLabel="Code">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <View key={i} className={cx('aspect-[0.9] max-w-[52px] flex-1 items-center justify-center rounded-md bg-white', code.length === i ? 'border-[1.5px] border-zred' : 'border border-line')}>
                    <Bump value={code[i] || ''}><Text className="text-[22px] font-extrabold text-ink">{code[i] || ''}</Text></Bump>
                  </View>
                ))}
              </Pressable>
              <TextInput
                ref={codeRef}
                value={code}
                onChangeText={onCode}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                maxLength={6}
                className="absolute h-px w-px opacity-0"
                accessibilityLabel="6-digit code"
              />
              {devCode ? <Text className="text-small text-info">Test mode: your code is {devCode}</Text> : null}
              <Button title="Log in" onPress={() => verify()} loading={busy === true} disabled={code.length !== 6 || !!busy} />
              <Pressable onPress={() => { setStep('phone'); setCode(''); setError(null); }} hitSlop={10}>
                <Text className="p-2 text-center font-bold text-zred">Change number or send again</Text>
              </Pressable>
            </>
          )}
          <Pressable onPress={() => navigation.navigate('Signup')} hitSlop={10} accessibilityRole="button">
            <Text className="text-center text-body text-ink">New to Daily Table? <Text className="font-extrabold text-zred">Create account</Text></Text>
          </Pressable>
        </View>
        </FadeIn>
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** The four-colour Google "G", drawn with views so no image file is needed. */
function GoogleMark() {
  const q = (c, r) => ({ position: 'absolute', width: 20, height: 20, borderRadius: 10, borderWidth: 3.2, borderColor: 'transparent', [r]: c, transform: [{ rotate: '-45deg' }] });
  return (
    <View className="h-5 w-5" accessibilityElementsHidden>
      <View style={q('#EA4335', 'borderTopColor')} />
      <View style={q('#FBBC05', 'borderLeftColor')} />
      <View style={q('#34A853', 'borderBottomColor')} />
      <View style={q('#4285F4', 'borderRightColor')} />
      <View style={{ position: 'absolute', right: 0, top: 8.4, width: 9, height: 3.2, backgroundColor: '#4285F4' }} />
    </View>
  );
}
