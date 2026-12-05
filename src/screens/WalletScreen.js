import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { money } from '../format';
import { colors, space, type } from '../theme';
import { Card, ErrorNote, Loading, Row, Screen } from '../ui';

export default function WalletScreen() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try { setError(null); setData(await api.wallet()); } catch (e) { setError(e.message); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!data && !error) return <Loading />;

  return (
    <Screen edges={['bottom']}>
      <ErrorNote message={error} onRetry={load} />
      {data ? (
        <>
          <Text style={type.label}>Balance</Text>
          <Text style={{ fontWeight: '800', fontSize: 52, color: colors.ink }}>{money(data.balance)}</Text>
          <Text style={[type.small, { marginBottom: space(6) }]}>
            Wallet money is used first when you order. To add money, pay at any Daily Table kitchen; online top-up is coming soon.
          </Text>

          <Text style={[type.label, { marginBottom: space(2) }]}>History</Text>
          <Card style={{ paddingVertical: space(1) }}>
            {data.transactions.length === 0 ? <Text style={[type.small, { paddingVertical: space(3) }]}>Nothing yet.</Text> : null}
            {data.transactions.map((t, i) => (
              <Row key={t.id} style={{ justifyContent: 'space-between', paddingVertical: space(3), borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: colors.ink }}>{t.description}</Text>
                  <Text style={type.small}>{new Date(t.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</Text>
                </View>
                <Text style={{ fontWeight: '800', color: t.type === 'credit' ? colors.ok : colors.ink }}>
                  {t.type === 'credit' ? '+' : '−'}{money(t.amount)}
                </Text>
              </Row>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
