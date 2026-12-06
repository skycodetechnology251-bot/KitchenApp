import React from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { money } from './format';
import { colors, mealColor, radius, shadow, space, type } from './theme';
import { Bob, Bump, Pressy, Skeleton } from './motion';

export function Screen({ children, scroll = true, edges = ['top'], contentStyle, refreshControl, bg = colors.paper }) {
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: bg }]} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={[styles.content, contentStyle]} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1 }, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }) {
  const body = <View style={[styles.card, style]}>{children}</View>;
  if (!onPress) return body;
  return (
    <Pressy onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      {body}
    </Pressy>
  );
}

export function Button({ title, onPress, kind = 'primary', loading, disabled, style, small, right }) {
  const k = kinds[kind];
  const off = disabled || loading;
  return (
    <Pressy
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy: !!loading }}
      style={({ pressed }) => [
        styles.btn, small && styles.btnSmall, { backgroundColor: k.bg, borderColor: k.border },
        off && { opacity: 0.45 }, pressed && { opacity: 0.85 }, style,
      ]}
    >
      {loading ? <ActivityIndicator color={k.fg} /> : (
        <>
          <Text style={[styles.btnText, small && { fontSize: 14 }, { color: k.fg }]}>{title}</Text>
          {right ? <Text style={[styles.btnText, { color: k.fg }]}>{right}</Text> : null}
        </>
      )}
    </Pressy>
  );
}

const kinds = {
  primary: { bg: colors.chilli, fg: '#fff', border: colors.chilli },
  green: { bg: colors.ok, fg: '#fff', border: colors.ok },
  go: { bg: colors.go, fg: '#fff', border: colors.go },
  dark: { bg: colors.ink, fg: '#fff', border: colors.ink },
  outline: { bg: colors.surface, fg: colors.chilli, border: colors.chilli },
  plain: { bg: colors.surface, fg: colors.ink, border: colors.line },
  ghost: { bg: 'transparent', fg: colors.chilli, border: 'transparent' },
  danger: { bg: colors.surface, fg: colors.bad, border: colors.line },
};

export function Field({ label, hint, error, style, ...props }) {
  return (
    <View style={[{ gap: space(1.5) }, style]}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput placeholderTextColor={colors.faint} style={[styles.input, error && { borderColor: colors.bad }]} {...props} />
      {error ? <Text style={[type.small, { color: colors.bad }]}>{error}</Text> : hint ? <Text style={type.small}>{hint}</Text> : null}
    </View>
  );
}

/** Text field with a Show / Hide button for passwords. */
export function PasswordField({ label, hint, error, value, onChangeText, placeholder, autoComplete = 'password', ...props }) {
  const [shown, setShown] = React.useState(false);
  return (
    <View style={{ gap: space(1.5) }}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <View>
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.faint}
          secureTextEntry={!shown} autoCapitalize="none" autoCorrect={false} autoComplete={autoComplete}
          style={[styles.input, { paddingRight: 76 }, error && { borderColor: colors.bad }]} accessibilityLabel={label || placeholder} {...props} />
        <Pressable onPress={() => setShown(!shown)} hitSlop={8} accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'} style={styles.pwToggle}>
          <Text style={styles.pwToggleText}>{shown ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>
      {error ? <Text style={[type.small, { color: colors.bad }]}>{error}</Text> : hint ? <Text style={type.small}>{hint}</Text> : null}
    </View>
  );
}

/** Square checkbox with a label (label can contain links). */
export function Checkbox({ checked, onChange, children, accessibilityLabel }) {
  return (
    <Pressable onPress={() => onChange(!checked)} accessibilityRole="checkbox" accessibilityState={{ checked: !!checked }} accessibilityLabel={accessibilityLabel}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space(3) }} hitSlop={6}>
      <View style={[styles.box, checked && styles.boxOn]}>{checked ? <Text style={styles.boxTick}>✓</Text> : null}</View>
      <View style={{ flex: 1 }}>{typeof children === 'string' ? <Text style={type.body}>{children}</Text> : children}</View>
    </Pressable>
  );
}

/** Rounded search bar with a red magnifier, as in food-delivery apps. */
export function SearchBar({ value, onChangeText, placeholder, onPress, autoFocus }) {
  const inner = (
    <View style={styles.search}>
      <View style={styles.searchIcon} accessibilityElementsHidden>
        <View style={styles.searchRing} /><View style={styles.searchHandle} />
      </View>
      {onPress ? <Text style={styles.searchPlaceholder} numberOfLines={1}>{placeholder}</Text> : (
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.faint}
          style={styles.searchInput} autoFocus={autoFocus} returnKeyType="search" accessibilityLabel="Search dishes" />
      )}
      {value ? <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityLabel="Clear search"><Text style={{ color: colors.faint, fontSize: 18 }}>✕</Text></Pressable> : null}
    </View>
  );
  return onPress ? <Pressable onPress={onPress} accessibilityRole="search">{inner}</Pressable> : inner;
}

/** Filter chip, outlined; filled light red when on. */
export function Chip({ label, on, onPress, left }) {
  return (
    <Pressy scaleTo={0.94} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      style={[styles.chip, on && styles.chipOn]}>
      {left}
      <Text style={[styles.chipText, on && { color: colors.chilli }]}>{label}</Text>
      {on ? <Text style={{ color: colors.chilli, fontSize: 12, marginLeft: 2 }}>✕</Text> : null}
    </Pressy>
  );
}

/** Centred section header with hairlines either side: ── WHAT’S COOKING ── */
export function SectionTitle({ children, style }) {
  return (
    <View style={[styles.section, style]} accessibilityRole="header">
      <View style={styles.sectionLine} />
      <Text style={styles.sectionText}>{children}</Text>
      <View style={styles.sectionLine} />
    </View>
  );
}

export function Pill({ tone = 'neutral', children, solid }) {
  const t = tones[tone];
  return (
    <View style={[styles.pill, { backgroundColor: solid ? t.fg : t.bg }]}>
      <Text style={[styles.pillText, { color: solid ? '#fff' : t.fg }]}>{children}</Text>
    </View>
  );
}

const tones = {
  ok: { bg: colors.okTint, fg: colors.ok },
  warn: { bg: colors.warnTint, fg: colors.warn },
  bad: { bg: colors.badTint, fg: colors.bad },
  info: { bg: colors.infoTint, fg: colors.info },
  red: { bg: colors.chilliTint, fg: colors.chilli },
  neutral: { bg: colors.sunk, fg: colors.muted },
};

export const statusTone = (s) => ({ placed: 'warn', confirmed: 'info', preparing: 'info', out_for_delivery: 'info', delivered: 'ok', cancelled: 'bad' }[s] || 'neutral');

/** Veg = green square with dot; non-veg = red square with triangle; egg = amber. */
export function FoodMark({ type: t, size = 14 }) {
  const c = t === 'non_veg' ? colors.bad : t === 'egg' ? '#D98A00' : colors.ok;
  const label = t === 'non_veg' ? 'Non-veg' : t === 'egg' ? 'Egg' : 'Veg';
  const inner = size / 2.4;
  return (
    <View accessibilityLabel={label} style={{ width: size, height: size, borderWidth: 1.4, borderColor: c, borderRadius: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
      {t === 'non_veg' ? (
        <View style={{ width: 0, height: 0, borderLeftWidth: inner / 1.6, borderRightWidth: inner / 1.6, borderBottomWidth: inner, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: c }} />
      ) : <View style={{ width: inner, height: inner, borderRadius: size, backgroundColor: c }} />}
    </View>
  );
}

export function MealDot({ slug, size = 10 }) {
  return <View style={{ width: size, height: size, borderRadius: size, backgroundColor: mealColor(slug) }} />;
}

const PLACEHOLDER_TONES = ['#F3C27A', '#E9A06B', '#D97A5B', '#C6D59A', '#E5C9A0', '#B9C7E8'];

/** Dish photo, or a warm coloured tile with the dish initial when there is no photo yet. */
export function DishImage({ uri, name = '?', style }) {
  if (uri) return <Image source={{ uri }} style={[{ backgroundColor: colors.sunk }, style]} accessibilityIgnoresInvertColors />;
  const tone = PLACEHOLDER_TONES[(name.charCodeAt(0) + name.length) % PLACEHOLDER_TONES.length];
  return (
    <View style={[{ backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Text style={{ fontSize: 34, fontWeight: '800', color: 'rgba(255,255,255,0.85)' }}>{name[0]}</Text>
    </View>
  );
}

/**
 * The ADD button that sits on the bottom edge of a dish photo.
 * Empty: white with red "ADD +". In basket: red "− 2 +".
 */
export function AddButton({ value, onChange, max = 20, label, disabled }) {
  if (disabled) {
    return <View style={[styles.addBtn, { borderColor: colors.line }]}><Text style={[styles.addText, { color: colors.faint, fontSize: 13 }]}>Closed</Text></View>;
  }
  if (!value) {
    return (
      <Pressy scaleTo={0.92} onPress={() => onChange(1)} accessibilityRole="button" accessibilityLabel={`Add ${label}`}
        style={styles.addBtn}>
        <Text style={styles.addText}>ADD</Text>
        <Text style={styles.addPlus}>+</Text>
      </Pressy>
    );
  }
  return (
    <Bump mount amount={1.12}><View style={[styles.addBtn, styles.addOn]} accessibilityLabel={`${value} ${label} in cart`}>
      <Pressable hitSlop={8} onPress={() => onChange(value - 1)} accessibilityRole="button" accessibilityLabel="One less" style={styles.stepBtn}>
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Bump value={value}><Text style={styles.stepValue}>{value}</Text></Bump>
      <Pressable hitSlop={8} onPress={() => onChange(value + 1)} disabled={value >= max} accessibilityRole="button" accessibilityLabel="One more"
        style={[styles.stepBtn, value >= max && { opacity: 0.4 }]}>
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View></Bump>
  );
}

/** Heart on a dish photo: saves it to favourites. Pops when tapped. */
export function HeartButton({ on, onPress, label, style }) {
  return (
    <Pressy scaleTo={0.85} onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      accessibilityLabel={on ? `Remove ${label} from favourites` : `Save ${label} to favourites`} style={[styles.heart, style]}>
      <Bump value={on} amount={1.4}><Text style={{ fontSize: 17, color: on ? colors.chilli : '#fff', marginTop: 1 }}>{on ? '♥' : '♡'}</Text></Bump>
    </Pressy>
  );
}

/** Green rating pill (4.3 ★), or "New" until a dish has a few ratings. */
export function RatingPill({ dish, large }) {
  if (dish?.rating == null) {
    return <View style={styles.newPill}><Text style={styles.newText}>New</Text></View>;
  }
  return (
    <View style={[styles.ratePill, large && { paddingHorizontal: 8, paddingVertical: 4 }]} accessibilityLabel={`Rated ${dish.rating} from ${dish.rating_count} ratings`}>
      <Text style={[styles.rateText, large && { fontSize: 14 }]}>{dish.rating.toFixed(1)} ★</Text>
    </View>
  );
}

/** Blue→gold offer ribbon for dishes cheaper than usual today. */
export function OfferRibbon({ amount, style }) {
  if (!amount) return null;
  return (
    <View style={[styles.offer, style]}>
      <View style={styles.offerGold} />
      <Text style={styles.offerText}>{money(amount)} OFF today</Text>
    </View>
  );
}

/** Small outlined stepper used inside the cart list. */
export function Stepper({ value, onChange, max = 20, label }) {
  return (
    <View style={styles.miniStep} accessibilityLabel={`${value} ${label}`}>
      <Pressable hitSlop={8} onPress={() => onChange(value - 1)} accessibilityRole="button" accessibilityLabel="One less" style={styles.miniBtn}>
        <Text style={styles.miniText}>−</Text>
      </Pressable>
      <Text style={[styles.miniText, { minWidth: 18, textAlign: 'center' }]}>{value}</Text>
      <Pressable hitSlop={8} onPress={() => onChange(value + 1)} disabled={value >= max} accessibilityRole="button" accessibilityLabel="One more"
        style={[styles.miniBtn, value >= max && { opacity: 0.4 }]}>
        <Text style={styles.miniText}>+</Text>
      </Pressable>
    </View>
  );
}

export function Loading({ label = 'Peeking into the kitchen…' }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper, padding: space(4), gap: space(5) }} accessibilityLabel={label} accessibilityRole="progressbar">
      <Text style={[type.small, { textAlign: 'center' }]}>{label}</Text>
      {[0, 1].map((k) => (
        <View key={k} style={{ backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' }}>
          <Skeleton style={{ height: 170, borderRadius: 0 }} />
          <View style={{ padding: space(4), gap: space(2) }}>
            <Skeleton style={{ height: 16, width: '62%' }} />
            <Skeleton style={{ height: 12, width: '40%' }} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function Empty({ title, body, action }) {
  return (
    <View style={[styles.center, { paddingVertical: space(12) }]}>
      <Bob><View style={styles.plate}><View style={styles.plateInner} /></View></Bob>
      <Text style={[type.title, { textAlign: 'center', marginTop: space(5) }]}>{title}</Text>
      {body ? <Text style={[type.small, { textAlign: 'center', marginTop: space(2), maxWidth: 280 }]}>{body}</Text> : null}
      {action ? <View style={{ marginTop: space(5), alignSelf: 'stretch' }}>{action}</View> : null}
    </View>
  );
}

export function ErrorNote({ message, onRetry }) {
  if (!message) return null;
  return (
    <View style={styles.error} accessibilityRole="alert">
      <Text style={{ color: colors.bad, flex: 1 }}>{message}</Text>
      {onRetry ? <Button small kind="plain" title="Retry" onPress={onRetry} /> : null}
    </View>
  );
}

export function Row({ children, style }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space(2) }, style]}>{children}</View>;
}

export function Divider({ dashed }) {
  return <View style={{ height: 0, borderTopWidth: 1, borderColor: colors.line, borderStyle: dashed ? 'dashed' : 'solid', marginVertical: space(3) }} />;
}

/** A bar pinned to the bottom of a screen, above the home indicator. */
export function BottomBar({ children }) {
  return <SafeAreaView edges={['bottom']} style={styles.bottomBar}>{children}</SafeAreaView>;
}

const styles = StyleSheet.create({
  heart: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.28)', alignItems: 'center', justifyContent: 'center' },
  ratePill: { backgroundColor: colors.emerald, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  rateText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  newPill: { backgroundColor: colors.paper, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: colors.line },
  newText: { color: colors.muted, fontWeight: '700', fontSize: 11 },
  offer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.offerBlue, borderTopRightRadius: 6, borderBottomRightRadius: 6, overflow: 'hidden' },
  offerGold: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 28, backgroundColor: colors.offerGold, opacity: 0.85 },
  offerText: { color: '#fff', fontWeight: '800', fontSize: 12.5, paddingHorizontal: 10, paddingVertical: 4 },
  screen: { flex: 1 },
  content: { padding: space(4), paddingBottom: space(10) },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space(4), ...shadow },
  btn: { minHeight: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space(5), borderWidth: 1.2, flexDirection: 'row', gap: space(2) },
  btnSmall: { minHeight: 38, paddingHorizontal: space(4), borderRadius: radius.sm },
  btnText: { fontSize: 16, fontWeight: '700' },
  fieldLabel: { fontSize: 14, fontWeight: '700', color: colors.ink },
  input: { minHeight: 50, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: space(4), fontSize: 16, color: colors.ink },
  search: { flexDirection: 'row', alignItems: 'center', gap: space(3), minHeight: 50, borderRadius: radius.md, backgroundColor: colors.surface, paddingHorizontal: space(4), borderWidth: 1, borderColor: colors.line, ...shadow },
  searchIcon: { width: 18, height: 18 },
  searchRing: { width: 13, height: 13, borderRadius: 7, borderWidth: 2.2, borderColor: colors.chilli },
  searchHandle: { position: 'absolute', width: 7, height: 2.4, backgroundColor: colors.chilli, right: 0, bottom: 2, transform: [{ rotate: '45deg' }] },
  searchPlaceholder: { flex: 1, color: colors.faint, fontSize: 15 },
  searchInput: { flex: 1, fontSize: 15, color: colors.ink, paddingVertical: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: space(3), borderRadius: radius.sm + 2, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  chipOn: { borderColor: colors.chilli, backgroundColor: colors.chilliTint },
  chipText: { fontSize: 13.5, fontWeight: '600', color: colors.ink },
  section: { flexDirection: 'row', alignItems: 'center', gap: space(3), marginVertical: space(4) },
  sectionLine: { flex: 1, height: 1, backgroundColor: colors.line },
  sectionText: { fontSize: 12, fontWeight: '700', letterSpacing: 1.6, color: colors.faint, textTransform: 'uppercase' },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  pillText: { fontSize: 12, fontWeight: '700' },
  addBtn: {
    minWidth: 92, height: 38, borderRadius: radius.sm + 2, borderWidth: 1, borderColor: colors.chilli, backgroundColor: '#FFF7F6',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', ...shadow,
  },
  addText: { color: colors.chilli, fontWeight: '800', fontSize: 15, letterSpacing: 0.5 },
  addPlus: { color: colors.chilli, fontWeight: '800', fontSize: 13, position: 'absolute', top: 1, right: 7 },
  addOn: { backgroundColor: colors.chilli, justifyContent: 'space-between', paddingHorizontal: 4 },
  stepBtn: { width: 28, height: 32, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  stepValue: { color: '#fff', fontSize: 15, fontWeight: '800' },
  miniStep: { flexDirection: 'row', alignItems: 'center', height: 32, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.chilli, backgroundColor: '#FFF7F6', paddingHorizontal: 2 },
  miniBtn: { width: 26, height: 30, alignItems: 'center', justifyContent: 'center' },
  miniText: { color: colors.chilli, fontWeight: '800', fontSize: 15 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space(6) },
  plate: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.chilliTint, alignItems: 'center', justifyContent: 'center' },
  plateInner: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surface, borderWidth: 3, borderColor: '#F8C9C5' },
  error: { flexDirection: 'row', alignItems: 'center', gap: space(3), backgroundColor: colors.badTint, padding: space(3), borderRadius: radius.md, marginBottom: space(4) },
  pwToggle: { position: 'absolute', right: 6, top: 0, bottom: 0, justifyContent: 'center', paddingHorizontal: space(3) },
  pwToggleText: { color: colors.go, fontWeight: '800', fontSize: 14 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center', marginTop: 1, backgroundColor: colors.surface },
  boxOn: { backgroundColor: colors.go, borderColor: colors.go },
  boxTick: { color: '#fff', fontWeight: '900', fontSize: 13, lineHeight: 15 },
  bottomBar: { backgroundColor: colors.surface, paddingHorizontal: space(4), paddingTop: space(3), paddingBottom: space(3), ...shadow, shadowOffset: { width: 0, height: -4 } },
});
