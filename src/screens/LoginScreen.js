import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../api';
import { useAuth } from '../state';
import { colors, mealColors, radius, space, type } from '../theme';
import { Button, ErrorNote, Field, Screen } from '../ui';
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
  bg_color: '#E03C31',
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
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']} bg={colors.surface} contentStyle={{ flexGrow: 1, padding: 0 }}>
        {!reason ? (
          <LoginBanner banners={banners.length ? banners : [DEFAULT_BANNER]} topInset={insets.top} skipLabel="Skip" onSkip={() => navigation.goBack()} />
        ) : (
        <View style={[styles.hero, { paddingTop: insets.top + space(3) }]}>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" hitSlop={12} style={styles.skipBtn}>
            <Text style={styles.skip}>{reason ? 'Not now' : 'Skip'}</Text>
          </Pressable>
          <View style={styles.plates} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {Object.values(mealColors).map((c, i) => (
              <View key={c} style={[styles.plate, { width: 56 + (i % 2) * 18, height: 56 + (i % 2) * 18, marginTop: (i % 2) * -18 }]}>
                <View style={[styles.food, { backgroundColor: c }]} />
              </View>
            ))}
          </View>
          <Text style={styles.brand}>daily table</Text>
          <Text style={styles.tagline}>{reason || 'Home-style meals from the kitchen down the road'}</Text>
        </View>
        )}

        <View style={{ padding: space(5), flex: 1 }}>
        <View style={styles.orRow}><View style={styles.orLine} /><Text style={styles.orText}>Log in or sign up</Text><View style={styles.orLine} /></View>
        <View style={{ gap: space(4), marginTop: space(5) }}>
          <ErrorNote message={error} />
          {step === 'phone' && googleAvailable() ? (
            <>
              <Pressable onPress={withGoogle} disabled={!!busy} accessibilityRole="button" accessibilityLabel="Continue with Google"
                style={({ pressed }) => [styles.google, pressed && { opacity: 0.85 }, busy && { opacity: 0.6 }]}>
                <GoogleMark />
                <Text style={styles.googleText}>{busy === 'google' ? 'Signing in…' : 'Continue with Google'}</Text>
              </Pressable>
              <View style={styles.orRow}><View style={styles.orLine} /><Text style={styles.orSmall}>or</Text><View style={styles.orLine} /></View>
            </>
          ) : null}
          {step === 'phone' ? (
            <View style={styles.tabs} accessibilityRole="tablist">
              {[['mobile', 'Mobile number'], ['email', 'Email & password']].map(([k, label]) => (
                <Pressable key={k} onPress={() => { setMode(k); setError(null); }} accessibilityRole="tab" accessibilityState={{ selected: mode === k }}
                  style={[styles.tab, mode === k && styles.tabOn]}>
                  <Text style={[styles.tabText, mode === k && { color: colors.ink }]}>{label}</Text>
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
              <Text style={type.small}>Forgot your password? Log in with your mobile number, then set a new one in Your details.</Text>
            </>
          ) : step === 'phone' ? (
            <>
              <Text style={styles.label}>Your mobile number</Text>
              <View style={styles.phoneRow}>
                <Text style={styles.prefix}>+91</Text>
                <TextInput
                  value={phone}
                  onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
                  keyboardType="number-pad"
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                  placeholder="98765 43210"
                  placeholderTextColor={colors.faint}
                  style={styles.phone}
                  accessibilityLabel="Mobile number"
                  returnKeyType="done"
                  onSubmitEditing={() => phone.length === 10 && sendCode()}
                />
              </View>
              <Button title="Continue" onPress={sendCode} loading={busy === true} disabled={phone.length !== 10 || !!busy} />
              <Text style={type.small}>We’ll send a 6-digit code by SMS.</Text>
            </>
          ) : (
            <>
              <Text style={styles.label}>Enter the code sent to +91 {phone}</Text>
              <Pressable onPress={() => codeRef.current?.focus()} style={styles.boxes} accessibilityLabel="Code">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <View key={i} style={[styles.box, code.length === i && styles.boxActive]}>
                    <Text style={styles.boxText}>{code[i] || ''}</Text>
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
                style={styles.hiddenInput}
                accessibilityLabel="6-digit code"
              />
              {devCode ? <Text style={[type.small, { color: colors.info }]}>Test mode: your code is {devCode}</Text> : null}
              <Button title="Log in" onPress={() => verify()} loading={busy === true} disabled={code.length !== 6 || !!busy} />
              <Pressable onPress={() => { setStep('phone'); setCode(''); setError(null); }} hitSlop={10}>
                <Text style={styles.link}>Change number or send again</Text>
              </Pressable>
            </>
          )}
          <Pressable onPress={() => navigation.navigate('Signup')} hitSlop={10} accessibilityRole="button">
            <Text style={[type.body, { textAlign: 'center' }]}>New to Daily Table? <Text style={{ color: colors.chilli, fontWeight: '800' }}>Create account</Text></Text>
          </Pressable>
        </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** The four-colour Google "G", drawn with views so no image file is needed. */
function GoogleMark() {
  const q = (c, r) => ({ position: 'absolute', width: 20, height: 20, borderRadius: 10, borderWidth: 3.2, borderColor: 'transparent', [r]: c, transform: [{ rotate: '-45deg' }] });
  return (
    <View style={{ width: 20, height: 20 }} accessibilityElementsHidden>
      <View style={q('#EA4335', 'borderTopColor')} />
      <View style={q('#FBBC05', 'borderLeftColor')} />
      <View style={q('#34A853', 'borderBottomColor')} />
      <View style={q('#4285F4', 'borderRightColor')} />
      <View style={{ position: 'absolute', right: 0, top: 8.4, width: 9, height: 3.2, backgroundColor: '#4285F4' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  google: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, minHeight: 50, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  googleText: { fontSize: 16, fontWeight: '700', color: colors.ink },
  orSmall: { color: colors.faint, fontSize: 13, fontWeight: '600' },
  tabs: { flexDirection: 'row', backgroundColor: colors.sunk, borderRadius: radius.md, padding: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: radius.sm },
  tabOn: { backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  tabText: { fontWeight: '700', color: colors.muted, fontSize: 14 },
  hero: { backgroundColor: colors.chilli, paddingHorizontal: space(5), paddingBottom: space(8), borderBottomLeftRadius: 28, borderBottomRightRadius: 28, alignItems: 'center' },
  skipBtn: { alignSelf: 'flex-end', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.18)' },
  skip: { color: '#fff', fontWeight: '700', fontSize: 14 },
  plates: { flexDirection: 'row', alignItems: 'center', gap: space(3), marginTop: space(8), marginBottom: space(6) },
  plate: { borderRadius: 999, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  food: { width: '62%', height: '62%', borderRadius: 999 },
  brand: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: -1 },
  tagline: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '600', textAlign: 'center', marginTop: space(2) },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: space(3), marginTop: space(2) },
  orLine: { flex: 1, height: 1, backgroundColor: colors.line },
  orText: { color: colors.muted, fontWeight: '700', fontSize: 14 },
  label: { fontSize: 15, fontWeight: '700', color: colors.ink },
  phoneRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface, minHeight: 54 },
  prefix: { paddingHorizontal: space(4), fontSize: 17, fontWeight: '700', color: colors.ink, borderRightWidth: 1, borderRightColor: colors.line },
  phone: { flex: 1, fontSize: 18, fontWeight: '600', letterSpacing: 0.5, paddingHorizontal: space(4), color: colors.ink, minHeight: 52 },
  boxes: { flexDirection: 'row', gap: space(2), justifyContent: 'space-between' },
  box: { flex: 1, aspectRatio: 0.9, maxWidth: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  boxActive: { borderColor: colors.chilli, borderWidth: 1.5 },
  boxText: { fontSize: 22, fontWeight: '800', color: colors.ink },
  hiddenInput: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  link: { color: colors.chilli, fontWeight: '700', textAlign: 'center', padding: space(2) },
});
