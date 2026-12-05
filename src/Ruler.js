import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, type } from './theme';

const TICK = 12; // px between ticks

/**
 * Slide-to-pick ruler (weight in kg, height in cm). Empty ("Not set") until the person drags it.
 * value: number | null. onChange(number | null).
 */
export default function Ruler({ label, unit, min, max, step, major, start, value, onChange }) {
  const [width, setWidth] = useState(0);
  const [live, setLive] = useState(value);
  const touched = useRef(value !== null && value !== undefined);
  const scroller = useRef(null);
  const placed = useRef(false);
  const decimals = step < 1 ? 1 : 0;
  const count = Math.round((max - min) / step);
  const ticks = useMemo(() => Array.from({ length: count + 1 }, (_, i) => +(min + i * step).toFixed(1)), [count, min, step]);
  const toX = (v) => ((v - min) / step) * TICK;
  const fromX = (x) => +Math.min(max, Math.max(min, Math.round(x / TICK) * step + min)).toFixed(1);
  const shown = live === null || live === undefined ? null : live;

  const onScroll = (e) => {
    if (!touched.current) return;
    setLive(fromX(e.nativeEvent.contentOffset.x));
  };
  const settle = (e) => {
    if (!touched.current) return;
    const v = fromX(e.nativeEvent.contentOffset.x);
    setLive(v);
    onChange(v);
  };
  const nudge = (d) => {
    touched.current = true;
    const v = +Math.min(max, Math.max(min, (shown ?? start) + d)).toFixed(1);
    setLive(v);
    onChange(v);
    scroller.current?.scrollTo({ x: toX(v), animated: true });
  };

  return (
    <View style={{ gap: space(2) }}
      accessible accessibilityRole="adjustable" accessibilityLabel={`${label} in ${unit}`}
      accessibilityValue={{ text: shown === null ? 'Not set' : `${shown.toFixed(decimals)} ${unit}` }}
      onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? step : -step)}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}>
      <View style={styles.head}>
        <Text style={styles.label}>{label} <Text style={styles.optional}>(optional)</Text></Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          {shown === null ? <Text style={styles.unset}>Not set</Text> : <Text style={styles.value}>{shown.toFixed(decimals)}</Text>}
          <Text style={type.small}>{unit}</Text>
          {shown !== null ? (
            <Pressable onPress={() => { touched.current = false; setLive(null); onChange(null); }} hitSlop={8}>
              <Text style={styles.clear}>Clear</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.window} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width ? (
          <ScrollView
            ref={scroller}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={TICK}
            decelerationRate="fast"
            contentOffset={{ x: toX(shown ?? start), y: 0 }}
            contentContainerStyle={{ paddingHorizontal: width / 2 - TICK / 2 }}
            scrollEventThrottle={16}
            onContentSizeChange={() => {
              if (placed.current) return;
              placed.current = true;
              scroller.current?.scrollTo({ x: toX(shown ?? start), animated: false });
            }}
            onScrollBeginDrag={() => { touched.current = true; }}
            onScroll={onScroll}
            onMomentumScrollEnd={settle}
            onScrollEndDrag={settle}
          >
            {ticks.map((v) => {
              const isMajor = Math.abs(v % major) < 1e-6;
              const isWhole = Math.abs(v % 1) < 1e-6;
              return (
                <View key={v} style={styles.tick}>
                  <View style={[styles.line, isWhole && styles.mid, isMajor && styles.major]} />
                  {isMajor ? <Text style={styles.num}>{Math.round(v)}</Text> : null}
                </View>
              );
            })}
          </ScrollView>
        ) : null}
        <View pointerEvents="none" style={[styles.needle, shown === null && { backgroundColor: colors.faint }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  label: { fontSize: 15, fontWeight: '700', color: colors.ink },
  optional: { fontWeight: '500', color: colors.faint },
  value: { fontSize: 22, fontWeight: '800', color: colors.ink },
  unset: { fontSize: 15, fontWeight: '600', color: colors.faint },
  clear: { color: colors.muted, textDecorationLine: 'underline', fontSize: 13 },
  window: { height: 68, borderRadius: radius.md, backgroundColor: colors.sunk, overflow: 'hidden', justifyContent: 'center' },
  tick: { width: TICK, height: 68, alignItems: 'center' },
  line: { width: 1, height: 12, backgroundColor: '#C9C9CF' },
  mid: { height: 18, backgroundColor: '#B5B5BC' },
  major: { width: 2, height: 28, backgroundColor: '#8E8E96' },
  num: { position: 'absolute', top: 32, width: 40, textAlign: 'center', fontSize: 12, fontWeight: '600', color: colors.muted },
  needle: { position: 'absolute', left: '50%', marginLeft: -1.5, top: 0, width: 3, height: 42, borderRadius: 2, backgroundColor: colors.go },
});
