import React from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { money } from './format';
import { colors, mealColor, shadow } from './theme';
import { Bob, Bump, Pressy, Skeleton, SlideUp } from './motion';

/*
 * The app's UI kit, styled with Tailwind classes (NativeWind) — same tokens as the website:
 * zred = actions/selection/urgency · emerald = ratings, veg, confirmations · offer-blue/gold = offers.
 * Every component also takes `className` (and the older `style`) so screens can adjust spacing.
 */

const cx = (...a) => a.filter(Boolean).join(' ');

// Like cx, but classes in `extra` replace base classes of the same kind (bg-, p-, px-, rounded-, gap- …),
// so <Card className="bg-zred p-5"> really is red with p-5 — Tailwind order alone would not guarantee it.
const GROUPS = /^(bg|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|rounded|gap|min-h|h|w|items|justify|border-(?:zred|line|white|transparent|ink|emerald|bad|faint))(?:-|$)/;
const groupOf = (c) => { const m = c.replace(/^-/, '').match(GROUPS); return m ? m[1].replace(/^border-.*/, 'border-color') : null; };
const tw = (base, extra) => {
  if (!extra) return base;
  const taken = new Set(extra.split(/\s+/).map(groupOf).filter(Boolean));
  return [...base.split(/\s+/).filter((c) => !taken.has(groupOf(c))), extra].join(' ');
};
export { cx, tw };

/** Text presets, so screens read like the website: <T.small>…</T.small> */
export const T = {
  Display: ({ className, ...p }) => <Text className={cx('text-display text-ink', className)} {...p} />,
  Title: ({ className, ...p }) => <Text className={cx('text-title text-ink', className)} {...p} />,
  H2: ({ className, ...p }) => <Text className={cx('text-h2 text-ink', className)} {...p} />,
  Body: ({ className, ...p }) => <Text className={cx('text-body text-ink', className)} {...p} />,
  Small: ({ className, ...p }) => <Text className={cx('text-small text-slate', className)} {...p} />,
  Label: ({ className, ...p }) => <Text className={cx('text-xs font-bold uppercase tracking-widest text-faint', className)} {...p} />,
};

export function Screen({ children, scroll = true, edges = ['top'], contentStyle, contentClassName, refreshControl, bg = colors.paper }) {
  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: bg }} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerClassName={tw('p-4 pb-10', contentClassName)} contentContainerStyle={contentStyle} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}>
          {children}
        </ScrollView>
      ) : (
        <View className={tw('flex-1 p-4 pb-10', contentClassName)} style={contentStyle}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style, className, onPress, accessibilityLabel }) {
  const body = <View className={tw('rounded-lg bg-white p-4', className)} style={[shadow, style]}>{children}</View>;
  if (!onPress) return body;
  return <Pressy onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>{body}</Pressy>;
}

const KINDS = {
  primary: ['bg-zred border-zred', 'text-white', '#fff'],
  green: ['bg-emerald border-emerald', 'text-white', '#fff'],
  go: ['bg-go border-go', 'text-white', '#fff'],
  dark: ['bg-ink border-ink', 'text-white', '#fff'],
  outline: ['bg-white border-zred', 'text-zred', colors.chilli],
  plain: ['bg-white border-line', 'text-ink', colors.ink],
  ghost: ['bg-transparent border-transparent', 'text-zred', colors.chilli],
  danger: ['bg-white border-line', 'text-bad', colors.bad],
};

export function Button({ title, onPress, kind = 'primary', loading, disabled, style, className, small, right }) {
  const [box, text, spinner] = KINDS[kind] || KINDS.primary;
  const off = disabled || loading;
  return (
    <Pressy onPress={onPress} disabled={off} accessibilityRole="button" accessibilityState={{ disabled: off, busy: !!loading }}
      className={tw(cx('flex-row items-center justify-center gap-2 border', small ? 'min-h-[38px] rounded-sm px-4' : 'min-h-[50px] rounded-md px-5', box, off && 'opacity-50'), className)}
      style={style}>
      {loading ? <ActivityIndicator color={spinner} /> : (
        <>
          <Text className={cx('font-bold', small ? 'text-sm' : 'text-base', text)}>{title}</Text>
          {right ? <Text className={cx('font-bold', small ? 'text-sm' : 'text-base', text)}>{right}</Text> : null}
        </>
      )}
    </Pressy>
  );
}

const INPUT = 'min-h-[50px] rounded-md border bg-white px-4 text-base text-ink';

export function Field({ label, hint, error, style, className, ...props }) {
  return (
    <View className={cx('gap-1.5', className)} style={style}>
      {label ? <Text className="text-sm font-bold text-ink">{label}</Text> : null}
      <TextInput placeholderTextColor={colors.faint} className={cx(INPUT, error ? 'border-bad' : 'border-line')} {...props} />
      {error ? <Text className="text-small text-bad">{error}</Text> : hint ? <Text className="text-small text-slate">{hint}</Text> : null}
    </View>
  );
}

/** Text field with a Show / Hide button for passwords. */
export function PasswordField({ label, hint, error, value, onChangeText, placeholder, autoComplete = 'password', ...props }) {
  const [shown, setShown] = React.useState(false);
  return (
    <View className="gap-1.5">
      {label ? <Text className="text-sm font-bold text-ink">{label}</Text> : null}
      <View>
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.faint}
          secureTextEntry={!shown} autoCapitalize="none" autoCorrect={false} autoComplete={autoComplete}
          className={cx(INPUT, 'pr-[76px]', error ? 'border-bad' : 'border-line')} accessibilityLabel={label || placeholder} {...props} />
        <Pressable onPress={() => setShown(!shown)} hitSlop={8} accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'}
          className="absolute bottom-0 right-1.5 top-0 justify-center px-3">
          <Text className="text-sm font-extrabold text-zred">{shown ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>
      {error ? <Text className="text-small text-bad">{error}</Text> : hint ? <Text className="text-small text-slate">{hint}</Text> : null}
    </View>
  );
}

/** Square checkbox with a label (label can contain links). */
export function Checkbox({ checked, onChange, children, accessibilityLabel }) {
  return (
    <Pressable onPress={() => onChange(!checked)} accessibilityRole="checkbox" accessibilityState={{ checked: !!checked }} accessibilityLabel={accessibilityLabel}
      className="flex-row items-start gap-3" hitSlop={6}>
      <Bump value={!!checked} amount={1.2}>
        <View className={cx('mt-px h-[22px] w-[22px] items-center justify-center rounded-md border-2', checked ? 'border-go bg-go' : 'border-faint bg-white')}>
          {checked ? <Text className="text-[13px] font-black leading-[15px] text-white">✓</Text> : null}
        </View>
      </Bump>
      <View className="flex-1">{typeof children === 'string' ? <Text className="text-body text-ink">{children}</Text> : children}</View>
    </Pressable>
  );
}

/** Rounded search bar with a red magnifier and mic, as on the website. */
export function SearchBar({ value, onChangeText, placeholder, onPress, autoFocus }) {
  const inner = (
    <View className="min-h-[50px] flex-row items-center gap-3 rounded-md border border-line bg-white px-4" style={shadow}>
      <View className="h-[18px] w-[18px]" accessibilityElementsHidden>
        <View className="h-[13px] w-[13px] rounded-full border-[2.2px] border-zred" />
        <View className="absolute bottom-0.5 right-0 h-[2.4px] w-[7px] rotate-45 bg-zred" />
      </View>
      {onPress ? <Text className="flex-1 text-[15px] text-faint" numberOfLines={1}>{placeholder}</Text> : (
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.faint}
          className="flex-1 py-2.5 text-[15px] text-ink" autoFocus={autoFocus} returnKeyType="search" accessibilityLabel="Search dishes" />
      )}
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityLabel="Clear search"><Text className="text-lg text-faint">✕</Text></Pressable>
      ) : <View className="border-l border-line pl-3" accessibilityElementsHidden><MicIcon /></View>}
    </View>
  );
  return onPress ? <Pressy scaleTo={0.98} onPress={onPress} accessibilityRole="search">{inner}</Pressy> : inner;
}

function MicIcon() {
  return (
    <View className="h-[18px] w-[14px] items-center">
      <View className="h-[11px] w-[7px] rounded-full bg-zred" />
      <View className="-mt-1 h-[6px] w-[11px] rounded-b-full border-2 border-t-0 border-zred" />
      <View className="h-[3px] w-[2px] bg-zred" />
    </View>
  );
}

/** Filter chip, outlined; light red when on. */
export function Chip({ label, on, onPress, left }) {
  return (
    <Pressy scaleTo={0.94} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      className={cx('min-h-[36px] flex-row items-center gap-1.5 rounded-[10px] border px-3', on ? 'border-zred bg-zred-tint' : 'border-line bg-white')}>
      {left}
      <Text className={cx('text-[13.5px] font-semibold', on ? 'text-zred' : 'text-ink')}>{label}</Text>
      {on ? <Text className="ml-0.5 text-xs text-zred">✕</Text> : null}
    </Pressy>
  );
}

/** Centred section header with hairlines either side: ── WHAT’S COOKING ── */
export function SectionTitle({ children, style, className }) {
  return (
    <View className={cx('my-4 flex-row items-center gap-3', className)} style={style} accessibilityRole="header">
      <View className="h-px flex-1 bg-line" />
      <Text className="text-xs font-bold uppercase tracking-[1.6px] text-faint">{children}</Text>
      <View className="h-px flex-1 bg-line" />
    </View>
  );
}

const TONES = {
  ok: ['bg-emerald-tint', 'bg-emerald', 'text-emerald'],
  warn: ['bg-warn-tint', 'bg-warn', 'text-warn'],
  bad: ['bg-bad-tint', 'bg-bad', 'text-bad'],
  info: ['bg-info-tint', 'bg-info', 'text-info'],
  red: ['bg-zred-tint', 'bg-zred', 'text-zred'],
  neutral: ['bg-sunk', 'bg-slate', 'text-slate'],
};

export function Pill({ tone = 'neutral', children, solid }) {
  const [soft, strong, text] = TONES[tone] || TONES.neutral;
  return (
    <View className={cx('self-start rounded-md px-2 py-[3px]', solid ? strong : soft)}>
      <Text className={cx('text-xs font-bold', solid ? 'text-white' : text)}>{children}</Text>
    </View>
  );
}

export const statusTone = (s) => ({ placed: 'warn', confirmed: 'info', preparing: 'info', out_for_delivery: 'info', delivered: 'ok', cancelled: 'bad' }[s] || 'neutral');

/** Veg = green square with dot; non-veg = red square with triangle; egg = amber. */
export function FoodMark({ type: t, size = 14 }) {
  const c = t === 'non_veg' ? colors.bad : t === 'egg' ? '#D98A00' : colors.ok;
  const label = t === 'non_veg' ? 'Non-veg' : t === 'egg' ? 'Egg' : 'Veg';
  const inner = size / 2.4;
  return (
    <View accessibilityLabel={label} className="items-center justify-center rounded-[3px] border-[1.4px] bg-white" style={{ width: size, height: size, borderColor: c }}>
      {t === 'non_veg' ? (
        <View style={{ width: 0, height: 0, borderLeftWidth: inner / 1.6, borderRightWidth: inner / 1.6, borderBottomWidth: inner, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: c }} />
      ) : <View className="rounded-full" style={{ width: inner, height: inner, backgroundColor: c }} />}
    </View>
  );
}

export function MealDot({ slug, size = 10 }) {
  return <View className="rounded-full" style={{ width: size, height: size, backgroundColor: mealColor(slug) }} />;
}

const PLACEHOLDER_TONES = ['#F3C27A', '#E9A06B', '#D97A5B', '#C6D59A', '#E5C9A0', '#B9C7E8'];

/** Dish photo, or a warm coloured tile with the dish initial when there is no photo yet. */
export function DishImage({ uri, name = '?', style, className }) {
  if (uri) return <Image source={{ uri }} className={cx('bg-sunk', className)} style={style} accessibilityIgnoresInvertColors />;
  const tone = PLACEHOLDER_TONES[(name.charCodeAt(0) + name.length) % PLACEHOLDER_TONES.length];
  return (
    <View className={cx('items-center justify-center', className)} style={[{ backgroundColor: tone }, style]}>
      <Text className="text-[34px] font-extrabold text-white/[0.85]">{name[0]}</Text>
    </View>
  );
}

/**
 * The ADD button. Empty: white with red "ADD +". In the basket: red "− 2 +" that pops in.
 */
export function AddButton({ value, onChange, max = 20, label, disabled }) {
  const base = 'h-[38px] min-w-[92px] flex-row items-center rounded-[10px] border';
  if (disabled) {
    return <View className={cx(base, 'justify-center border-line bg-white')}><Text className="text-[13px] font-extrabold text-faint">Closed</Text></View>;
  }
  if (!value) {
    return (
      <Pressy scaleTo={0.92} onPress={() => onChange(1)} accessibilityRole="button" accessibilityLabel={`Add ${label}`}
        className={cx(base, 'justify-center border-zred bg-zred-soft')} style={shadow}>
        <Text className="text-[15px] font-extrabold tracking-wide text-zred">ADD</Text>
        <Text className="absolute right-[7px] top-px text-[13px] font-extrabold text-zred">+</Text>
      </Pressy>
    );
  }
  return (
    <Bump mount amount={1.12}>
      <View className={cx(base, 'justify-between border-zred bg-zred px-1')} style={shadow} accessibilityLabel={`${value} ${label} in cart`}>
        <Pressable hitSlop={8} onPress={() => onChange(value - 1)} accessibilityRole="button" accessibilityLabel="One less" className="h-8 w-7 items-center justify-center">
          <Text className="text-lg font-extrabold text-white">−</Text>
        </Pressable>
        <Bump value={value}><Text className="text-[15px] font-extrabold text-white">{value}</Text></Bump>
        <Pressable hitSlop={8} onPress={() => onChange(value + 1)} disabled={value >= max} accessibilityRole="button" accessibilityLabel="One more"
          className={cx('h-8 w-7 items-center justify-center', value >= max && 'opacity-40')}>
          <Text className="text-lg font-extrabold text-white">+</Text>
        </Pressable>
      </View>
    </Bump>
  );
}

/** Heart on a dish photo: saves it to favourites. Pops when tapped. */
export function HeartButton({ on, onPress, label, style, className }) {
  return (
    <Pressy scaleTo={0.85} onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      accessibilityLabel={on ? `Remove ${label} from favourites` : `Save ${label} to favourites`}
      className={cx('h-9 w-9 items-center justify-center rounded-full bg-black/30', className)} style={style}>
      <Bump value={on} amount={1.4}><Text className={cx('mt-px text-[17px]', on ? 'text-zred' : 'text-white')}>{on ? '♥' : '♡'}</Text></Bump>
    </Pressy>
  );
}

/** Green rating pill (4.3 ★), or "New" until a dish has a few ratings. */
export function RatingPill({ dish, large }) {
  if (dish?.rating == null) {
    return <View className="rounded-md border border-line bg-canvas px-1.5 py-0.5"><Text className="text-[11px] font-bold text-slate">New</Text></View>;
  }
  return (
    <View className={cx('rounded-md bg-emerald', large ? 'px-2 py-1' : 'px-1.5 py-0.5')} accessibilityLabel={`Rated ${dish.rating} from ${dish.rating_count} ratings`}>
      <Text className={cx('font-extrabold text-white', large ? 'text-sm' : 'text-xs')}>{dish.rating.toFixed(1)} ★</Text>
    </View>
  );
}

/** Blue→gold offer ribbon for dishes cheaper than usual today. */
export function OfferRibbon({ amount, style, className }) {
  if (!amount) return null;
  return (
    <View className={cx('flex-row items-center overflow-hidden rounded-r-md bg-offer-blue', className)} style={style}>
      <View className="absolute bottom-0 right-0 top-0 w-7 bg-offer-gold opacity-[0.85]" />
      <Text className="px-2.5 py-1 text-[12.5px] font-extrabold text-white">{money(amount)} OFF today</Text>
    </View>
  );
}

/** Small outlined stepper used inside the cart list. */
export function Stepper({ value, onChange, max = 20, label }) {
  return (
    <View className="h-8 flex-row items-center rounded-sm border border-zred bg-zred-soft px-0.5" accessibilityLabel={`${value} ${label}`}>
      <Pressable hitSlop={8} onPress={() => onChange(value - 1)} accessibilityRole="button" accessibilityLabel="One less" className="h-[30px] w-[26px] items-center justify-center">
        <Text className="text-[15px] font-extrabold text-zred">−</Text>
      </Pressable>
      <Bump value={value}><Text className="min-w-[18px] text-center text-[15px] font-extrabold text-zred">{value}</Text></Bump>
      <Pressable hitSlop={8} onPress={() => onChange(value + 1)} disabled={value >= max} accessibilityRole="button" accessibilityLabel="One more"
        className={cx('h-[30px] w-[26px] items-center justify-center', value >= max && 'opacity-40')}>
        <Text className="text-[15px] font-extrabold text-zred">+</Text>
      </Pressable>
    </View>
  );
}

/** Loading: two shimmering skeleton cards instead of a spinner. */
export function Loading({ label = 'Peeking into the kitchen…' }) {
  return (
    <View className="flex-1 gap-5 bg-canvas p-4" accessibilityLabel={label} accessibilityRole="progressbar">
      <Text className="text-center text-small text-slate">{label}</Text>
      {[0, 1].map((k) => (
        <View key={k} className="overflow-hidden rounded-lg bg-white">
          <Skeleton style={{ height: 170, borderRadius: 0 }} />
          <View className="gap-2 p-4">
            <Skeleton style={{ height: 16, width: '62%' }} />
            <Skeleton style={{ height: 12, width: '40%' }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Friendly empty state with a gently bobbing plate. */
export function Empty({ title, body, action }) {
  return (
    <View className="flex-1 items-center justify-center px-6 py-12">
      <Bob>
        <View className="h-[88px] w-[88px] items-center justify-center rounded-full bg-zred-tint">
          <View className="h-[52px] w-[52px] rounded-full border-[3px] border-[#F8C9C5] bg-white" />
        </View>
      </Bob>
      <Text className="mt-5 text-center text-title text-ink">{title}</Text>
      {body ? <Text className="mt-2 max-w-[280px] text-center text-small text-slate">{body}</Text> : null}
      {action ? <View className="mt-5 self-stretch">{action}</View> : null}
    </View>
  );
}

export function ErrorNote({ message, onRetry }) {
  if (!message) return null;
  return (
    <View className="mb-4 flex-row items-center gap-3 rounded-md bg-bad-tint p-3" accessibilityRole="alert">
      <Text className="flex-1 text-bad">{message}</Text>
      {onRetry ? <Button small kind="plain" title="Retry" onPress={onRetry} /> : null}
    </View>
  );
}

export function Row({ children, style, className }) {
  return <View className={tw('flex-row items-center gap-2', className)} style={style}>{children}</View>;
}

export function Divider({ dashed }) {
  return <View className={cx('my-3 h-0 border-t border-line', dashed && 'border-dashed')} />;
}

/** A bar pinned to the bottom of a screen, above the home indicator. */
export function BottomBar({ children }) {
  return (
    <SafeAreaView edges={['bottom']} className="bg-white px-4 py-3" style={[shadow, { shadowOffset: { width: 0, height: -4 } }]}>
      {children}
    </SafeAreaView>
  );
}

/** A dropdown for phones: tap to open a sheet with the options (e.g. State, City). */
export function SelectField({ label, value, options, onChange, placeholder = 'Choose', error, className }) {
  const [open, setOpen] = React.useState(false);
  return (
    <View className={cx('gap-1.5', className)}>
      {label ? <Text className="text-sm font-bold text-ink">{label}</Text> : null}
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${value || placeholder}`}
        className={cx('min-h-[50px] flex-row items-center justify-between rounded-md border bg-white px-4', error ? 'border-bad' : 'border-line')}>
        <Text className={cx('text-base', value ? 'text-ink' : 'text-faint')} numberOfLines={1}>{value || placeholder}</Text>
        <Text className="text-base text-slate">⌄</Text>
      </Pressable>
      {error ? <Text className="text-small text-bad">{error}</Text> : null}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => setOpen(false)} accessibilityLabel="Close" />
        <SlideUp className="max-h-[70%] rounded-t-[24px] bg-white pb-8 pt-3">
          <View className="mb-2 h-1 w-10 self-center rounded-sm bg-line" />
          <Text className="px-5 pb-2 text-title text-ink">{label}</Text>
          <ScrollView>
            {options.map((o) => (
              <Pressable key={o} onPress={() => { onChange(o); setOpen(false); }} accessibilityRole="radio" accessibilityState={{ selected: o === value }}
                className="flex-row items-center justify-between border-b border-sunk px-5 py-3.5 active:bg-sunk">
                <Text className={cx('text-body', o === value ? 'font-extrabold text-zred' : 'text-ink')}>{o}</Text>
                {o === value ? <Text className="font-extrabold text-zred">✓</Text> : null}
              </Pressable>
            ))}
          </ScrollView>
        </SlideUp>
      </Modal>
    </View>
  );
}
