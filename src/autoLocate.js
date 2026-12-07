import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { api } from './api';
import { usePlace } from './state';

const km = (a, b) => {
  const r = (d) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

/**
 * Once per app start: where is the phone, and which kitchen serves it?
 * - At a saved address (within 150 m)? Use that address.
 * - Moved more than 1 km from the chosen place? Switch to the kitchen that serves where they are now.
 * - Nobody delivers here? Show the "not serviceable" screen.
 * Never asks for location if the customer already picked a place and hasn't allowed GPS.
 * Returns a short note to show ("You're at Home — showing Adyar kitchen") or null.
 */
export function useAutoLocate(navigation) {
  const { place, setPlace, loaded } = usePlace();
  const done = useRef(false);
  const [note, setNote] = useState(null);

  useEffect(() => {
    if (!loaded || done.current) return;
    done.current = true;
    (async () => {
      try {
        let { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted' && !place) ({ status } = await Location.requestForegroundPermissionsAsync());
        if (status !== 'granted') return;
        const pos = (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 }))
          || (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (place?.lat != null && km(place, here) < 0.3) return; // still where they said

        const r = await api.serviceability(here.lat, here.lng);
        if (r.saved_address && r.serviceable) {
          const a = r.saved_address;
          if (place?.addressId !== a.id || place?.branch?.id !== r.branch.id) {
            setPlace({ label: a.label, text: a.text, lat: a.lat, lng: a.lng, addressId: a.id, branch: { id: r.branch.id, name: r.branch.name } });
            setNote(`You're at ${a.label} — showing ${r.branch.name}.`);
          }
          return;
        }
        const moved = !place || place.lat == null || km(place, here) > 1;
        if (!moved) return;
        if (r.serviceable) {
          setPlace({ label: 'Current location', text: 'Near you', lat: here.lat, lng: here.lng, addressId: null, branch: { id: r.branch.id, name: r.branch.name } });
          setNote(`You're near ${r.branch.name} — showing its menu.`);
        } else {
          navigation.navigate('NoService', { message: r.message, closest: r.closest, here });
        }
      } catch { /* location is a convenience; the customer can always pick a place */ }
    })();
  }, [loaded]);

  return note;
}
