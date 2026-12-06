# Daily Table — customer app

React Native (Expo SDK 54) app for ordering home-style meals from the nearest Daily Table kitchen.
It talks to the Daily Table Laravel backend (`/api/v1`).

## Get the APK

Every push to `main` builds an APK on GitHub (about 10 minutes) and publishes it as a Release.

**Latest APK:** https://github.com/skycodetechnology251-bot/KitchenApp/releases/latest/download/daily-table.apk

Open that link on an Android phone and install it (allow "install unknown apps" when asked). Older builds are on the **Releases** page; each run's APK is also under Actions → run → **Artifacts**.

To build again without pushing: Actions → Build Android APK → **Run workflow**.

### Server address

**Ready-made APK (no variables set):** on first launch the app asks for the website address — the customer types
e.g. `dailytable.in`. The app checks it is a Daily Table site (`/api/v1/app-info`), keeps it on the phone, and takes the
Google sign-in client ID from the server. Account → *Connected to … · Change* switches to another site.
The website's installer puts this APK at `/downloads/daily-table.apk`.

**Branded APK with the address built in (no question on first launch):** GitHub → **Settings → Secrets and variables → Actions → Variables → New variable**:

| Name | Value |
|---|---|
| `API_URL` | `https://your-server.com/api/v1` |
| `GOOGLE_WEB_CLIENT_ID` | the **Web** OAuth client ID (same as `GOOGLE_LOGIN_CLIENT_ID` on the server) |

Use **https**: installed Android apps block plain http. Then run the workflow again.

### Continue with Google

The Google button shows in the APK once `GOOGLE_WEB_CLIENT_ID` is set (it is hidden in Expo Go, which can't run native Google sign-in). In the same Google Cloud project, also create an **Android** OAuth client with package `in.dailytable.app` and the SHA-1 shown on each build's summary page (Actions → run → Summary). Without it Google says "developer error".

### Ways to log in

- **Mobile number** + SMS code
- **Google** — new Google users must add a mobile number (checked by SMS code) before the app opens, so they can also log in with it later
- **Email & password** — sign-up asks full name, mobile (checked by code), optional email; password + confirm are required only when an email is added; Terms & Privacy checkbox. Anyone can add or change a password in Your details

Right after sign-up the app shows **Tell us how you eat**: food type (required), allergies, a health-details consent box that unlocks health needs, weight and height rulers, spice level (Medium by default) and dislikes. Save or Skip for now; edit later in Account → Food & health.

The APK is signed with a test key, which is fine for sharing with your team. For the Play Store, build an `.aab` with your own key (`eas build -p android --profile production`).

## Run on your phone while developing

```bash
npm install
npx expo install --fix
npx expo start
```

Set your computer's LAN address in `app.json` → `expo.extra.apiUrl` (for example `http://192.168.1.10:8000/api/v1`), then scan the QR code with Expo Go. Demo login: `9876543210`; the test code shows on screen.

## Styling: Tailwind CSS (NativeWind)

Every screen is styled with Tailwind classes, exactly like the website:

```jsx
<View className="rounded-lg bg-white p-4">
  <Text className="text-h2 text-ink">South Indian meals</Text>
  <Text className="text-small text-slate">720 kcal · High protein</Text>
</View>
```

- Tokens: `zred` (actions, selection, urgency), `emerald` (ratings, veg, confirmations), `offer-blue` / `offer-gold` (offers),
  `ink` / `slate` / `faint` text, `canvas` page grey, `line` borders. Type sizes: `text-display`, `text-title`, `text-h2`, `text-body`, `text-small`.
- Set up in `tailwind.config.js`, `global.css`, `babel.config.js` and `metro.config.js` (NativeWind v4, Tailwind v3).
- Shared components take `className` too, and later classes win: `<Card className="bg-zred p-5">`.

## Where things live

| What | File |
|---|---|
| Tailwind tokens (colours, type sizes, radii) — same names as the website | `tailwind.config.js` |
| Buttons, ADD button, chips, search bar, cards | `src/ui.js` |
| Animations (rise-in lists, springy presses, pops, slide-up bars, skeletons) | `src/motion.js` |
| Colours for places Tailwind can't reach (navigation bar, switches) | `src/theme.js` |
| Screens | `src/screens/` |
| Login banner (set in Admin → Banners) | `src/LoginBanner.js`, default picture `assets/login-banner.png` |
| Basket, login and location state | `src/state.js` |
| API calls | `src/api.js` |
