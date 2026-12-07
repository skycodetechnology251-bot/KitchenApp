/**
 * Tailwind for the React Native app (NativeWind). Same tokens and names as the website (web/src/index.css),
 * so a class like `bg-zred text-white rounded-xl` means the same thing on both.
 *
 * Colour rules: zred only for actions, selection and urgency · emerald for ratings, veg and confirmations ·
 * offer-blue → offer-gold for offers · white cards on the canvas grey.
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.js', './src/**/*.{js,jsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        zred: { DEFAULT: '#E23744', dark: '#C81E2D', tint: '#FDEEEF', soft: '#FFF7F6' },
        go: { DEFAULT: '#1F8A4C', dark: '#18703D', tint: '#E6F4EC' }, // Create account / Save
        canvas: '#F8F8F8',
        ink: '#1C1C1C',
        slate: '#696969',
        faint: '#9C9C9C',
        line: '#E8E8E8',
        sunk: '#F2F2F2',
        emerald: { DEFAULT: '#267E3E', dark: '#1E6532', tint: '#E6F2E9' },
        offer: { blue: '#2B5BD7', gold: '#E8B31A' },
        bad: { DEFAULT: '#C62828', tint: '#FDECEC' },
        warn: { DEFAULT: '#A15C00', tint: '#FFF4E0' },
        info: { DEFAULT: '#2F5FD0', tint: '#EAF0FD' },
      },
      fontSize: {
        display: ['24px', { lineHeight: '30px', letterSpacing: '-0.3px', fontWeight: '800' }],
        title: ['20px', { lineHeight: '26px', letterSpacing: '-0.2px', fontWeight: '800' }],
        h2: ['17px', { lineHeight: '22px', fontWeight: '700' }],
        body: ['15px', { lineHeight: '21px' }],
        small: ['13px', { lineHeight: '18px' }],
        tiny: ['11.5px', { lineHeight: '15px' }],
      },
      borderRadius: { sm: '8px', md: '12px', lg: '16px', xl: '20px', '2xl': '24px' },
    },
  },
  plugins: [],
};
