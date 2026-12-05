import { Platform } from 'react-native';

// Food-delivery style: white surfaces on a light grey page, bold sans type, one red action colour,
// green for veg / ratings / success, and a colour per meal for small markers.
export const colors = {
  paper: '#F4F4F6',      // page background between white sections
  surface: '#FFFFFF',
  sunk: '#F2F2F5',       // inputs, chips, placeholders
  ink: '#1C1C1C',
  muted: '#696969',
  faint: '#9C9C9C',
  line: '#E8E8EC',

  chilli: '#E03C31',     // main action red (ADD, Place order, active tab)
  chilliInk: '#C2271D',
  chilliTint: '#FDECEB',

  go: '#1F8A4C',        // Create account / Save (green confirm buttons)
  goDark: '#18703D',
  goTint: '#E6F4EC',

  ok: '#1BA672',
  okTint: '#E7F6EF',
  okDark: '#147C55',
  warn: '#A15C00',
  warnTint: '#FFF4E0',
  bad: '#C62828',
  badTint: '#FDECEC',
  info: '#2F5FD0',
  infoTint: '#EAF0FD',
  gold: '#F5B300',
};

export const mealColors = {
  breakfast: '#F2A93B',
  lunch: '#E03C31',
  'break-time': '#5E9C3A',
  dinner: '#3E4A9E',
};

export const mealColor = (slug) => mealColors[slug] || colors.chilli;

// Single sans family everywhere; weight carries the hierarchy.
export const fonts = {
  heavy: { fontWeight: '800' },
};

export const space = (n) => n * 4;
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };

export const type = {
  display: { fontSize: 24, lineHeight: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  h2: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.ink },
  body: { fontSize: 15, lineHeight: 21, color: colors.ink },
  small: { fontSize: 13, lineHeight: 18, color: colors.muted },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', color: colors.faint },
};

export const shadow = Platform.select({
  ios: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  android: { elevation: 3 },
  default: {},
});
