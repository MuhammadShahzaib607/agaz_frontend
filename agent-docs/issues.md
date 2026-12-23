# Issues (detail)

IDs match `agent.md` §16. Line numbers refer to commit `b7f4e04`. `s/` = `app/(screens)/`, `c/` = `app/components/`. Nothing was fixed.

## HIGH

**H1 — Home never leaves the spinner on error.** `app/index.jsx:39-59, 80-86`. If `get-me` fails (expired/invalid token, 5xx, network), `loading` becomes false but `user` stays null and the second spinner renders permanently. The token is not cleared, so restarting does not help; the user must clear app data or reinstall. No 401 handling exists anywhere.

**H2 — Profile crash.** `s/profile.jsx:133,148`. `user.role` / `user.isAdmin` are accessed without `?.`; a failed fetch leaves `user` null → TypeError.

**H3 — Silent listing failures.** `s/listProperty.jsx:68-77, 120-124`. `Alert.alert("Error", ...)` is commented out, so a rejected submission shows nothing. Upload failures are only logged; missing `secure_url` is skipped, so a listing can be submitted with fewer or zero images despite the "at least one image" check.

**H4 — No pagination in Explore.** `s/allProperties.jsx:22, 37-66`. `page` is never changed, `totalPages` is stored but unused, `PropertyList` has no `onEndReached`.

**H5 — Open Cloudinary upload.** `s/listProperty.jsx:65-69`, `s/editProfile.jsx:110-113`. Unsigned preset and account name are in the app bundle and in git history. (The Cloudinary entries in `.env`/`.env.example` are different values from these; NOT CONFIRMED which are current.) Anyone can upload arbitrary files within the preset's limits (limits NOT CONFIRMED).

**H6 — Google identity not verifiable.** `s/login.jsx:81-85`. The request body is only email, name, Google id. If the backend endpoint is still deployed and issues a JWT on that basis, anyone who knows an email can log in as that user. Backend NOT CONFIRMED.

**H7 — Build configuration.** `app.json` lists `@react-native-google-signin/google-signin` with no options. Without options the plugin uses its Firebase mode, which applies the `com.google.gms.google-services` Gradle plugin; no `android.googleServicesFile` is configured and no `google-services.json` exists in the repo, so an Android build is likely to fail. For the non-Firebase mode it needs `iosUrlScheme`. NOT CONFIRMED by building (the latest commit is titled "create build 3.0").

## MEDIUM

- **M1** No screen except login, signup, home, profile checks the token; `adminProperties` has no `isAdmin` check. With the `agaz://` scheme these routes can be opened directly. Security depends entirely on the backend.
- **M2** `c/PostPropertySection.jsx:21` pushes `/listProperty` for every role.
- **M3** `s/editProperty.jsx:42-49, 78-81` spreads the server object (including populated `createdBy`) into the update body. If the backend accepts it blindly, an owner could also craft `isVerified`/`isFeatured`. Numeric fields are sent as strings; required fields can be emptied.
- **M4** Missing inputs listed in `screens.md`.
- **M5** `s/userProperties.jsx:84-86` fetches only on mount; returning from edit shows old values. A refresh during an in-flight load returns early and can leave the refresh spinner on (line 29).
- **M6** `c/PropertyList.jsx:78`, `c/SearchSection.jsx:124` use `item.description`; the field is `desc`.
- **M7** `s/savedProperties.jsx:95, 115`.
- **M8** `refreshTrigger` starts as a number and `PropertyList` toggles it as a boolean; each heart tap refetches with a full spinner, unmounting the list and losing scroll position (`c/PropertyList.jsx:63`, `s/allProperties.jsx:64-66, 109-115`).
- **M9** `app/index.jsx:99` `user.savedSearch.reverse()` reverses in place on every render, so history order flips; throws if `savedSearch` is undefined.
- **M10** `s/editProfile.jsx:99-133`. Failure returns null and is ignored; on web the `{uri}` object is not a file. Picking is not restricted to a size.
- **M11** React Native Web's `Alert.alert` is a no-op; affects validation messages and delete confirmations.
- **M12** `s/login.jsx:58` uses `router.push("/")`; the Login screen stays under Home. `s/profile.jsx:60` and `s/listProperty.jsx:119` also push new Home instances.
- **M13** Token in plain AsyncStorage; consider `expo-secure-store`.
- **M14** `c/PropertyList.jsx:141-143`, `s/propertyDetails.jsx:137-139`.
- **M15** Expected by SDK 54: `expo-linear-gradient ~15.0.8` (declared ^55.0.13), `@react-native-community/netinfo 11.4.1` (^12.0.1), `@react-native-picker/picker 2.11.1`, `expo-image-picker ~17.0.10`, `expo-dev-client ~6.0.20` (last two are minor).
- **M16** Expo Router treats `app/components/*` and `app/utils/constants.js` as routes (missing-default-export warnings for the latter).
- **M17** `s/listProperty.jsx:46-49` overwrites `selectedImages`.
- **M18** `app/utils/constants.js`, Cloudinary literals, `s/login.jsx:29` (commented Google web client id).
- **M19** User counts, "bank-grade encryption", "every property is manually checked", "thousands of deals", "millions of verified buyers" are static text with no data behind them; a store-policy and trust risk.
- **M20** No such screens or endpoints in the app.
- **M21** `s/adminProperties.jsx:37-52` requests everything at once (server limit NOT CONFIRMED).
- **M22** `s/allProperties.jsx:72-81, 157-163`: price/area inputs are uncontrolled so Reset does not clear them; Reset does not refetch until Apply; no UI for `propertyType`, `purpose`, `sizePostfix`.
- **M23** `scripts/reset-project.js` moves or deletes `app`, `components`, `hooks`, `constants`, `scripts`.
- **M24** No test framework or CI workflow.

## LOW

- **L1** `editProperty`, `savedProperties` not PascalCase: ESLint `rules-of-hooks` errors (6 + 5); runs, but the React Compiler may not optimize them (NOT CONFIRMED).
- **L2** `c/PropertyList.jsx:76` `useRouter()` in `renderItem`. It currently works because that hook only uses React `use()`; fragile across upgrades.
- **L3** `s/editProfile.jsx:238` `</View>``` renders raw text inside a View ("Text strings must be rendered within a <Text> component").
- **L4** `components/*` (parallax, collapsible, haptic tab, hello wave, external link, icon symbol), `constants/theme.ts`, `hooks/use-theme-color.ts`, `app/modal.tsx`, React logo images and other unused images (`agaz.png`, `icon.png`, `splash-icon.png`, `android-icon-*`, `partial-react-logo.png`, `react-logo*`).
- **L5** See `npm run lint` warnings; unused packages listed in `agent.md` §2.
- **L6** `app/_layout.tsx:8-10`.
- **L7** `c/Footer.jsx:19-22`, `c/PostPropertySection.jsx:35`, `s/propertyDetails.jsx:153-162`.
- **L8** `s/propertyDetails.jsx:120-131`. Carousel index uses `Math.ceil`, so the counter jumps early.
- **L9** `c/SearchSection.jsx:70-73, 96-111`.
- **L10** `c/PropertyList.jsx:118`, `c/SearchSection.jsx:126`, `s/savedProperties.jsx:110`, `s/profile.jsx:136`, `s/userProperties.jsx:193`.
- **L11** `app/index.jsx` calls `get-me` from two effects on mount. `isConnected` can initially be `null` in NetInfo, which may flash the offline screen (NOT CONFIRMED).
- **L12** `s/listProperty.jsx:40`, `s/editProfile.jsx:92`, `s/adminProperties.jsx:251`.
- **L13** `README.md`.
- **L14** No `ios.bundleIdentifier`.

## Lint summary at this commit
54 problems: 15 errors (11 hook-rule errors from L1, 1 from L2, 3 unescaped quotes) and 39 warnings (unused variables, missing hook dependencies).
