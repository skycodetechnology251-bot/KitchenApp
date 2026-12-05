import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connectServer } from '../config';
import { colors, radius, space, type } from '../theme';
import { Button, Field } from '../ui';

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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
          <View style={styles.logo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><View style={styles.logoInner} /></View>
          <Text style={[type.display, { textAlign: 'center' }]}>Welcome to Daily Table</Text>
          <Text style={[type.body, styles.lead]}>Enter the website address of your Daily Table kitchen to connect the app.</Text>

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
          <Button title="Connect" onPress={connect} loading={busy} disabled={!address.trim()} kind="go" style={{ marginTop: space(5) }} />
          <View style={styles.note}>
            <Text style={type.small}>The app checks the address is a Daily Table site before it connects. You can change it later in Account.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space(6), paddingTop: space(12), flexGrow: 1 },
  logo: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.chilli, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginBottom: space(5) },
  logoInner: { width: 34, height: 34, borderRadius: 17, borderWidth: 6, borderColor: '#FFE4DC', backgroundColor: '#FFF6F2' },
  lead: { textAlign: 'center', color: colors.muted, marginTop: space(2), marginBottom: space(8) },
  note: { marginTop: space(5), padding: space(3.5), backgroundColor: colors.sunk, borderRadius: radius.md },
});
