# API (client contract)

The backend is **not in this repository**. This describes requests the app makes and response fields it depends on. Server validation, authorization, status codes and any extra endpoints are **NOT CONFIRMED**.

- Base: `BASE_URL` in `app/utils/constants.js` (ends in `/api`; value omitted).
- Auth header: `Authorization: Bearer <JWT>` (AsyncStorage `userToken`).
- Envelope: `{ success, data, message }`.
- Transport: axios, no timeout, no interceptors, no retry.

## Auth

| Endpoint | Request | Response used | Caller |
|---|---|---|---|
| POST `/auth/signup` (no auth) | `{username, email, password}` | `success`; error `message` | `(screens)/signup.jsx` |
| POST `/auth/login` (no auth) | `{email, password}` | `success`, `data.token`; error `message` | `(screens)/login.jsx` |
| POST `/auth/continue-with-google` (no auth) | `{email, username, googleId}` | `success`, `data.token` | `(screens)/login.jsx` (commented out) |
| GET `/auth/get-me` | — | `success`, `data` (User) | `index.jsx`, `profile.jsx`, `editProfile.jsx` |
| PUT `/auth/edit-user` | `{firstName, lastName, phone, role, country, city, description, profilePic}` | `success`; error `message` | `editProfile.jsx` |

## Property

| Endpoint | Request | Response used | Caller |
|---|---|---|---|
| GET `/property/all` | query: `page, limit=10, city, country, minPrice, maxPrice, bedrooms, bathrooms, minArea, maxArea, sizePostfix, propertyType, purpose, electricity, gas, water, guard, cctv, gatedCommunity, swimmingPool, gym, garden, kidsPlayArea` | `data.properties`, `data.totalPages` | `allProperties.jsx` |
| GET `/property/:id` | — | `data` (Property, `createdBy.username`) | `propertyDetails.jsx`, `editProperty.jsx` |
| GET `/property/featured-properties` | — | `data[]` | `components/SearchSection.jsx` |
| POST `/property/search-properties` | `{search}` | `data[]` | `components/SearchSection.jsx` |
| GET `/property/userProperties` | query `page, limit=10` | `data.properties`, `data.totalProperties`, `data.totalPages` | `userProperties.jsx` |
| POST `/property/list-property` | see `database.md` example | `success`; error `message` | `listProperty.jsx` |
| PUT `/property/edit-property` | `{propertyId, ...fullPropertyObject}` | `success`; error `message` | `editProperty.jsx` |
| DELETE `/property/delete-property` | JSON body `{propertyId}` | 2xx | `userProperties.jsx`, `adminProperties.jsx` |
| POST `/property/track-view` | `{propertyId}` | none | `propertyDetails.jsx` |
| GET `/property/my-favorites` | — | `success`, `data[]` (Property) | `savedProperties.jsx`, `components/PropertyList.jsx` |
| PUT `/property/save` | `{propertyId}` | none | `components/PropertyList.jsx` |
| PUT `/property/unsave` | `{propertyId}` | `success` | `savedProperties.jsx`, `components/PropertyList.jsx` |

## Admin

| Endpoint | Request | Response used |
|---|---|---|
| GET `/property/admin/all` | — | `success`, `data.properties`, `data.totalProperties` |
| PUT `/property/verify-property` | `{propertyId, isVerified}` | `success` |
| PUT `/property/feature-property` | `{propertyId, isFeatured}` | `success` |

All called from `app/(screens)/adminProperties.jsx`.

## External: Cloudinary image upload
`POST https://api.cloudinary.com/v1_1/<cloud name>/image/upload`, multipart: `file`, `upload_preset`, `cloud_name`. No auth. App reads `secure_url`.
- `listProperty.jsx`: sequential; web sends a Blob, native sends `{uri, type:'image/jpeg', name:'property.jpg'}`.
- `editProfile.jsx`: single file; always sends the native `{uri,type,name}` object.

## Backend checks to confirm
1. Admin endpoints require `isAdmin`.
2. Edit/delete require ownership (or admin).
3. Edit ignores `isVerified`, `isFeatured`, `createdBy`, `totalViews`, `images` from non-admins.
4. `edit-user` cannot set `isAdmin`.
5. `continue-with-google` verifies a Google token (the app currently sends none).
6. Whether `/property/all`, search and featured hide unverified listings.
