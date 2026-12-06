import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { cx } from './ui';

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
    <View className="gap-2"
      accessible accessibilityRole="adjustable" accessibilityLabel={`${label} in ${unit}`}
      accessibilityValue={{ text: shown === null ? 'Not set' : `${shown.toFixed(decimals)} ${unit}` }}
      onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? step : -step)}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}>
      <View className="flex-row items-baseline justify-between">
        <Text className="text-[15px] font-bold text-ink">{label} <Text className="font-medium text-faint">(optional)</Text></Text>
        <View className="flex-row items-baseline gap-1.5">
          {shown === null ? <Text className="text-[15px] font-semibold text-faint">Not set</Text> : <Text className="text-[22px] font-extrabold text-ink">{shown.toFixed(decimals)}</Text>}
          <Text className="text-small text-slate">{unit}</Text>
          {shown !== null ? (
            <Pressable onPress={() => { touched.current = false; setLive(null); onChange(null); }} hitSlop={8}>
              <Text className="text-[13px] text-slate underline">Clear</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View className="h-[68px] justify-center overflow-hidden rounded-md bg-sunk" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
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
                <View key={v} className="h-[68px] w-3 items-center">
                  <View className={cx(isMajor ? 'h-7 w-0.5 bg-[#8E8E96]' : isWhole ? 'h-[18px] w-px bg-[#B5B5BC]' : 'h-3 w-px bg-[#C9C9CF]')} />
                  {isMajor ? <Text className="absolute top-8 w-10 text-center text-xs font-semibold text-slate">{Math.round(v)}</Text> : null}
                </View>
              );
            })}
          </ScrollView>
        ) : null}
        <View pointerEvents="none" className={cx('absolute left-1/2 top-0 -ml-[1.5px] h-[42px] w-[3px] rounded-sm', shown === null ? 'bg-faint' : 'bg-zred')} />
      </View>
    </View>
  );
}
