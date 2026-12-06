import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { money } from '../format';
import { useAuth, usePlace } from '../state';
import { colors, radius, space, type } from '../theme';
import { Button, Card, Empty, Screen } from '../ui';
import { CountUp, FadeIn } from '../motion';
import { serverHost } from '../config';
import { useServer } from '../serverContext';

export default function AccountScreen({ navigation }) {
  const { customer, isGuest, logout } = useAuth();
  const { place } = usePlace();
  const { canChange, changeServer } = useServer();
  const confirmServer = () => Alert.alert('Change server?', `You are connected to ${serverHost()}. Changing it logs you out on this phone.`, [
    { text: 'Keep', style: 'cancel' },
    { text: 'Change', style: 'destructive', onPress: () => changeServer() },
  ]);
  const serverLine = canChange ? (
    <Pressable onPress={confirmServer} accessibilityRole="button" style={{ marginTop: space(5), alignSelf: 'center', padding: space(2) }}>
      <Text style={type.small}>Connected to {serverHost()} · <Text style={{ color: colors.chilli, fontWeight: '700' }}>Change</Text></Text>
    </Pressable>
  ) : null;

  if (isGuest) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top']}>
        <Empty title="Hello, hungry!" body="Log in with your mobile number to save addresses, use your wallet and order."
          action={<Button title="Log in" onPress={() => navigation.navigate('Login')} />} />
        {serverLine}
      </SafeAreaView>
    );
  }

  const confirmLogout = () => Alert.alert('Log out?', 'Your basket stays on this phone.', [
    { text: 'Stay', style: 'cancel' },
    { text: 'Log out', style: 'destructive', onPress: () => logout() },
  ]);

  return (
    <Screen>
      <Text style={type.display}>{customer?.name || 'Your account'}</Text>
      <Text style={[type.small, { marginTop: space(1) }]}>{customer?.phone ? `+91 ${customer.phone}` : customer?.email || 'Add your mobile number in Your details'}</Text>

      <Card onPress={() => navigation.navigate('Wallet')} style={styles.wallet} accessibilityLabel="Wallet">
        <Text style={[type.label, { color: '#F6D9CC' }]}>Wallet</Text>
        <CountUp style={styles.balance} value={Math.round(Number(customer?.wallet_balance || 0))} format={money} />
        <Text style={{ color: '#F6D9CC' }}>Used first when you order · See history →</Text>
      </Card>

      <View style={styles.list}>
        <Item label="Meal plans" sub="We order for you on the days you pick" onPress={() => navigation.navigate('Plans')} />
        <Item label="Your details" sub={customer?.needs_phone ? 'Add your mobile number' : 'Name, mobile, diet and allergies'} onPress={() => navigation.navigate('Profile')} />
        <Item label="Food & health" sub="Food type, allergies, spice, health needs" onPress={() => navigation.navigate('Health', { edit: true })} />
        <Item label="Saved addresses" sub="Home, office and more" onPress={() => navigation.navigate('Addresses')} />
        <Item label="Delivery location" sub={place ? `${place.label} · ${place.branch.name}` : 'Not set'} onPress={() => navigation.navigate('Place')} last />
      </View>

      <Button kind="outline" title="Log out" onPress={confirmLogout} style={{ marginTop: space(6) }} />
      {serverLine}
    </Screen>
  );
}

function Item({ label, sub, onPress, last }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.item, !last && styles.itemLine, pressed && { opacity: 0.6 }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink }}>{label}</Text>
        <Text style={type.small} numberOfLines={1}>{sub}</Text>
      </View>
      <Text style={{ color: colors.faint, fontSize: 22 }}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wallet: { marginTop: space(6), backgroundColor: colors.chilli, borderColor: colors.chilli, gap: space(1) },
  balance: { fontWeight: '800', fontSize: 40, color: '#fff' },
  list: { marginTop: space(6), backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, paddingHorizontal: space(4) },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: space(3) },
  itemLine: { borderBottomWidth: 1, borderBottomColor: colors.line },
});
