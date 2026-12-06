import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { money } from '../format';
import { useAuth, usePlace } from '../state';
import { Button, Card, Empty, Screen, cx } from '../ui';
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
    <Pressable onPress={confirmServer} accessibilityRole="button" className="mt-5 self-center p-2">
      <Text className="text-small text-slate">Connected to {serverHost()} · <Text className="font-bold text-zred">Change</Text></Text>
    </Pressable>
  ) : null;

  if (isGuest) {
    return (
      <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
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

  const items = [
    ['Meal plans', 'We order for you on the days you pick', () => navigation.navigate('Plans')],
    ['Your details', customer?.needs_phone ? 'Add your mobile number' : 'Name, mobile, diet and allergies', () => navigation.navigate('Profile')],
    ['Food & health', 'Food type, allergies, spice, health needs', () => navigation.navigate('Health', { edit: true })],
    ['Saved addresses', 'Home, office and more', () => navigation.navigate('Addresses')],
    ['Delivery location', place ? `${place.label} · ${place.branch.name}` : 'Not set', () => navigation.navigate('Place')],
  ];

  return (
    <Screen>
      <View className="flex-row items-center gap-3">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-zred-tint">
          <Text className="text-2xl font-extrabold text-zred">{(customer?.name || 'Y')[0].toUpperCase()}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-display text-ink" numberOfLines={1}>{customer?.name || 'Your account'}</Text>
          <Text className="text-small text-slate">{customer?.phone ? `+91 ${customer.phone}` : customer?.email || 'Add your mobile number in Your details'}</Text>
        </View>
      </View>

      <FadeIn>
        <Card onPress={() => navigation.navigate('Wallet')} className="mt-6 gap-1 bg-zred" accessibilityLabel="Wallet">
          <Text className="text-xs font-bold uppercase tracking-widest text-[#FFD9D5]">Wallet</Text>
          <CountUp className="text-[40px] font-extrabold text-white" value={Math.round(Number(customer?.wallet_balance || 0))} format={money} />
          <Text className="text-[#FFE7E4]">Used first when you order · See history ›</Text>
        </Card>
      </FadeIn>

      <View className="mt-6 rounded-md border border-line bg-white px-4">
        {items.map(([label, sub, go], i) => (
          <FadeIn key={label} index={i + 1}>
            <Pressable onPress={go} accessibilityRole="button"
              className={cx('min-h-[64px] flex-row items-center py-3 active:opacity-60', i < items.length - 1 && 'border-b border-line')}>
              <View className="flex-1">
                <Text className="text-base font-bold text-ink">{label}</Text>
                <Text className="text-small text-slate" numberOfLines={1}>{sub}</Text>
              </View>
              <Text className="text-[22px] text-faint">›</Text>
            </Pressable>
          </FadeIn>
        ))}
      </View>

      <Button kind="outline" title="Log out" onPress={confirmLogout} className="mt-6" />
      {serverLine}
    </Screen>
  );
}
