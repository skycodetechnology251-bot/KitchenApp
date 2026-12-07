import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { api } from '../api';
import { shadow } from '../theme';
import { BottomBar, Button, ErrorNote, Field, Pill, Row, Screen, SelectField, cx } from '../ui';
import { FadeIn, Pressy } from '../motion';

const LABELS = ['Home', 'Work', 'Other'];
let LOCATIONS = null; // cached Country → State → City lists

/**
 * Add or edit an address: GPS pin first (fills street, area, city, state and pincode), then the full postal address
 * the rider needs — house/flat, street, landmark, pincode, city, state, country.
 */
export default function AddressFormScreen({ navigation, route }) {
  const editing = route.params?.address;
  const [label, setLabel] = useState(editing?.label || 'Home');
  const [line1, setLine1] = useState(editing?.line1 || '');
  const [line2, setLine2] = useState(editing?.line2 || '');
  const [landmark, setLandmark] = useState(editing?.landmark || '');
  const [pincode, setPincode] = useState(editing?.pincode || '');
  const [country, setCountry] = useState(editing?.country || 'India');
  const [state, setState] = useState(editing?.state || '');
  const [city, setCity] = useState(editing?.city || '');
  const [locations, setLocations] = useState(LOCATIONS);
  const [coords, setCoords] = useState(editing ? { lat: editing.lat, lng: editing.lng } : null);
  const [served, setServed] = useState(editing?.branch?.name || null);
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!LOCATIONS) api.locations().then((l) => { LOCATIONS = l; setLocations(l); }).catch(() => {});
    if (!editing) locate(); // new address: start with where the phone is
  }, []);

  const states = Object.keys(locations?.[country] || {});
  const cities = locations?.[country]?.[state] || [];

  const fillFrom = (g) => {
    if (!g) return;
    if (g.street || g.area) setLine2((v) => v || [g.street, g.area].filter(Boolean).join(', '));
    if (g.pincode) setPincode((v) => v || g.pincode);
    if (g.state) setState((v) => v || g.state);
    if (g.city) setCity((v) => v || g.city);
    if (g.country) setCountry((v) => v || g.country);
  };

  async function locate() {
    setError(null);
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Turn on location for Daily Table so the rider can find your door — or type the address below.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setCoords(c);
      // Street, city, state and pincode: Google (if the kitchen set a Maps key), else the phone's own lookup.
      let g = await api.reverseGeocode(c.lat, c.lng).catch(() => ({}));
      if (!g?.city) {
        try {
          const [p] = await Location.reverseGeocodeAsync({ latitude: c.lat, longitude: c.lng });
          if (p) g = { street: p.street, area: p.district || p.subregion, city: p.city, state: p.region, pincode: p.postalCode, country: p.country };
        } catch { /* typing it is fine */ }
      }
      fillFrom(g);
      const s = await api.serviceability(c.lat, c.lng);
      setServed(s.serviceable ? s.branch.name : false);
    } catch (e) {
      setError(e.message || 'Could not get your location.');
    } finally {
      setLocating(false);
    }
  }

  const save = async () => {
    const e = {};
    if (!line1.trim()) e.line1 = 'Add the flat or house number and building.';
    if (!line2.trim()) e.line2 = 'Add the street and area.';
    if (!/^\d{6}$/.test(pincode)) e.pincode = 'Pincode is 6 digits.';
    if (!city) e.city = 'Choose the city.';
    if (!state) e.state = 'Choose the state.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setError(null);
    const body = { label, line1: line1.trim(), line2: line2.trim(), landmark: landmark.trim() || null, pincode, city, state, country, ...coords };
    try {
      if (editing) await api.updateAddress(editing.id, body);
      else await api.addAddress(body);
      navigation.goBack();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-canvas" behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Screen edges={[]}>
        <ErrorNote message={error} />

        <FadeIn>
          <View className="gap-2 rounded-md bg-white p-4" style={shadow}>
            <Text className="text-h2 text-ink">{coords ? 'Pin is on your door' : 'Where is the door?'}</Text>
            <Text className="text-small text-slate">{locating ? 'Finding you…' : coords ? 'We filled what we could from GPS. Check it and add the flat number.' : 'Stand at the entrance and use your location, or type the address.'}</Text>
            {served ? <Pill tone="ok">{served} delivers here</Pill> : served === false ? <Pill tone="bad">No kitchen delivers here yet</Pill> : null}
            <Button small kind={coords ? 'outline' : 'dark'} title={coords ? '◎ Update with current location' : '◎ Use current location'} onPress={locate} loading={locating} className="self-start" />
          </View>
        </FadeIn>

        <View className="mt-5 gap-4">
          <Field label="House / flat no. & building *" value={line1} onChangeText={setLine1} placeholder="Flat 4B, Lotus Apartments" error={errors.line1} />
          <Field label="Street & area *" value={line2} onChangeText={setLine2} placeholder="2nd Main Rd, Gandhi Nagar" error={errors.line2} />
          <Field label="Landmark" value={landmark} onChangeText={setLandmark} placeholder="e.g. opposite Adyar Ananda Bhavan" />
          <Row className="items-start gap-3">
            <Field label="Pincode *" className="flex-1" value={pincode} onChangeText={(v) => setPincode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" placeholder="600020" error={errors.pincode} />
            <SelectField label="City *" className="flex-1" value={city} options={cities.length ? cities : (city ? [city] : [])} onChange={setCity} placeholder={state ? 'Choose' : 'State first'} error={errors.city} />
          </Row>
          <Row className="items-start gap-3">
            <SelectField label="State *" className="flex-1" value={state} options={states} onChange={(v) => { setState(v); setCity(''); }} error={errors.state} />
            <SelectField label="Country *" className="flex-1" value={country} options={Object.keys(locations || { India: 1 })} onChange={(v) => { setCountry(v); setState(''); setCity(''); }} />
          </Row>
          <View className="gap-1.5">
            <Text className="text-sm font-bold text-ink">Save as</Text>
            <Row>
              {LABELS.map((l) => (
                <Pressy scaleTo={0.94} key={l} onPress={() => setLabel(l)} accessibilityRole="radio" accessibilityState={{ checked: label === l }}
                  className={cx('min-h-[42px] justify-center rounded-full border-[1.5px] px-5', label === l ? 'border-zred bg-zred' : 'border-line bg-white')}>
                  <Text className={cx('font-bold', label === l ? 'text-white' : 'text-ink')}>{l}</Text>
                </Pressy>
              ))}
            </Row>
          </View>
        </View>
      </Screen>
      <BottomBar>
        <Button title="Save address" onPress={save} loading={busy} disabled={!coords} />
        {!coords ? <Text className="mt-2 text-center text-small text-slate">Use current location once, so the rider has the pin.</Text> : null}
      </BottomBar>
    </KeyboardAvoidingView>
  );
}
