import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, Text, View } from 'react-native';
import { cssInterop } from 'nativewind';

/**
 * Small, purposeful motion built on React Native's Animated (native driver, no extra packages).
 * Every effect turns itself off when the phone's "Reduce motion" setting is on.
 */

let reduced = false;
AccessibilityInfo.isReduceMotionEnabled?.().then((v) => { reduced = !!v; }).catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => { reduced = !!v; });
export const reduceMotion = () => reduced;

/** Content rises into place: lists stagger in, one card after another. */
export function FadeIn({ index = 0, delay = 0, distance = 14, style, className, children }) {
  const v = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) return;
    Animated.timing(v, { toValue: 1, duration: 360, delay: delay + Math.min(index, 8) * 55, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, []);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  return <Animated.View className={className} style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
// Let Tailwind classes style the animated wrappers too.
cssInterop(Animated.View, { className: 'style' });
cssInterop(Animated.Text, { className: 'style' });
cssInterop(AnimatedPressable, { className: 'style' });

/** A Pressable that gives a little under the thumb (springs to 97%). Same props as Pressable. */
export function Pressy({ children, style, scaleTo = 0.97, onPressIn, onPressOut, ...props }) {
  const s = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);
  const to = (x) => { if (!reduced) Animated.spring(s, { toValue: x, speed: 40, bounciness: x === 1 ? 8 : 0, useNativeDriver: true }).start(); };
  const state = { pressed };
  return (
    <AnimatedPressable {...props}
      onPressIn={(e) => { setPressed(true); to(scaleTo); onPressIn?.(e); }}
      onPressOut={(e) => { setPressed(false); to(1); onPressOut?.(e); }}
      style={[typeof style === 'function' ? style(state) : style, { transform: [{ scale: s }] }]}>
      {typeof children === 'function' ? children(state) : children}
    </AnimatedPressable>
  );
}

/** Pops (scale 1 → 1.18 → 1) whenever `value` changes — counts, totals, toggles. */
export function Bump({ value, children, style, className, amount = 1.18, mount = false }) {
  const s = useRef(new Animated.Value(1)).current;
  const first = useRef(!mount);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduced) return;
    s.setValue(amount);
    Animated.spring(s, { toValue: 1, speed: 18, bounciness: 14, useNativeDriver: true }).start();
  }, [value]);
  return <Animated.View className={className} style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>;
}

/** Slides up from below on mount: the floating cart bar, bottom sheets. */
export function SlideUp({ children, style, className }) {
  const v = useRef(new Animated.Value(reduced ? 0 : 120)).current;
  useEffect(() => { if (!reduced) Animated.spring(v, { toValue: 0, speed: 14, bounciness: 6, useNativeDriver: true }).start(); }, []);
  return <Animated.View className={className} style={[style, { transform: [{ translateY: v }] }]}>{children}</Animated.View>;
}

/** Endless soft pulse (a live dot, the current step). */
export function Pulse({ style, className, children, min = 0.35, duration = 900 }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: min, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, []);
  return <Animated.View className={className} style={[style, { opacity: v }]}>{children}</Animated.View>;
}

/** Gentle float, for the empty-state plate. */
export function Bob({ children, style, className }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, []);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const rotate = v.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] });
  return <Animated.View className={className} style={[style, { transform: [{ translateY }, { rotate }] }]}>{children}</Animated.View>;
}

/** Grey placeholder blocks that shimmer while the menu loads. */
export function Skeleton({ style }) {
  return <Pulse min={0.45} duration={700} style={[{ backgroundColor: '#ECECEC', borderRadius: 10 }, style]} />;
}

/** Counts a number up to its value (wallet balance). */
export function CountUp({ value, format = (n) => String(n), style, className, duration = 700 }) {
  const [shown, setShown] = useState(reduced ? value : 0);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) { setShown(value); return; }
    const from = shown;
    v.setValue(0);
    const id = v.addListener(({ value: t }) => setShown(Math.round(from + (value - from) * t)));
    Animated.timing(v, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => setShown(value));
    return () => v.removeListener(id);
  }, [value]);
  return <Text className={className} style={style}>{format(shown)}</Text>;
}

/** Grows a progress bar segment from 0 to full width. */
export function GrowBar({ on, style, delay = 0 }) {
  const v = useRef(new Animated.Value(on && !reduced ? 0 : on ? 1 : 0)).current;
  useEffect(() => {
    if (!on) { v.setValue(0); return; }
    if (reduced) { v.setValue(1); return; }
    Animated.timing(v, { toValue: 1, duration: 500, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [on]);
  const width = v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return <View style={[style, { overflow: 'hidden' }]}><Animated.View style={{ width, height: '100%', backgroundColor: '#fff', borderRadius: 4 }} /></View>;
}

/** "Order placed" moment: a green tick that springs in with a ring bursting out. */
export function Celebrate({ size = 72, color = '#267E3E' }) {
  const s = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    Animated.parallel([
      Animated.spring(s, { toValue: 1, speed: 10, bounciness: 16, useNativeDriver: true }),
      Animated.timing(ring, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, []);
  const ringScale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.9] });
  const ringOpacity = ring.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.6, 0] });
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Order placed">
      <Animated.View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: '#fff', opacity: ringOpacity, transform: [{ scale: ringScale }] }} />
      <Animated.View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', transform: [{ scale: s }] }}>
        <Text style={{ color, fontSize: size * 0.5, fontWeight: '900', marginTop: -2 }}>✓</Text>
      </Animated.View>
    </View>
  );
}
