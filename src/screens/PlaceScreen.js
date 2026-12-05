import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { api } from '../api';
import { useAuth, usePlace } from '../state';
import { colors, space, type } from '../theme';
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
        <Text style={[type.title, { marginBottom: space(2) }]}>Two kitchens deliver here</Text>
        <Text style={[type.small, { marginBottom: space(5) }]}>Menus differ a little between kitchens. Pick one; you can change it any time.</Text>
        <View style={{ gap: space(3) }}>
          {choices.branches.map((b, i) => (
            <Card key={b.id} onPress={() => { setPlace({ ...choices.base, branch: { id: b.id, name: b.name } }); navigation.goBack(); }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={type.h2}>{b.name}</Text>
                {i === 0 ? <Pill tone="ok">Nearest</Pill> : null}
              </Row>
              <Text style={type.small}>{b.distance_km} km away · {b.address}</Text>
            </Card>
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={[]}>
      <ErrorNote message={error} />
      <Button title="Use my current location" onPress={useGps} loading={busy === 'gps'} />
      <Text style={[type.small, { textAlign: 'center', marginTop: space(2) }]}>We use it once to find the kitchen that delivers to you.</Text>

      {!isGuest ? (
        <>
          <Divider />
          <Row style={{ justifyContent: 'space-between', marginBottom: space(3) }}>
            <Text style={type.label}>Saved addresses</Text>
            <Pressable onPress={() => navigation.navigate('AddressForm')} hitSlop={10}><Text style={{ color: colors.chilliInk, fontWeight: '700' }}>+ Add</Text></Pressable>
          </Row>
          <View style={{ gap: space(3) }}>
            {addresses.length === 0 ? <Text style={type.small}>No saved addresses yet.</Text> : null}
            {addresses.map((a) => (
              <Card key={a.id} onPress={() => useAddress(a)} accessibilityLabel={`Deliver to ${a.label}`}
                style={place?.addressId === a.id ? { borderColor: colors.ink, borderWidth: 1.5 } : null}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={type.h2}>{a.label}</Text>
                  {a.branch ? <Pill tone="ok">{a.branch.name}</Pill> : <Pill tone="bad">Not served</Pill>}
                </Row>
                <Text style={type.small} numberOfLines={2}>{a.text}</Text>
                {busy === `a${a.id}` ? <Text style={type.small}>Checking…</Text> : null}
              </Card>
            ))}
          </View>
        </>
      ) : null}

      <Divider />
      <Text style={[type.label, { marginBottom: space(3) }]}>Or just look at a kitchen’s menu</Text>
      <View style={{ gap: space(2) }}>
        {branches.map((b) => (
          <Pressable key={b.id} onPress={() => browseKitchen(b)} accessibilityRole="button"
            style={({ pressed }) => [{ paddingVertical: space(3), borderBottomWidth: 1, borderBottomColor: colors.line }, pressed && { opacity: 0.6 }]}>
            <Text style={{ fontWeight: '700', color: colors.ink }}>{b.name}</Text>
            <Text style={type.small} numberOfLines={1}>{b.address}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
