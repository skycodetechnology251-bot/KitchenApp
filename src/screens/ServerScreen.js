import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connectServer } from '../config';
import { Button, Field } from '../ui';
import { Bob, FadeIn } from '../motion';

/**
 * First launch of the ready-made APK: which Daily Table site should the app use?
 * The customer types the website address (e.g. dailytable.in); it is checked, then kept on the phone.
 */
export default function ServerScreen({ onConnected }) {
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const connect = async () => {
    setBusy(true);
    setError(null);
    try {
      const info = await connectServer(address);
      onConnected(info);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="grow p-6 pt-12" keyboardShouldPersistTaps="handled">
          <Bob className="mb-5 self-center">
            <View className="h-[72px] w-[72px] items-center justify-center rounded-full bg-zred" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View className="h-[34px] w-[34px] rounded-full border-[6px] border-[#FFE4DC] bg-[#FFF6F2]" />
            </View>
          </Bob>
          <FadeIn>
            <Text className="text-center text-display text-ink">Welcome to Daily Table</Text>
            <Text className="mb-8 mt-2 text-center text-body text-slate">Enter the website address of your Daily Table kitchen to connect the app.</Text>
          </FadeIn>

          <Field
            label="Website address"
            value={address}
            onChangeText={setAddress}
            placeholder="e.g. dailytable.in"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            onSubmitEditing={connect}
            error={error}
            hint="Ask the kitchen if you don't know it. You only do this once."
            accessibilityLabel="Website address"
          />
          <Button title="Connect" onPress={connect} loading={busy} disabled={!address.trim()} className="mt-5" />
          <View className="mt-5 rounded-md bg-sunk p-3.5">
            <Text className="text-small text-slate">The app checks the address is a Daily Table site before it connects. You can change it later in Account.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
