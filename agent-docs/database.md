# Data model (inferred from the client)

**There is no database code, schema, migration or security rule file in this repository.** Everything below is derived from what the app sends and reads. Engine (MongoDB suggested by `_id` and code comments mentioning "Schema"), collection names, types enforced, defaults, indexes and security rules are **NOT CONFIRMED**.

The only client storage is AsyncStorage key `userToken`.

## User

| Field | Type | Written by app | Read by app |
|---|---|---|---|
| username | string | `(screens)/signup.jsx`, Google flow | profile, property owner name |
| email | string | signup, login | `(screens)/profile.jsx` |
| password | string | signup, login | never |
| googleId | string | disabled Google flow | never |
| firstName, lastName | string | `(screens)/editProfile.jsx` | editProfile |
| phone | string | editProfile | profile, editProfile |
| country, city | string | editProfile | profile, editProfile |
| description | string | editProfile | profile (bio) |
| profilePic | string (URL) | editProfile | home navbar, profile |
| role | "Buyer" \| "Seller" \| "Broker" | editProfile | profile (menu gating) |
| isAdmin | boolean | never | profile |
| savedSearch | string[] | never (presumably server) | `index.jsx` |
| savedProp | array | via save/unsave endpoints (NOT CONFIRMED) | only in commented code |
| createdAt | date | server | profile |

## Property

| Field | Type | Set on create | Editable in app | Where shown |
|---|---|---|---|---|
| _id | id | server | — | keys, routes |
| title | string, required in UI | yes | yes | everywhere |
| desc | string, required in UI | yes | yes | details only |
| price | number, required in UI | yes | yes | cards, details |
| phone | string, required in UI | yes | yes | call button |
| address | string, required in UI | yes | yes | details, my listings |
| city | string, required in UI | yes | yes | cards, details |
| state | string, default "N/A" | yes | yes | not shown |
| country | string, default "Pakistan" | yes | no | not shown |
| bedrooms, bathrooms, parking | number, default 0 | yes | bedrooms only | details, Explore cards |
| areaSize | number, required in UI | yes | yes | cards, details |
| sizePostfix | "Marla" \| "Kanal" \| "Sq. Ft." \| "Sq. Yd." | yes | no | cards, details |
| propertyType | "House" \| "Apartment" \| "Plot" \| "Commercial" \| "Office" | yes | no | my listings |
| purpose | "For Sale" \| "For Rent" | yes | no | details, my listings |
| status | "Available" \| "Sold" \| "Pending" | yes | no | not shown |
| utilities | {electricity, gas, water: bool} | yes | yes | details, filters |
| security | {cctv, guard, gatedCommunity: bool} | yes | cctv, guard | details, filters |
| extraFeatures | {gym, swimmingPool, garden, kidsPlayArea: bool} | yes | gym, garden | details, filters |
| images | string[] (Cloudinary URLs) | yes | no | cards, carousel |
| createdBy | User ref, populated `{username}` | server | — | owner |
| isVerified | boolean | server (default NOT CONFIRMED) | admin | my listings, admin |
| isFeatured | boolean | server | admin | admin, featured list |
| totalViews | number | server | — | cards, admin |
| createdAt | date | server | — | my listings |

`description` is read by `components/PropertyList.jsx` and `components/SearchSection.jsx` but is never written; treat it as a client bug (unless the backend adds it, NOT CONFIRMED).

## Relationships
- User 1 — N Property (`createdBy`).
- User N — N Property (favourites; storage location NOT CONFIRMED).

## Example property sent on create
```json
{
  "title": "...", "desc": "...", "price": 0, "address": "...", "city": "...",
  "state": "N/A", "country": "Pakistan", "phone": "...",
  "bedrooms": 0, "bathrooms": 0, "areaSize": 0, "parking": 0,
  "propertyType": "House", "purpose": "For Sale", "sizePostfix": "Marla", "status": "Available",
  "utilities": { "electricity": false, "gas": false, "water": false },
  "security": { "cctv": false, "guard": false, "gatedCommunity": false },
  "extraFeatures": { "gym": false, "swimmingPool": false, "garden": false, "kidsPlayArea": false },
  "images": ["https://..."]
}
```
