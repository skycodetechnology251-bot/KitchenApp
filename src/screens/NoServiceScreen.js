import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api';
import { useAuth, usePlace } from '../state';
import { Bob, FadeIn } from '../motion';
import { Button, cx } from '../ui';

/** Nobody delivers to where the phone is. Say so plainly, and offer the ways forward. */
export default function NoServiceScreen({ navigation, route }) {
  const { isGuest } = useAuth();
  const { setPlace } = usePlace();
  const { message, closest } = route.params || {};
  const [addresses, setAddresses] = useState([]);

  useEffect(() => { if (!isGuest) api.addresses().then(setAddresses).catch(() => {}); }, [isGuest]);

  const use = (a) => {
    setPlace({ label: a.label, text: a.text, lat: a.lat, lng: a.lng, addressId: a.id, branch: { id: a.branch.id, name: a.branch.name } });
    navigation.goBack();
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <View className="flex-1 px-6 pt-4">
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Close" className="h-11 w-11 justify-center"><Text className="text-[28px] text-ink">‹</Text></Pressable>
        <Bob className="mt-4 self-center">
          <View className="h-[140px] w-[140px] items-center justify-center rounded-full bg-zred-tint">
            <View className="h-[86px] w-[86px] items-center justify-center rounded-full border-[6px] border-[#F6C9CC] bg-white">
              <View className="h-1.5 w-10 -rotate-[35deg] rounded-sm bg-zred" />
            </View>
          </View>
        </Bob>
        <FadeIn>
          <Text className="mt-6 text-center text-display text-ink">Our kitchens don’t reach here yet</Text>
          <Text className="mt-2 text-center text-body text-slate">
            {closest ? `The nearest one, ${closest.name}, is ${closest.distance_km} km away. We’re opening more kitchens soon.` : (message || 'We’re opening more kitchens soon.')}
          </Text>
        </FadeIn>
        <Button title="Deliver to another address" onPress={() => navigation.replace('Place')} className="mt-6" />
        {closest ? <Button kind="outline" title={`Just browse ${closest.name}’s menu`} className="mt-2.5"
          onPress={() => { setPlace({ label: closest.name, text: 'Browsing only', lat: null, lng: null, addressId: null, browseOnly: true, branch: { id: closest.id, name: closest.name } }); navigation.goBack(); }} /> : null}

        {addresses.length ? (
          <View className="mt-7">
            <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-faint">Your saved addresses</Text>
            {addresses.map((a, i) => (
              <Pressable key={a.id} disabled={!a.branch} onPress={() => use(a)} accessibilityRole="button"
                className={cx('flex-row items-center justify-between py-3.5', i < addresses.length - 1 && 'border-b border-line', !a.branch && 'opacity-60')}>
                <View className="flex-1 pr-3"><Text className="font-bold text-ink">{a.label}</Text><Text className="text-small text-slate" numberOfLines={1}>{a.text}</Text></View>
                <Text className={cx('text-[13px] font-bold', a.branch ? 'text-emerald' : 'text-slate')}>{a.branch ? 'Delivers' : 'Not yet'}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
