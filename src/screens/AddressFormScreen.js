import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { api } from '../api';
import { colors, radius, space, type } from '../theme';
import { BottomBar, Button, ErrorNote, Field, Pill, Row, Screen } from '../ui';

const LABELS = ['Home', 'Office', 'Other'];

/**
 * Add or edit an address. The pin comes from the phone's GPS: stand at the door and tap
 * "Use where I am". The street lines are pre-filled from the map where possible.
 */
export default function AddressFormScreen({ navigation, route }) {
  const editing = route.params?.address;
  const [label, setLabel] = useState(editing?.label || 'Home');
  const [line1, setLine1] = useState(editing?.line1 || '');
  const [line2, setLine2] = useState(editing?.line2 || '');
  const [landmark, setLandmark] = useState(editing?.landmark || '');
  const [coords, setCoords] = useState(editing ? { lat: editing.lat, lng: editing.lng } : null);
  const [served, setServed] = useState(editing?.branch?.name || null);
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const locate = async () => {
    setError(null);
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Turn on location for Daily Table so the rider can find your door.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setCoords(c);
      try {
        const [g] = await Location.reverseGeocodeAsync({ latitude: c.lat, longitude: c.lng });
        if (g && !line2) setLine2([g.street, g.district || g.subregion, g.city].filter(Boolean).join(', '));
      } catch { /* geocoding is a nice-to-have */ }
      const s = await api.serviceability(c.lat, c.lng);
      setServed(s.serviceable ? s.branch.name : false);
    } catch (e) {
      setError(e.message || 'Could not get your location.');
    } finally {
      setLocating(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    const body = { label, line1: line1.trim(), line2: line2.trim() || null, landmark: landmark.trim() || null, ...coords };
    try {
      if (editing) await api.updateAddress(editing.id, body);
      else await api.addAddress(body);
      navigation.goBack();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Screen edges={[]}>
        <ErrorNote message={error} />

        <View style={styles.pinCard}>
          <Text style={type.h2}>{coords ? 'Pin saved' : 'Where is the door?'}</Text>
          <Text style={type.small}>{coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : 'Stand at the entrance and use your location. The kitchen uses this pin to deliver.'}</Text>
          {served ? <Pill tone="ok">{served} delivers here</Pill> : served === false ? <Pill tone="bad">No kitchen delivers here yet</Pill> : null}
          <Button small kind={coords ? 'outline' : 'dark'} title={coords ? 'Update pin' : 'Use where I am'} onPress={locate} loading={locating} style={{ alignSelf: 'flex-start' }} />
        </View>

        <View style={{ gap: space(4), marginTop: space(5) }}>
          <Row>
            {LABELS.map((l) => (
              <Pressable key={l} onPress={() => setLabel(l)} accessibilityRole="radio" accessibilityState={{ checked: label === l }}
                style={[styles.chip, label === l && styles.chipOn]}>
                <Text style={[styles.chipText, label === l && { color: '#fff' }]}>{l}</Text>
              </Pressable>
            ))}
          </Row>
          <Field label="Flat, house no., building" value={line1} onChangeText={setLine1} placeholder="Flat 4B, Lotus Apartments" />
          <Field label="Street and area" value={line2} onChangeText={setLine2} placeholder="LB Road, Adyar" />
          <Field label="Landmark (optional)" value={landmark} onChangeText={setLandmark} placeholder="Opposite the park" />
        </View>
      </Screen>
      <BottomBar>
        <Button title="Save address" onPress={save} loading={busy} disabled={!coords || !line1.trim()} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pinCard: { gap: space(2), padding: space(4), borderRadius: radius.md, backgroundColor: colors.sunk },
  chip: { minHeight: 42, paddingHorizontal: space(5), borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontWeight: '700', color: colors.ink },
});
