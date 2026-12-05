import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { useAuth } from '../state';
import { colors, radius, space, type } from '../theme';
import { Button, ErrorNote, Field, Screen } from '../ui';

/**
 * Shown right after a Google sign-up, and on every launch until done: the app opens nothing else
 * until a mobile number is added and checked. The rider needs it, and the person can then log in
 * with the number too.
 */
export default function AddPhoneScreen() {
  const { customer, setCustomer, logout } = useAuth();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [devCode, setDevCode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const send = async () => {
    setError(null);
    setBusy(true);
    try {
      const r = await api.phoneOtp(phone);
      setDevCode(r.dev_code || null);
      setSent(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setError(null);
    setBusy(true);
    try {
      setCustomer(await api.phoneVerify(phone, code)); // the app opens normally once needs_phone is false
    } catch (e) {
      setError(e.message);
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'bottom']} bg={colors.surface} contentStyle={{ flexGrow: 1, paddingTop: space(10) }}>
        <View style={styles.badge}><Text style={styles.badgeText}>1 step left</Text></View>
        <Text style={[type.display, { marginTop: space(4) }]}>
          {customer?.name ? `Hi ${customer.name.split(' ')[0]}, add your mobile number` : 'Add your mobile number'}
        </Text>
        <Text style={[type.small, { marginTop: space(2), fontSize: 15, lineHeight: 21 }]}>
          The rider calls this number when your food arrives. You can also log in with it next time.
        </Text>

        <View style={{ gap: space(4), marginTop: space(8) }}>
          <ErrorNote message={error} />
          {!sent ? (
            <>
              <View style={styles.phoneRow}>
                <Text style={styles.prefix}>+91</Text>
                <Field style={{ flex: 1 }} value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
                  keyboardType="number-pad" autoComplete="tel" placeholder="Mobile number" accessibilityLabel="Mobile number" autoFocus />
              </View>
              <Button title="Send code" onPress={send} loading={busy} disabled={phone.length !== 10} />
            </>
          ) : (
            <>
              <Text style={type.body}>Enter the 6-digit code sent to +91 {phone}</Text>
              <Field value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad"
                autoComplete="sms-otp" textContentType="oneTimeCode" placeholder="6-digit code" accessibilityLabel="6-digit code" autoFocus />
              {devCode ? <Text style={[type.small, { color: colors.info }]}>Test mode: your code is {devCode}</Text> : null}
              <Button title="Verify and continue" onPress={verify} loading={busy} disabled={code.length !== 6} />
              <Pressable onPress={() => { setSent(false); setCode(''); setError(null); }} hitSlop={10}>
                <Text style={styles.link}>Use a different number</Text>
              </Pressable>
            </>
          )}
        </View>

        <Pressable onPress={() => logout()} style={{ marginTop: 'auto', paddingTop: space(8) }} hitSlop={10} accessibilityRole="button">
          <Text style={[styles.link, { color: colors.muted }]}>Log out</Text>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', backgroundColor: colors.chilliTint, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  badgeText: { color: colors.chilli, fontWeight: '800', fontSize: 12.5 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: space(2) },
  prefix: { fontSize: 17, fontWeight: '700', color: colors.ink, paddingHorizontal: space(2) },
  link: { color: colors.chilli, fontWeight: '700', textAlign: 'center' },
});
