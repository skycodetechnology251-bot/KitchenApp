import { Platform } from 'react-native';

// Zomato-style: crisp white cards on a soft #F8F8F8 canvas, charcoal headings, slate metadata.
// Red only for actions, selection and urgency; emerald for trust (ratings, pure veg, success);
// a blue→gold accent for offers so they never compete with the red Add button.
export const colors = {
  paper: '#F8F8F8',      // page canvas between white cards
  surface: '#FFFFFF',
  sunk: '#F2F2F2',       // inputs, chips, placeholders
  ink: '#1C1C1C',
  muted: '#696969',
  faint: '#9C9C9C',
  line: '#E8E8E8',

  chilli: '#E23744',     // Zomato red: ADD, Place order, active tab, urgency
  chilliInk: '#C81E2D',
  chilliTint: '#FDEEEF',

  emerald: '#267E3E',    // rating pills, pure veg, confirmations
  offerBlue: '#2B5BD7',  // offer ribbons (with gold)
  offerGold: '#E8B31A',

  go: '#E23744',        // primary actions are red everywhere (Create account, Save, Connect)
  goDark: '#C81E2D',
  goTint: '#FDEEEF',

  ok: '#267E3E',
  okTint: '#E6F2E9',
  okDark: '#1E6532',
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
  lunch: '#E23744',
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
