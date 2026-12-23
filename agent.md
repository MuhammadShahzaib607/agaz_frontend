# AGAZ — Codebase Documentation (for an AI with no code access)

Snapshot: `main` @ `b7f4e04` documented 2026-12-22, then updated for the uncommitted Home redesign and bottom tabs on branch `ui/home-redesign` (2026-12-22). `agent-docs/` has **not** been updated: it describes `main`.

**How to read this file**
- It is self-contained. Longer detail is in `agent-docs/screens.md`, `database.md`, `api.md`, `issues.md`.
- **This repository is the frontend only.** The backend and database are not in it. Everything said about them is inferred from the requests the app sends and the fields it reads.
- **NOT CONFIRMED** means it could not be verified from this code.
- Findings come from reading code, ESLint, `tsc` and library sources. The redesigned Home and tabs were also tried in Expo Go on an Android emulator (see §7a).
- Secret and environment-specific values are deliberately omitted.

---

## 1. Overview

**AGAZ** ("Apna Ghar Apni Zameen" = my own house, my own land) is a mobile real estate marketplace aimed at Pakistan (default country Pakistan, prices in PKR, units Marla/Kanal).

Users can sign up, browse, search and filter property listings, view details, call the owner by phone, save favourites, post/edit/delete their own listings and edit their profile. Admins can verify, feature and delete any listing.

**Users:** Buyer, Seller, Broker (self-selected profile role) and Admin (`isAdmin` flag set server-side).

**Platforms**
| Platform | State |
|---|---|
| Android | Main target. Package `com.agaz.app`, EAS build profiles exist. |
| iOS | Expo config present, but no `bundleIdentifier`, no iOS build/submit settings, no Google iOS setup. NOT CONFIRMED to build. |
| Web | Configured (`web.output: static`), but `Alert` dialogs and profile picture upload will not work properly (issues M10, M11). |

## 2. Tech stack

Languages: JavaScript/JSX (all app screens), TypeScript (only leftover Expo template files and `app/_layout.tsx`, `app/modal.tsx`). `tsconfig.json` is `strict` with alias `@/*` → project root.

| Library | Locked version | Use |
|---|---|---|
| expo | 54.0.33 | SDK / tooling (`newArchEnabled`, `reactCompiler`, `typedRoutes` on) |
| react / react-dom | 19.1.0 | UI |
| react-native | 0.81.5 | UI |
| react-native-web | 0.21.2 | Web target |
| expo-router | 6.0.23 | File-based navigation |
| @react-navigation/native | 7.2.2 | Theme provider in root layout |
| axios | 1.15.0 | All backend calls |
| @react-native-async-storage/async-storage | 2.2.0 | Stores JWT |
| @react-native-community/netinfo | 12.0.1 | Offline detection (home only) |
| expo-image-picker | 17.0.11 | Pick property photos / avatar |
| expo-linear-gradient | 55.0.13 | Profile screen (version does not match SDK 54) |
| @expo/vector-icons | 15.1.1 | Icons |
| moment | 2.30.1 | Date format in "My listings" |
| @react-native-google-signin/google-signin | 16.1.2 | Google login (code commented out; plugin still in `app.json`) |
| expo-dev-client | 6.0.21 | Development builds |
| react-native-reanimated | 4.1.7 | Imported in root layout |
| typescript / eslint / eslint-config-expo | 5.9.3 / 9.39.4 / 10.0.0 | Dev |

Declared but not imported by source: `@react-native-picker/picker`, `expo-image`, `expo-constants`, `expo-font`, `expo-linking`, `expo-system-ui`, `react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-screens`, `react-native-web`, `react-native-worklets`, `react-dom`, `expo-dev-client` (several are still required by Expo Router / web / build tooling — do not remove blindly). `@react-navigation/bottom-tabs`, `@react-navigation/elements`, `expo-haptics`, `expo-symbols` and `expo-web-browser` are imported only by the unused template components.

Node used on this machine: 24.13.1, npm 11.8.0. No `engines` field.

## 3. Folder structure

```
<project root>/
├─ app/                         Expo Router root (every file here becomes a route)
│  ├─ _layout.tsx               Root Stack: (tabs) + full-screen routes
│  ├─ (tabs)/                   Bottom tabs (group, not part of URL)
│  │  ├─ _layout.tsx            Expo Router Tabs with custom tab bar
│  │  ├─ index.jsx              Home "/" (auth check, offline check, search, filters)
│  │  ├─ allProperties.jsx      "Explore" tab
│  │  ├─ userProperties.jsx     "My Listings" tab
│  │  └─ profile.jsx            "Profile" tab + logout
│  ├─ modal.tsx                 Leftover Expo template modal (unused)
│  ├─ (screens)/                Route group (not part of URL)
│  │  ├─ login.jsx              Email/password login (Google code commented out)
│  │  ├─ signup.jsx             Registration
│  │  ├─ editProfile.jsx        Edit profile, role, avatar
│  │  ├─ listProperty.jsx       Create a listing
│  │  ├─ editProperty.jsx       Edit a listing (partial fields)
│  │  ├─ propertyDetails.jsx    One property
│  │  ├─ savedProperties.jsx    Favourites
│  │  └─ adminProperties.jsx    Admin moderation grid
│  ├─ components/               Old home sections and shared list (inside app/, so also routes).
│  │                             Only PropertyList (Explore) and NoInternetScreen (Home) are still used
│  │  ├─ Navbar.jsx             Logo + avatar button
│  │  ├─ HeroSection.jsx        Headline + "Explore All Properties"
│  │  ├─ SearchSection.jsx      Text search, history, featured list
│  │  ├─ StatsSection.jsx       Hardcoded statistics
│  │  ├─ PostPropertySection.jsx  "List for free" / "Sell It For Me" cards
│  │  ├─ TrustSection.jsx       Hardcoded trust claims
│  │  ├─ HowItWorks.jsx         Hardcoded 3 steps
│  │  ├─ Footer.jsx             Brand, social icons (no action)
│  │  ├─ PropertyList.jsx       Property cards with save heart (used by Explore)
│  │  └─ NoInternetScreen.jsx   Offline screen with retry
│  └─ utils/constants.js        Exports BASE_URL (hardcoded backend API base)
├─ components/
│  ├─ home/                     Home + tab bar: theme.js (colors/spacing), TabBar, HomeHeader,
│  │                             SearchBar, Filters, Sections, PropertyCard, formatPrice.js, api.js,
│  │                             usePropertyList.js, useSavedProperties.js
│  └─ (others)                  Unused Expo template components (ThemedText/View used by modal.tsx)
├─ constants/theme.ts           Template colors/fonts (not used by app screens)
├─ hooks/                       Template color-scheme/theme hooks (color scheme used by _layout)
├─ assets/images/               logo.webp (navbar), agaz_logo.png (icon/splash), app_icon.png (Android adaptive), favicon.png; rest unused
├─ scripts/reset-project.js     Template script — DESTRUCTIVE, moves/deletes app/ etc.
├─ app.json                     Expo config (name, ids, plugins, permissions)
├─ eas.json                     EAS build and submit profiles
├─ package.json / package-lock.json
├─ .env (git-ignored) / .env.example
├─ eslint.config.js, tsconfig.json, .vscode/
└─ README.md                    Marketing-style; some claims are inaccurate (L13)
```
`/android` and `/ios` native folders are git-ignored and not present (Expo generates them).

## 4. How to run

```bash
npm install                  # install
npm start                    # expo start (Metro dev server)
npm run android              # expo run:android (local native build; needs Android SDK)
npm run ios                  # expo run:ios (needs macOS/Xcode; NOT CONFIRMED to work)
npm run web                  # expo start --web
npm run lint                 # expo lint
npx tsc --noEmit             # type check (.ts/.tsx only; .jsx screens are not checked)

# Build (EAS; needs an Expo account with access to the project)
eas build -p android --profile development   # dev-client APK, internal
eas build -p android --profile preview       # APK, internal
eas build -p android --profile production    # AAB, auto-increments version (remote version source)

# Deploy
eas submit -p android --profile production   # Play "internal" track; needs ./service-account.json (not in repo, git-ignored)
```
- **Tests: NOT PRESENT** (no test script, files or framework). No CI.
- Lint: 54 problems (15 errors, 39 warnings) on `main`; 49 (15 errors, 34 warnings) on `ui/home-redesign`, none of them new. `tsc --noEmit` passes on both.
- Web deployment target: NOT CONFIRMED (no hosting config).
- **Never run `npm run reset-project`**; it removes the app source.
- No `.env` setup is required to run: the code does not read the `EXPO_PUBLIC_*` variables.
- Build risk: see issue H7.

## 5. Architecture

```
React Native app (this repo)
  ├─ AsyncStorage: key "userToken" (JWT)
  ├─ axios ──HTTPS──► REST backend  (BASE_URL in app/utils/constants.js, path ends /api,
  │                   hosted on Vercel) ──► database (NOT CONFIRMED; `_id` + "Schema"
  │                                          comments suggest MongoDB/Mongoose)
  └─ fetch ──HTTPS──► Cloudinary (direct unsigned image upload; returns secure_url,
                      which the app then sends to the backend)
```
- No global state, no API service layer, no interceptors. Each screen keeps its own `useState`, reads the token from AsyncStorage and calls axios with `Authorization: Bearer <token>`.
- Response envelope expected: `{ success: boolean, data: ..., message?: string }`.
- Navigation: root `Stack` (`app/_layout.tsx`) holding a `(tabs)` group plus full-screen routes. Tabs: Home `/`, Explore `/allProperties`, My Listings `/userProperties`, Profile `/profile`; a raised centre **Post** button (not a tab) pushes `/listProperty`. Bar is hidden while the keyboard is open. From a screen above the tabs, go to a tab route with `router.dismissTo`, not `push`/`replace`, or a second tabs stack is created.
- Tab screens stay mounted. Home, My Listings and Profile refetch on focus; Explore does not. No cache or realtime.

## 6. Screens

| Route | File (`app/...`) | Purpose | Main actions |
|---|---|---|---|
| `/` | `(tabs)/index.jsx` | Home (tab) | Search + recent searches, All/Sale/Rent, category chips, featured, latest 10, save heart, post banner |
| `/login` | `(screens)/login.jsx` | Sign in | Email + password + confirm password |
| `/signup` | `(screens)/signup.jsx` | Register | Username, email, password, confirm |
| `/profile` | `(tabs)/profile.jsx` | Account hub (tab) | Edit, saved, my listings, list property, admin, logout |
| `/editProfile` | `(screens)/editProfile.jsx` | Edit account | Avatar, role, name, phone, country, city, bio |
| `/listProperty` | `(screens)/listProperty.jsx` | Create listing | Up to 5 photos, details, amenities, submit |
| `/editProperty?id=` | `(screens)/editProperty.jsx` | Edit listing | Some fields only; save |
| `/userProperties` | `(tabs)/userProperties.jsx` | My listings (tab) | Filter verified/unverified, edit, delete, view, infinite scroll |
| `/allProperties` | `(tabs)/allProperties.jsx` | Explore (tab) | Filter modal, save/unsave, view |
| `/propertyDetails?id=` | `(screens)/propertyDetails.jsx` | Details | Image carousel, specs, amenities, call owner |
| `/savedProperties` | `(screens)/savedProperties.jsx` | Favourites | View, remove, pull to refresh |
| `/adminProperties` | `(screens)/adminProperties.jsx` | Moderation | Filter, verify, feature, delete, view |
| `/modal` | `modal.tsx` | Template leftover | none (not linked) |

Full per-screen behaviour: `agent-docs/screens.md`.

## 7. Feature status (judged from code)

| Feature | Status | Why |
|---|---|---|
| Email signup / login / logout | WORKING | Logout is client-only (`AsyncStorage.clear()`) |
| Google sign-in | BROKEN (disabled) | Fully commented out, marked `GOOGLE-AUTH-DISABLED (temporary)` |
| Forgot/reset password, email verification, delete account | NOT PRESENT | |
| Home screen | WORKING | Skeletons, pull to refresh, per-section Retry; `get-me` 401 → token removed → `/login` |
| Offline detection | PARTIAL | Home screen only |
| Text search + search history | WORKING | Recent searches shown while focused; tapping one runs it. Results carry no price (see §7a) |
| Featured properties | WORKING | Horizontal cards on Home; hidden if empty |
| Explore list | PARTIAL | Only first 10 results (H4) |
| Filters | PARTIAL | No UI for type, purpose, size unit; Reset incomplete |
| Property details | WORKING | Some fields not shown |
| Call owner | WORKING | `tel:` link |
| WhatsApp / Book Visit | NOT PRESENT | Commented out |
| Save / unsave favourite | PARTIAL | Home cards (optimistic, rollback) and Explore. Explore hearts can be stale after saving on Home |
| Saved properties screen | WORKING | Hardcoded "Verified" badge and "Marla" (M7) |
| Create listing | PARTIAL | Failures are silent (H3) |
| Edit listing | PARTIAL | Many fields not editable, photos not editable |
| My listings + delete | WORKING | Stale after editing (M5); delete dialog won't work on web |
| View counter | WORKING (client side) | `track-view` posted on each details open |
| Admin verify / feature / delete | WORKING (client side) | Server permission checks NOT CONFIRMED |
| Edit profile | PARTIAL | Avatar upload fails silently; web upload broken |
| "Sell It For Me" premium | REMOVED from Home | File still exists, unused |
| Footer social links | REMOVED from Home | File still exists, unused |
| Stats / trust / how-it-works | REMOVED from Home | Files still exist, unused |

## 7a. Home redesign notes

**Card:** `components/home/PropertyCard.jsx` (`list` / `featured`). Prices: `PKR 90 Lakh`, `PKR 1.25 Crore`, `PKR 45,000`. "Verified" only if `isVerified` is true. Empty or 0 specs are hidden.

**Backend response shapes seen at runtime**
- `GET /property/all` honours `purpose` and `propertyType`, but its items have **no** `purpose`, `propertyType`, `isVerified` or `createdAt`. So Home's Explore cards show no purpose tag or Verified badge, and the client-side filter check cannot verify anything.
- `POST /property/search-properties` items have only `_id, title, desc, address, city, state, country, images`. Cards show "See details for price".
- `GET /property/featured-properties` includes `purpose` and `isVerified`.
- The purpose switch and category chips filter only the Explore list, not Featured.

**Not tested:** logout and login as another user, 401, offline, error/Retry states, pull to refresh, a 360 dp wide screen, 3-button navigation, iOS, web, posting/editing/deleting data, the edit-profile save path. Commercial and Office chips are inconclusive: after one tap the chip row appeared to jump back to the start (possibly emulator interference); check by hand.

## 8. User roles and permissions

**Signup:** username, email, password (≥ 8, must match confirm) → `POST /auth/signup` → "please login" → `/login`. No token is issued at signup.

**Login:** email, password, confirm password (client rule only) → `POST /auth/login` → `data.token` saved as `userToken` → `router.push("/")`.

**Session:** Login and Signup redirect to `/` if a token exists. Home and Profile redirect to `/login` if there is none. Only Home handles 401. Logout does `AsyncStorage.clear()`, then `dismissAll` and `replace("/login")`, which unmounts the tabs so no previous user data stays in memory. No other screen checks.

**Roles** — two independent things:
- `role`: `"Buyer"` | `"Seller"` | `"Broker"`, chosen by the user in Edit Profile (UI default `Buyer`; server default NOT CONFIRMED; Profile shows "Member" if empty).
- `isAdmin`: boolean from `get-me`; the app never sets it.

| Capability | Buyer | Seller / Broker (or empty role) | Admin |
|---|---|---|---|
| Browse, search, filter, details, call, save | yes | yes | yes |
| Profile menu "View Your Listings" / "List Your Property" | hidden | shown | follows own `role` |
| Post via tab-bar "+" or Home banner | **yes (bypasses restriction, M2)** | yes | yes |
| "My Listings" tab | **shown to everyone** | yes | yes |
| Edit/delete own listings | menu hidden (direct route only) | yes | follows own `role` |
| "View All Properties" admin menu | no | no | yes |
| Verify / feature / delete any listing | no (UI) | no (UI) | yes |

All restrictions above are UI-only in this repo. Seller and Broker behave identically. Backend enforcement: NOT CONFIRMED.

## 9. Real estate flows

**Listing creation** (`listProperty.jsx`): fill form → pick images (`selectionLimit: 5`, quality 0.7) → client requires title, price, address, city, areaSize, phone, description and ≥ 1 image → each image uploaded one by one to Cloudinary → numbers converted, `state` defaults to `"N/A"`, `country` to `"Pakistan"` → `POST /property/list-property` → success alert → home. Upload and API errors are not shown to the user.
- Options: propertyType `House, Apartment, Plot, Commercial, Office`; purpose `For Sale, For Rent`; sizePostfix `Marla, Kanal, Sq. Ft., Sq. Yd.`; status `Available, Sold, Pending`.
- Amenities: utilities (electricity, gas, water), security (cctv, guard, gatedCommunity), extraFeatures (gym, swimmingPool, garden, kidsPlayArea).

**Search** (`(tabs)/index.jsx`): text → `POST /property/search-properties {search}`; results replace Home content until cleared (X or Android back). Matching is server-side. History is `user.savedSearch`, copied and reversed, max 8.

**Filters** (`allProperties.jsx`): city, country, min/max price, min/max area, bedrooms, bathrooms, and 10 amenity toggles → applied with "APPLY FILTERS" as query params on `GET /property/all?page&limit=10`. State also holds `sizePostfix`, `propertyType`, `purpose` with no inputs (purpose chips are commented out, and used values `Sale/Rent`, which differ from stored `For Sale/For Rent`). No sorting.

**Property details** (`propertyDetails.jsx`): carousel with counter, purpose tag, price, title, address + city, bedrooms/bathrooms/area/parking, description, 8 amenities (not gatedCommunity or kidsPlayArea), owner initial + username, call button. `status` and verification are not shown.

**Images:** Cloudinary unsigned upload from the device; backend stores URL array `images`. First image is the cover. Images cannot be changed after creation.

**Maps: NOT PRESENT.** Location is plain text (address, city, state, country).

**Contact/inquiry:** phone call only (`tel:` + listing `phone`). Inquiry form, chat, email, WhatsApp, booking: **NOT PRESENT**.

**Admin approval** (`adminProperties.jsx`): admin toggles `isVerified` and `isFeatured`, or deletes. No reject state, reason or notification. Whether unverified listings are visible publicly is decided by the backend: NOT CONFIRMED.

**Payments: NOT PRESENT.** **Push notifications: NOT PRESENT.**

## 10. Database (inferred; no schema in this repo)

Database engine, collection names, indexes, validation and **security rules: NOT CONFIRMED / not present in this repo**. Details: `agent-docs/database.md`.

**User**
| Field | Type | Notes |
|---|---|---|
| username, email | string | set at signup |
| password | string | sent at signup/login; storage/hashing NOT CONFIRMED |
| googleId | string | sent by disabled Google flow |
| firstName, lastName, phone, country, city, description, profilePic | string | edit profile (`description` = bio) |
| role | "Buyer" / "Seller" / "Broker" | |
| isAdmin | boolean | read only |
| savedSearch | string[] | read on Home |
| savedProp | array | referenced only in commented code; likely favourites |
| createdAt | date | "Registered On" |

**Property**
| Field | Type |
|---|---|
| _id | id |
| title, desc, address, city, state, country, phone | string (`desc` is the description) |
| price, bedrooms, bathrooms, areaSize, parking | number (edit screen sends strings) |
| propertyType, purpose, sizePostfix, status | string enums (see §9) |
| utilities {electricity, gas, water} | booleans |
| security {cctv, guard, gatedCommunity} | booleans |
| extraFeatures {gym, swimmingPool, garden, kidsPlayArea} | booleans |
| images | string[] (URLs) |
| createdBy | ref to User, populated with at least `username` |
| isVerified, isFeatured | boolean |
| totalViews | number |
| createdAt | date |

Relationships: User 1—N Property (`createdBy`); User N—N Property (favourites).

## 11. API (as called by the app; backend not in repo)

All paths are relative to `BASE_URL`. "Auth" = app sends `Authorization: Bearer <userToken>`. Server-side enforcement is NOT CONFIRMED. Details: `agent-docs/api.md`.

| Method | Path | Purpose | Input | Output the app reads | Auth |
|---|---|---|---|---|---|
| POST | `/auth/signup` | Register | body `{username,email,password}` | `success`, `message` | no |
| POST | `/auth/login` | Login | body `{email,password}` | `data.token` | no |
| POST | `/auth/continue-with-google` | Google login (**disabled in app**) | body `{email,username,googleId}` | `data.token` | no |
| GET | `/auth/get-me` | Current user | — | `data` = User | yes |
| PUT | `/auth/edit-user` | Update profile | `{firstName,lastName,phone,role,country,city,description,profilePic}` | `success` | yes |
| GET | `/property/all` | Browse/filter | query `page,limit` + filters | `data.properties`, `data.totalPages` | yes |
| GET | `/property/:id` | One property | path id | `data` = Property | yes |
| GET | `/property/featured-properties` | Featured | — | `data[]` | yes |
| POST | `/property/search-properties` | Text search | `{search}` | `data[]` | yes |
| GET | `/property/userProperties` | My listings | query `page,limit` | `data.properties`, `data.totalProperties`, `data.totalPages` | yes |
| POST | `/property/list-property` | Create | Property fields + `images[]` | `success`, `message` | yes |
| PUT | `/property/edit-property` | Update | `{propertyId, ...propertyObject}` | `success`, `message` | yes |
| DELETE | `/property/delete-property` | Delete | body `{propertyId}` | 2xx | yes |
| POST | `/property/track-view` | Count view | `{propertyId}` | ignored | yes |
| GET | `/property/my-favorites` | Favourites | — | `success`, `data[]` | yes |
| PUT | `/property/save` | Add favourite | `{propertyId}` | ignored | yes |
| PUT | `/property/unsave` | Remove favourite | `{propertyId}` | `success` | yes |
| GET | `/property/admin/all` | Admin list | — | `data.properties`, `data.totalProperties` | yes (admin) |
| PUT | `/property/verify-property` | Verify | `{propertyId,isVerified}` | `success` | yes (admin) |
| PUT | `/property/feature-property` | Feature | `{propertyId,isFeatured}` | `success` | yes (admin) |

## 12. Third-party services

| Service | Used for | Where |
|---|---|---|
| Vercel | Hosts the backend API | `app/utils/constants.js` |
| Cloudinary | Image hosting, unsigned direct upload | `(screens)/listProperty.jsx`, `(screens)/editProfile.jsx` |
| Google Sign-In | Social login (commented out) | `(screens)/login.jsx`, plugin in `app.json` |
| Expo / EAS | Build and submit | `eas.json`, `app.json` |
| Google Play | Distribution (internal track) | `eas.json` |

No analytics, crash reporting, maps, payment, SMS or email SDKs.

## 13. Environment variables

Present in `.env` and `.env.example`. **None of the `EXPO_PUBLIC_*` variables is read by the code**; the values are hardcoded in source instead. The two Cloudinary values in the env files **differ from the hardcoded ones**; which pair is correct is NOT CONFIRMED (the app uses the hardcoded pair), so check before wiring env vars in.

| Name | Intended purpose |
|---|---|
| `EXPO_OS` | Set by Expo to the target platform; read by `components/external-link.tsx`, `components/haptic-tab.tsx` (both unused) |
| `EXPO_PUBLIC_API_URL` | Backend base URL (code uses `BASE_URL` constant) |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google OAuth web client id (code has it inline, commented out) |
| `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary account name (hardcoded in two screens) |
| `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Cloudinary unsigned preset (hardcoded in two screens) |

Also required outside env: `service-account.json` (Play submit key, not committed).

## 14. Design system

The redesigned Home and tab bar use `components/home/theme.js`. Every other screen still repeats literals in its own `StyleSheet`.

- **Colors:** primary `#1B5E20`; secondary `#2E7D32`; accent `#4CAF50`; light greens `#E8F5E9`, `#F1F8E9`, `#C8E6C9`, `#A5D6A7`; backgrounds `#FFFFFF`, `#F8FAF8`, `#F8FAFC`, `#F9F9F9`, `#F4F7F4`; text `#1A1A1A`, `#333`, `#666`, `#999`; danger `#FF5252`, `#D32F2F`, `#C62828`, `#EF4444`; success `#10B981`; featured amber `#F59E0B`; favourite heart `red`.
- **Typography:** system font; headings weight 700–900, 18–34 px.
- **Shape:** cards radius 15–25, inputs/buttons 10–15, soft elevation/shadows.
- **Icons:** `Ionicons`, `MaterialCommunityIcons`, `FontAwesome5`, `AntDesign`, `Feather`.
- **Reusable components:** `PropertyList` (Explore only), `Navbar` and home sections, `NoInternetScreen`. Small helpers (FilterChip, Checkbox, InputField, DetailRow) are redefined per screen. Property cards are implemented 4 more times separately.
- **Theme:** `app.json` forces light; `_layout.tsx` still picks a navigation theme from the color scheme. `constants/theme.ts` is unused by app screens.
- **Languages:** English UI only, hardcoded strings. No i18n. **RTL: NOT PRESENT** (no Urdu). Some code comments are Roman Urdu.
- **Safe areas:** Home and the tab bar use `react-native-safe-area-context`; other screens use manual padding.

## 15. Coding conventions

- Screens: functional components in `app/(screens)/<camelCase>.jsx`, default export, `StyleSheet.create` at the bottom, 4-space indent. Components: `PascalCase.jsx` in `app/components/`.
- State: local `useState` / `useEffect` only. No Redux, Context or query library.
- API pattern:
  ```js
  const token = await AsyncStorage.getItem('userToken');
  const res = await axios.get(`${BASE_URL}/...`, { headers: { Authorization: `Bearer ${token}` } });
  if (res.data.success) setX(res.data.data);
  ```
- Errors: `Alert.alert(title, error.response?.data?.message || fallback)` or `console.error`.
- Navigation: `useRouter()`; `router.push({ pathname: '/propertyDetails', params: { id } })`; read with `useLocalSearchParams()`.
- When changing code: follow the existing JSX style; put new screens in `(screens)` and register them in `_layout.tsx`; send property fields with the exact names in §10; use `desc`, not `description`, for property text.

## 16. Issues

Full explanations and line references: `agent-docs/issues.md` (same IDs). Paths are under `app/` unless shown otherwise; `s/` = `app/(screens)/`, `c/` = `app/components/`.

### HIGH
| ID | Issue | File |
|---|---|---|
| H1 | **Fixed on this branch** (was: Home spins forever if `get-me` fails). Other screens still do not handle 401 | `(tabs)/index.jsx` |
| H2 | Profile crashes if `get-me` fails (`user.role` on null) | `s/profile.jsx` |
| H3 | Create-listing errors are swallowed; failed image uploads are ignored and the listing is still submitted | `s/listProperty.jsx` |
| H4 | Explore never loads page 2: max 10 properties | `s/allProperties.jsx`, `c/PropertyList.jsx` |
| H5 | Cloudinary account name + unsigned upload preset hardcoded in the app: anyone who extracts them can upload to the account | `s/listProperty.jsx`, `s/editProfile.jsx` |
| H6 | Google login contract sends only email/name/id, no verifiable token: account takeover if the endpoint is live and trusts it (backend NOT CONFIRMED) | `s/login.jsx` |
| H7 | Google plugin has no `googleServicesFile`/`iosUrlScheme`; Android build is likely to fail on the missing `google-services.json` (NOT CONFIRMED) | `app.json` |

### MEDIUM
| ID | Issue | File |
|---|---|---|
| M1 | No route guards; admin/other screens reachable by deep link; permissions UI-only | `s/*`, `_layout.tsx` |
| M2 | Buyers can post via the "+" tab button and see My Listings | `components/home/TabBar.jsx` |
| M3 | Edit sends the whole server object back (incl. `isVerified`, `isFeatured`, `createdBy`, `totalViews`), numbers as strings, no validation | `s/editProperty.jsx` |
| M4 | Edit screen lacks many fields and photo editing | `s/editProperty.jsx` |
| M5 | **Fixed on this branch**: My listings refetches on focus | `(tabs)/userProperties.jsx` |
| M6 | Reads `description`, field is `desc`: real descriptions never shown in cards | `c/PropertyList.jsx`, `c/SearchSection.jsx` |
| M7 | Saved cards always say "Verified" and "Marla" | `s/savedProperties.jsx` |
| M8 | Tapping a heart reloads the whole Explore list | `c/PropertyList.jsx`, `s/allProperties.jsx` |
| M9 | **Fixed on this branch**: `savedSearch` is copied before reversing | `(tabs)/index.jsx` |
| M10 | Avatar upload failure still reports success; upload format does not work on web | `s/editProfile.jsx` |
| M11 | `Alert.alert` does nothing on web (errors invisible, delete confirm never fires) | many screens |
| M12 | Login uses `push`, so Back from Home can return to Login | `s/login.jsx` |
| M13 | JWT stored unencrypted in AsyncStorage | `s/login.jsx` |
| M14 | Crash if a property has no populated `createdBy` | `c/PropertyList.jsx`, `s/propertyDetails.jsx` |
| M15 | Package versions do not match Expo SDK 54 (notably `expo-linear-gradient` 55) | `package.json` |
| M16 | `components/` and `utils/` inside `app/` are treated as routes | `app/` |
| M17 | "Add more" photo tile replaces the selection | `s/listProperty.jsx` |
| M18 | Config hardcoded; env variables unused | `utils/constants.js`, screens |
| M19 | Invented statistics/claims: no longer on Home, files remain | `c/StatsSection.jsx`, `c/TrustSection.jsx` and others |
| M20 | No password reset, email verification or account deletion (Play Store requires deletion) | app-wide |
| M21 | Admin list has no pagination in the client | `s/adminProperties.jsx` |
| M22 | Filters incomplete; Reset leaves price/area text and does not refetch | `s/allProperties.jsx` |
| M23 | `reset-project` script can delete the app source | `scripts/reset-project.js`, `package.json` |
| M24 | No tests or CI | repo |

### LOW
| ID | Issue | File |
|---|---|---|
| L1 | Lowercase component names (11 of the lint errors) | `s/editProperty.jsx`, `s/savedProperties.jsx` |
| L2 | Hook called inside `renderItem` | `c/PropertyList.jsx` |
| L3 | Stray two backticks in JSX (dev console error) | `s/editProfile.jsx:238` |
| L4 | Unused template code and assets | `components/`, `constants/`, `hooks/`, `modal.tsx`, `assets/images/` |
| L5 | Unused dependencies, imports, variables | `package.json`, screens |
| L6 | **Fixed on this branch**: `(tabs)` now exists | `_layout.tsx` |
| L7 | UI-only buttons; commented WhatsApp/Book Visit; empty bottom bar | `c/Footer.jsx`, `c/PostPropertySection.jsx`, `s/propertyDetails.jsx` |
| L8 | Details omits status, gated community, kids area; no save button | `s/propertyDetails.jsx` |
| L9 | **Fixed on this branch** (search UX) | `(tabs)/index.jsx` |
| L10 | Hardcoded "Pakistan"/"Marla", unformatted price, 10-char titles, "Listenings" typo, loaded count shown as total | several |
| L11 | Duplicate `get-me` calls, no request timeouts | `index.jsx`, all |
| L12 | Deprecated `ImagePicker.MediaTypeOptions`; invalid style `borderWeight` | `s/listProperty.jsx`, `s/editProfile.jsx`, `s/adminProperties.jsx` |
| L13 | README claims features that don't exist (central Axios interceptor, `expo-image`, haptics, picker) | `README.md` |
| L14 | iOS configuration incomplete | `app.json`, `eas.json` |

**TODO/FIXME comments:** none found. Temporary-disable markers: `GOOGLE-AUTH-DISABLED` in `s/login.jsx`.
**Dummy data:** home statistics and marketing copy (M19); country/city suggestion lists in `s/editProfile.jsx` (static, intentional).

## 17. Next steps (priority order)

1. Verify backend security: auth on every route, admin checks, ownership on edit/delete, field whitelist on edit and `edit-user` (M1, M3).
2. Lock down Cloudinary (signed uploads or a restricted preset; rotate the preset) and remove real values from `.env.example` (H5).
3. Run an EAS Android build; either remove the Google plugin or supply its config (H7).
4. Central axios client with env-based URL, timeout and 401 → logout; fix Home/Profile failure states (H1, H2, M18).
5. Fix listing creation feedback and upload failure handling (H3, M17).
6. Add pagination to Explore; finish filters (H4, M22).
7. Before re-enabling Google login, send and verify the Google ID token (H6).
8. Fix data display bugs (M5–M10) and role bypass (M2).
9. Store readiness: account deletion, password reset, truthful marketing copy (M19, M20).
10. Cleanup: move components out of `app/`, delete template code, align versions, fix lint, add tests.
11. Product gaps if wanted: full edit (incl. photos), maps, WhatsApp/inquiry, Urdu/RTL, iOS setup.
