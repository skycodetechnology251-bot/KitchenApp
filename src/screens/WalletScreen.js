import React, { useCallback, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { money } from '../format';
import { payOnline } from '../payments';
import { useAuth } from '../state';
import { shadow } from '../theme';
import { Button, Card, ErrorNote, Loading, Row, Screen, cx } from '../ui';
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
          <FadeIn>
            <View className="rounded-xl bg-zred p-5" style={shadow}>
              <Text className="font-bold text-white/[0.85]">Daily Table wallet</Text>
              <CountUp className="mt-0.5 text-[44px] font-extrabold tracking-tight text-white" value={Math.round(Number(data.balance))} format={money} />
              <Text className="mt-2 text-[13px] text-white/[0.85]">Used first on every order and meal plan. Refunds land here instantly.</Text>
            </View>
          </FadeIn>

          {p.topup ? (
            <Card className="mt-4 gap-3">
              <Text className="text-h2 text-ink">Add money</Text>
              <Row className="flex-wrap gap-2">
                {PRESETS.map((v) => (
                  <Pressy scaleTo={0.93} key={v} onPress={() => setAmount(String(v))} accessibilityRole="button" accessibilityState={{ selected: n === v }}
                    className={cx('rounded-full px-4 py-2', n === v ? 'border-2 border-zred bg-zred-tint' : 'border border-line')}>
                    <Text className={cx('font-extrabold', n === v ? 'text-zred' : 'text-ink')}>{money(v)}</Text>
                  </Pressy>
                ))}
              </Row>
              <View className="h-[52px] flex-row items-center rounded-md border border-line px-3">
                <Text className="text-lg font-extrabold text-slate">₹</Text>
                <TextInput value={amount} onChangeText={(v) => setAmount(v.replace(/\D/g, '').slice(0, 5))} keyboardType="number-pad"
                  className="flex-1 px-2 text-xl font-extrabold text-ink" accessibilityLabel="Amount" />
              </View>
              <Text className="text-small text-slate">Between {money(p.topup_min)} and {money(p.topup_max)} · UPI, cards or netbanking</Text>
              {note ? <Text className="font-bold text-emerald">{note}</Text> : null}
              <Button title={busy ? 'Opening payment…' : `Add ${money(n)}`} onPress={topup} loading={busy} disabled={busy || n < p.topup_min || n > p.topup_max} />
            </Card>
          ) : (
            <Text className="mt-4 text-small text-slate">Adding money online isn’t switched on yet. Refunds and credits from the kitchen still land here.</Text>
          )}

          <Text className="mb-2 mt-6 text-h2 text-ink">History</Text>
          <Card className="py-1">
            {data.transactions.length === 0 ? <Text className="py-3 text-small text-slate">Nothing here yet — your first refund or top-up shows up here.</Text> : null}
            {data.transactions.map((t, i) => (
              <FadeIn key={t.id} index={i}>
                <Row className={cx('justify-between py-3', i > 0 && 'border-t border-dashed border-line')}>
                  <View className="flex-1">
                    <Text className="font-bold text-ink">{t.description}</Text>
                    <Text className="text-small text-slate">{new Date(t.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</Text>
                  </View>
                  <Text className={cx('font-extrabold', t.type === 'credit' ? 'text-emerald' : 'text-ink')}>
                    {t.type === 'credit' ? '+ ' : '− '}{money(t.amount)}
                  </Text>
                </Row>
              </FadeIn>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
