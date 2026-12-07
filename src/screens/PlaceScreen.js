import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { api } from '../api';
import { useAuth, usePlace } from '../state';
import { FadeIn } from '../motion';
import { Button, Card, Divider, ErrorNote, Pill, Row, Screen } from '../ui';

/**
 * Choose where to deliver. The kitchen is picked automatically from the location:
 * the nearest open branch that delivers there. If several do, the customer can switch.
 */
export default function PlaceScreen({ navigation }) {
  const { isGuest } = useAuth();
  const { place, setPlace } = usePlace();
  const [addresses, setAddresses] = useState([]);
  const [branches, setBranches] = useState([]);
  const [choices, setChoices] = useState(null); // { base, branches }
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isGuest) api.addresses().then(setAddresses).catch(() => {});
    api.branches().then(setBranches).catch(() => {});
  }, [isGuest]);

  const resolve = useCallback(async (base) => {
    const r = await api.serviceability(base.lat, base.lng);
    if (!r.serviceable && base.label === 'Current location') {
      navigation.navigate('NoService', { message: r.message, closest: r.closest });
      return;
    }
    if (!r.serviceable) {
      setError(`Sorry, our kitchens don’t deliver to ${base.label === 'Current location' ? 'where you are' : base.label} yet. You can still look at a kitchen’s menu below.`);
      return;
    }
    if (r.branches.length > 1) {
      setChoices({ base, branches: r.branches });
      return;
    }
    setPlace({ ...base, branch: { id: r.branch.id, name: r.branch.name } });
    navigation.goBack();
  }, [navigation, setPlace]);

  const useGps = async () => {
    setError(null);
    setBusy('gps');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location is off for Daily Table. Choose a saved address or a kitchen instead.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await resolve({ label: 'Current location', text: 'Near you', lat: pos.coords.latitude, lng: pos.coords.longitude, addressId: null });
    } catch (e) {
      setError(e.message || 'Could not get your location.');
    } finally {
      setBusy(null);
    }
  };

  const useAddress = async (a) => {
    setError(null);
    setBusy(`a${a.id}`);
    try {
      await resolve({ label: a.label, text: a.text, lat: a.lat, lng: a.lng, addressId: a.id });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  const browseKitchen = (b) => {
    setPlace({ label: 'Just browsing', text: b.address, lat: null, lng: null, addressId: null, browseOnly: true, branch: { id: b.id, name: b.name } });
    navigation.goBack();
  };

  if (choices) {
    return (
      <Screen edges={[]}>
        <Text className="mb-2 text-title text-ink">Two kitchens deliver here — lucky you!</Text>
        <Text className="mb-5 text-small text-slate">Menus differ a little between kitchens. Pick one; you can change it any time.</Text>
        <View className="gap-3">
          {choices.branches.map((b, i) => (
            <FadeIn key={b.id} index={i}><Card onPress={() => { setPlace({ ...choices.base, branch: { id: b.id, name: b.name } }); navigation.goBack(); }}>
              <Row className="justify-between">
                <Text className="text-h2 text-ink">{b.name}</Text>
                {i === 0 ? <Pill tone="ok">Nearest</Pill> : null}
              </Row>
              <Text className="text-small text-slate">🛵 {b.distance_km} km away · {b.address}</Text>
            </Card></FadeIn>
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={[]}>
      <ErrorNote message={error} />
      <Button title="Use my current location" onPress={useGps} loading={busy === 'gps'} />
      <Text className="mt-2 text-center text-small text-slate">We use it once to find the kitchen that delivers to you.</Text>

      {!isGuest ? (
        <>
          <Divider />
          <Row className="mb-3 justify-between">
            <Text className="text-xs font-bold uppercase tracking-widest text-faint">Saved addresses</Text>
            <Pressable onPress={() => navigation.navigate('AddressForm')} hitSlop={10}><Text className="font-bold text-zred">+ Add</Text></Pressable>
          </Row>
          <View className="gap-3">
            {addresses.length === 0 ? <Text className="text-small text-slate">No saved addresses yet.</Text> : null}
            {addresses.map((a, ai) => (
              <FadeIn key={a.id} index={ai}><Card onPress={() => useAddress(a)} accessibilityLabel={`Deliver to ${a.label}`}
                className={place?.addressId === a.id ? 'border-[1.5px] border-zred' : ''}>
                <Row className="justify-between">
                  <Text className="text-h2 text-ink">{a.label}</Text>
                  {a.branch ? <Pill tone="ok">{a.branch.name}</Pill> : <Pill tone="bad">Not served</Pill>}
                </Row>
                <Text className="text-small text-slate" numberOfLines={2}>{a.text}</Text>
                {busy === `a${a.id}` ? <Text className="text-small text-zred">Finding your kitchen…</Text> : null}
              </Card></FadeIn>
            ))}
          </View>
        </>
      ) : null}

      <Divider />
      <Text className="mb-3 text-xs font-bold uppercase tracking-widest text-faint">Or just look at a kitchen’s menu</Text>
      <View className="gap-2">
        {branches.map((b) => (
          <Pressable key={b.id} onPress={() => browseKitchen(b)} accessibilityRole="button"
            className="border-b border-line py-3 active:opacity-60">
            <Text className="font-bold text-ink">{b.name}</Text>
            <Text className="text-small text-slate" numberOfLines={1}>{b.address}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
