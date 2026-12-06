import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { money } from '../format';
import { payOnline } from '../payments';
import { useAuth } from '../state';
import { colors, radius, shadow, space, type } from '../theme';
import { Button, Card, ErrorNote, Loading, Row, Screen } from '../ui';
import { CountUp, FadeIn, Pressy } from '../motion';

const PRESETS = [200, 500, 1000, 2000];

export default function WalletScreen() {
  const { refresh } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [amount, setAmount] = useState('500');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);

  const load = useCallback(async () => {
    try { setError(null); setData(await api.wallet()); } catch (e) { setError(e.message); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!data && !error) return <Loading />;
  const p = data?.payments || {};
  const n = Number(amount) || 0;

  const topup = async () => {
    setBusy(true); setError(null); setNote(null);
    try {
      const r = await api.topup(n);
      const res = await payOnline(r.payment_url, r.payment);
      if (res.status === 'paid' || res.status === 'wallet') { setNote(`${money(n)} added. Happy eating!`); refresh().catch(() => {}); }
      else if (res.status === 'pending') setNote('Still confirming the payment — it shows here in a minute.');
      else setNote('Payment not finished — no money was taken.');
      load();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <Screen edges={['bottom']}>
      <ErrorNote message={error} onRetry={load} />
      {data ? (
        <>
          <View style={styles.hero}>
            <Text style={styles.heroLabel}>Wallet balance</Text>
            <CountUp style={styles.heroBig} value={Math.round(Number(data.balance))} format={money} />
            <Text style={styles.heroSmall}>Used first on every order and meal plan. Refunds land here instantly.</Text>
          </View>

          {p.topup ? (
            <Card style={{ marginTop: space(4), gap: space(3) }}>
              <Text style={type.h2}>Add money</Text>
              <Row style={{ gap: space(2), flexWrap: 'wrap' }}>
                {PRESETS.map((v) => (
                  <Pressy scaleTo={0.93} key={v} onPress={() => setAmount(String(v))} accessibilityRole="button" accessibilityState={{ selected: n === v }}
                    style={[styles.preset, n === v && styles.presetOn]}>
                    <Text style={[styles.presetText, n === v && { color: colors.chilli }]}>{money(v)}</Text>
                  </Pressy>
                ))}
              </Row>
              <View style={styles.amountBox}>
                <Text style={styles.rupee}>₹</Text>
                <TextInput value={amount} onChangeText={(v) => setAmount(v.replace(/\D/g, '').slice(0, 5))} keyboardType="number-pad" style={styles.amount} accessibilityLabel="Amount" />
              </View>
              <Text style={type.small}>Between {money(p.topup_min)} and {money(p.topup_max)} · UPI, cards or netbanking</Text>
              {note ? <Text style={{ color: colors.ok, fontWeight: '700' }}>{note}</Text> : null}
              <Button title={busy ? 'Opening payment…' : `Add ${money(n)}`} onPress={topup} loading={busy} disabled={busy || n < p.topup_min || n > p.topup_max} />
            </Card>
          ) : (
            <Text style={[type.small, { marginTop: space(4) }]}>Adding money online isn’t switched on yet. Refunds and credits from the kitchen still land here.</Text>
          )}

          <Text style={[type.h2, { marginTop: space(6), marginBottom: space(2) }]}>History</Text>
          <Card style={{ paddingVertical: space(1) }}>
            {data.transactions.length === 0 ? <Text style={[type.small, { paddingVertical: space(3) }]}>Nothing here yet — your first refund or top-up shows up here.</Text> : null}
            {data.transactions.map((t, i) => (
              <FadeIn key={t.id} index={i}><Row style={{ justifyContent: 'space-between', paddingVertical: space(3), borderTopWidth: i ? 1 : 0, borderTopColor: colors.line, borderStyle: 'dashed' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: colors.ink }}>{t.description}</Text>
                  <Text style={type.small}>{new Date(t.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</Text>
                </View>
                <Text style={{ fontWeight: '800', color: t.type === 'credit' ? colors.ok : colors.ink }}>
                  {t.type === 'credit' ? '+' : '−'}{money(t.amount)}
                </Text>
              </Row></FadeIn>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.chilli, borderRadius: radius.xl, padding: space(5), ...shadow },
  heroLabel: { color: 'rgba(255,255,255,0.85)', fontWeight: '700' },
  heroBig: { color: '#fff', fontSize: 44, fontWeight: '800', letterSpacing: -1, marginTop: 2 },
  heroSmall: { color: 'rgba(255,255,255,0.85)', marginTop: space(2), fontSize: 13 },
  preset: { paddingHorizontal: space(4), paddingVertical: space(2), borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  presetOn: { borderColor: colors.chilli, borderWidth: 2, backgroundColor: colors.chilliTint },
  presetText: { fontWeight: '800', color: colors.ink },
  amountBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: space(3), height: 52 },
  rupee: { fontSize: 18, fontWeight: '800', color: colors.muted },
  amount: { flex: 1, fontSize: 20, fontWeight: '800', color: colors.ink, paddingHorizontal: space(2) },
});
