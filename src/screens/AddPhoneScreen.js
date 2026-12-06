import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import { api } from '../api';
import { useAuth } from '../state';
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
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'bottom']} bg="#fff" contentClassName="grow pt-10">
        <View className="self-start rounded-full bg-zred-tint px-2.5 py-1"><Text className="text-[12.5px] font-extrabold text-zred">1 step left</Text></View>
        <Text className="mt-4 text-display text-ink">
          {customer?.name ? `Hi ${customer.name.split(' ')[0]}, add your mobile number` : 'Add your mobile number'}
        </Text>
        <Text className="mt-2 text-body text-slate">
          The rider calls this number when your food arrives. You can also log in with it next time.
        </Text>

        <View className="mt-8 gap-4">
          <ErrorNote message={error} />
          {!sent ? (
            <>
              <View className="flex-row items-center gap-2">
                <Text className="px-2 text-[17px] font-bold text-ink">+91</Text>
                <Field className="flex-1" value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
                  keyboardType="number-pad" autoComplete="tel" placeholder="Mobile number" accessibilityLabel="Mobile number" autoFocus />
              </View>
              <Button title="Send code" onPress={send} loading={busy} disabled={phone.length !== 10} />
            </>
          ) : (
            <>
              <Text className="text-body text-ink">Enter the 6-digit code sent to +91 {phone}</Text>
              <Field value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad"
                autoComplete="sms-otp" textContentType="oneTimeCode" placeholder="6-digit code" accessibilityLabel="6-digit code" autoFocus />
              {devCode ? <Text className="text-small text-info">Test mode: your code is {devCode}</Text> : null}
              <Button title="Verify and continue" onPress={verify} loading={busy} disabled={code.length !== 6} />
              <Pressable onPress={() => { setSent(false); setCode(''); setError(null); }} hitSlop={10}>
                <Text className="text-center font-bold text-zred">Use a different number</Text>
              </Pressable>
            </>
          )}
        </View>

        <Pressable onPress={() => logout()} className="mt-auto pt-8" hitSlop={10} accessibilityRole="button">
          <Text className="text-center font-bold text-slate">Log out</Text>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}
