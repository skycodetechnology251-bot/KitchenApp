import React, { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { usePlace } from '../state';
import { Button, Card, Empty, ErrorNote, Loading, Pill, Row, Screen } from '../ui';
import { FadeIn } from '../motion';

export default function AddressesScreen({ navigation }) {
  const { place, setPlace } = usePlace();
  const [list, setList] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try { setError(null); setList(await api.addresses()); } catch (e) { setError(e.message); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const remove = (a) => Alert.alert(`Remove ${a.label}?`, a.text, [
    { text: 'Keep', style: 'cancel' },
    {
      text: 'Remove', style: 'destructive', onPress: async () => {
        try {
          await api.deleteAddress(a.id);
          if (place?.addressId === a.id) setPlace(null);
          load();
        } catch (e) { setError(e.message); }
      },
    },
  ]);

  if (!list && !error) return <Loading />;

  return (
    <Screen edges={['bottom']}>
      <ErrorNote message={error} onRetry={load} />
      {list && list.length === 0 ? <Empty title="Where do you eat?" body="Save home and office — ordering takes seconds after that." /> : null}
      <View className="gap-3">
        {(list || []).map((a, ai) => (
          <FadeIn key={a.id} index={ai}>
            <Card className="gap-2">
              <Row className="justify-between">
                <Text className="text-h2 text-ink">{a.label}</Text>
                {a.branch ? <Pill tone="ok">{a.branch.name}</Pill> : <Pill tone="bad">No kitchen delivers here</Pill>}
              </Row>
              <Text className="text-small text-slate">{a.text}</Text>
              <Row className="border-t border-dashed border-line pt-3">
                <Button small kind="outline" title="Edit" onPress={() => navigation.navigate('AddressForm', { address: a })} />
                <Button small kind="ghost" title="Remove" onPress={() => remove(a)} />
              </Row>
            </Card>
          </FadeIn>
        ))}
      </View>
      <Button title="+ Add an address" onPress={() => navigation.navigate('AddressForm')} className="mt-5" />
    </Screen>
  );
}
