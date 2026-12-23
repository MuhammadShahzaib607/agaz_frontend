# Screens (detail)

All paths are under `app/`. Every screen is registered in `_layout.tsx` with its header hidden (except `modal`).

## Root layout — `_layout.tsx`
`ThemeProvider` (dark/light from system scheme) → `Stack` → `StatusBar style="auto"`. Exports `unstable_settings.anchor = '(tabs)'` (no such group exists).

## `/` Home — `index.jsx`
- State: `user`, `loading`, `refreshTrigger` (boolean), `isConnected`.
- On mount: NetInfo listener (re-fetches when connected) and `fetchUserData()`.
- `fetchUserData`: offline → show `NoInternetScreen`; no token → `router.replace('/login')`; else `GET /auth/get-me`.
- Render: offline screen → spinner while loading → spinner if no `user` (never ends after an error) → ScrollView: `Navbar(profilePic)`, `HeroSection`, `SearchSection(savedSearch, refreshTrigger, setRefreshTrigger)`, `StatsSection`, `PostPropertySection`, `TrustSection`, `HowItWorks`, `Footer`.

### Home components (`components/`)
- **Navbar**: `assets/images/logo.webp`; avatar (or person icon) → `/profile`.
- **HeroSection**: "Find Your Perfect Dream Home"; "Explore All Properties" → `/allProperties`.
- **SearchSection**:
  - Loads `GET /property/featured-properties` (list reversed) on mount and whenever `savedSearch` reference changes.
  - Focusing the input shows history; tapping an entry only copies it into the input.
  - Search button → `POST /property/search-properties`, then flips `refreshTrigger` (Home refetches the user to refresh history).
  - Card: first image, title, `address` (reads non-existent `description` first), `PKR {price}`, "View Details".
  - After any search the featured list is not restored until the screen remounts.
- **StatsSection**: hardcoded `100k+ Active Users`, `20k+ For Sell`, `36k+ For Rent`, `17k+ Successful`.
- **PostPropertySection**: "Start Posting" → `/listProperty`; "Explore Premium" → `/allProperties`.
- **TrustSection**, **HowItWorks**: static text.
- **Footer**: brand, four social icons without actions, current year.
- **NoInternetScreen**: "Try Again" re-runs the fetch.

## `/login` — `(screens)/login.jsx`
- Fields: email, password, confirm password (show/hide toggles).
- Rules: all filled; passwords equal; length ≥ 8.
- `POST /auth/login` → save `userToken` → `router.push('/')`. Failure → alert with server `message`.
- Mount: if token exists → `router.replace('/')`.
- "Signup" link → `/signup`.
- Google button and handler are commented out (`GOOGLE-AUTH-DISABLED`). The old handler: `GoogleSignin.signOut()` → `signIn()` → `POST /auth/continue-with-google`.

## `/signup` — `(screens)/signup.jsx`
Username, email, password, confirm; same password rules; `POST /auth/signup`; alert "Account created! Please login." → `/login`. No email format check on the client.

## `/profile` — `(screens)/profile.jsx`
- Mount: no token → `/login`; `GET /auth/get-me`.
- Shows avatar or initial, username, role tag (`user.role` or "Member"), email, phone, "city, country", registration date, bio.
- Header: back → `push('/')`; pencil → `/editProfile`.
- Menu: Saved Properties → `/savedProperties`; (role ≠ "Buyer") "View Your Listenings" → `/userProperties`, "List Your Property" → `/listProperty`; (`isAdmin`) "View All Properties" → `/adminProperties`.
- Logout: `AsyncStorage.clear()` → `replace('/login')`. No confirmation, no server call.
- A stats row is commented out.

## `/editProfile` — `(screens)/editProfile.jsx`
- Loads `get-me` into: firstName, lastName, phone, role, country, city, description, profilePic.
- Avatar: image library (no crop), quality 0.7.
- Role buttons: Buyer / Seller / Broker.
- Country and City: free text with suggestions from static arrays `COUNTRIES` and `CITIES` (shown after 3 characters).
- Save: if the image changed, upload to Cloudinary; `PUT /auth/edit-user`; success → `replace('/profile')`. Full-screen loader while saving.

## `/listProperty` — `(screens)/listProperty.jsx`
- Sections: Images, Basic Details (title, description, price, phone), Specifications (bedrooms, bathrooms, area, parking), Type & Status (bottom-sheet pickers: type, purpose, unit, status), Location (address, city, state, country), Amenities chips.
- Defaults: country Pakistan, House, For Sale, Marla, Available, all amenities off.
- Image UI: upload box → "Preview N Images" → thumbnails + "+" tile (re-opens picker and replaces the selection).
- Submit: see `agent.md` §9. Success → alert + `push('/')`. Error → only `console.log`.

## `/editProperty?id=` — `(screens)/editProperty.jsx`
- Loads `GET /property/:id`, spreads the whole object into form state, numbers converted to strings. Load failure → alert + back.
- Editable: title, desc, price, phone, address, city, state, areaSize, bedrooms, utilities (electricity, gas, water), cctv, guard, gym, garden.
- **Not editable:** images, country, bathrooms, parking, sizePostfix, propertyType, purpose, status, gatedCommunity, swimmingPool, kidsPlayArea.
- Save: `PUT /property/edit-property { propertyId, ...formData }` → alert → back.

## `/userProperties` — `(screens)/userProperties.jsx`
- `GET /property/userProperties?page&limit=10`; infinite scroll + pull to refresh.
- Header shows "Total Properties: N" where N = number loaded so far.
- Client-side chips: All / Verified / Unverified (loaded items only).
- Card: cover, verification badge, view count, edit → `/editProperty`, delete (confirm → `DELETE`), type • purpose, date (`DD-MMMM-YYYY`), title, address, price, area, "View Details".

## `/allProperties` — `(screens)/allProperties.jsx` + `components/PropertyList.jsx`
- Header: back, "EXPLORE", filter button (full-screen modal).
- `GET /property/all` with `page`, `limit=10` and all filter keys (empty strings and `false` values included). `page` is never incremented.
- Refetches when `refreshTrigger` changes (Apply button, or a save/unsave).
- `PropertyList`: "Found N Properties"; card with cover, price, heart (optimistic save/unsave with rollback), title, "Views: N", "city, Pakistan", beds/baths/area, short description (always the fallback text), owner, "View Details". Tapping the card body does nothing.

## `/propertyDetails?id=` — `(screens)/propertyDetails.jsx`
- `GET /property/:id`, then `POST /property/track-view`.
- "Property not found" if loading fails.
- Carousel, back button, counter, details, owner card with call button. Bottom bar is empty.

## `/savedProperties` — `(screens)/savedProperties.jsx`
- `GET /property/my-favorites`; count badge; pull to refresh.
- Card → details; trash → optimistic `PUT /property/unsave`, refetch on failure.
- Empty state button → `/allProperties`.

## `/adminProperties` — `(screens)/adminProperties.jsx`
- `GET /property/admin/all`; header badge shows `totalProperties`.
- Client filters: All / Verified / Unverified / Featured.
- 2-column grid: cover, views, title, price; buttons: details, verify toggle, feature toggle, delete (confirm). Modal spinner during actions.
- No client-side admin check inside the screen.

## `/modal` — `modal.tsx`
Expo template "This is a modal". Nothing links to it.
