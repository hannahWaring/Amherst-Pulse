# Amherst Pulse API

> Version 1.0.0

Errors are `{ "error": { "code", "message" } }`, except collection routes, which send `{ "error": "<message>" }`.


## Path Table

| Method | Path | Description |
| --- | --- | --- |
| POST | [/pins](#postpins) | Create a pin |
| GET | [/pins/collection/{collectionId}](#getpinscollectioncollectionid) | List the pins in a collection |
| GET | [/pins/mine](#getpinsmine) | List pins created by the authenticated user |
| GET | [/pins/user/{userId}](#getpinsuseruserid) | List a user's public pins (not implemented) |
| GET | [/pins/{id}](#getpinsid) | Get a pin by ID |
| PATCH | [/pins/{id}](#patchpinsid) | Update a pin |
| DELETE | [/pins/{id}](#deletepinsid) | Delete a pin |
| POST | [/collections](#postcollections) | Create a collection |
| GET | [/collections](#getcollections) | List all public collections |
| GET | [/collections/mine](#getcollectionsmine) | List collections owned by the authenticated user |
| GET | [/collections/shared](#getcollectionsshared) | List collections shared with the authenticated user |
| GET | [/collections/{id}](#getcollectionsid) | Get a collection by ID |
| PATCH | [/collections/{id}](#patchcollectionsid) | Update a collection |
| DELETE | [/collections/{id}](#deletecollectionsid) | Delete a collection |
| POST | [/collections/{id}/addPin](#postcollectionsidaddpin) | Add a pin to a collection |
| DELETE | [/collections/{id}/deletePin/{pinId}](#deletecollectionsiddeletepinpinid) | Remove a pin from a collection |
| GET | [/collections/{id}/members](#getcollectionsidmembers) | List the members of a collection |
| POST | [/collections/{id}/members](#postcollectionsidmembers) | Add a member to a collection |
| PATCH | [/collections/{id}/members/{userId}](#patchcollectionsidmembersuserid) | Update a collection member's role |
| DELETE | [/collections/{id}/members/{userId}](#deletecollectionsidmembersuserid) | Remove a member from a collection |
| POST | [/auth/signup](#postauthsignup) | Create an account and sign in |
| POST | [/auth/login](#postauthlogin) | Sign in |
| POST | [/auth/logout](#postauthlogout) | Sign out of the current session |
| POST | [/auth/refresh](#postauthrefresh) | Get a new authentication session |

## Reference Table

| Name | Path | Description |
| --- | --- | --- |
| bearerAuth | [#/components/securitySchemes/bearerAuth](#componentssecurityschemesbearerauth) |  |
| PinFields | [#/components/schemas/PinFields](#componentsschemaspinfields) |  |
| NewPin | [#/components/schemas/NewPin](#componentsschemasnewpin) |  |
| Pin | [#/components/schemas/Pin](#componentsschemaspin) |  |
| CollectionFields | [#/components/schemas/CollectionFields](#componentsschemascollectionfields) |  |
| NewCollection | [#/components/schemas/NewCollection](#componentsschemasnewcollection) |  |
| Collection | [#/components/schemas/Collection](#componentsschemascollection) |  |
| CollectionPin | [#/components/schemas/CollectionPin](#componentsschemascollectionpin) |  |
| MemberRole | [#/components/schemas/MemberRole](#componentsschemasmemberrole) |  |
| CollectionMember | [#/components/schemas/CollectionMember](#componentsschemascollectionmember) |  |
| MemberListItem | [#/components/schemas/MemberListItem](#componentsschemasmemberlistitem) |  |
| AddCollectionMember | [#/components/schemas/AddCollectionMember](#componentsschemasaddcollectionmember) |  |
| UpdateCollectionMemberRole | [#/components/schemas/UpdateCollectionMemberRole](#componentsschemasupdatecollectionmemberrole) |  |
| Credentials | [#/components/schemas/Credentials](#componentsschemascredentials) |  |
| AuthSession | [#/components/schemas/AuthSession](#componentsschemasauthsession) |  |
| PinId | [#/components/parameters/PinId](#componentsparameterspinid) |  |
| PinCollectionId | [#/components/parameters/PinCollectionId](#componentsparameterspincollectionid) |  |
| PinUserId | [#/components/parameters/PinUserId](#componentsparameterspinuserid) |  |
| CollectionId | [#/components/parameters/CollectionId](#componentsparameterscollectionid) |  |
| UserId | [#/components/parameters/UserId](#componentsparametersuserid) |  |
| CollectionPinId | [#/components/parameters/CollectionPinId](#componentsparameterscollectionpinid) |  |

## Path Details

***

### [POST]/pins

- Summary  
  Create a pin

- Description  
  Creates a pin owned by the authenticated user. The creator ID is automatically determined from authentication. Coordinates, when provided, must be within Amherst.

- Tags  
  Pins

- Security  
  bearerAuth

#### RequestBody

*Required*

- application/json

```typescript
#/components/schemas/PinFields & {
 }
```

- Example

```json
{
  "title": "Campus Event",
  "description": "Meeting with friends",
  "location_name": "UMass Amherst",
  "latitude": 42.391,
  "longitude": -72.526,
  "starts_at": "2026-12-10T15:00:00Z",
  "ends_at": "2026-12-10T17:00:00Z",
  "is_all_day": false
}
```

#### Responses

- 201 Pin created successfully.

`application/json`

```typescript
{
  id?: string //format: uuid
  creator_id?: string //format: uuid
  title?: string
  description?: string | null
  location_name?: string | null
  latitude?: number | null
  longitude?: number | null
  starts_at?: string | null //format: date-time
  ends_at?: string | null //format: date-time
  is_all_day?: boolean
  recurrence_rule?: string | null
  // Calculated by the server. True when ends_at is at or before the current time. False when ends_at is null or in the future.
  // 
  is_expired?: boolean
}
```

- 400 Invalid pin input, invalid coordinates, invalid dates, missing required fields, or invalid database field values.


- 401 Authentication required.

- 500 Internal server error.

***

### [GET]/pins/collection/{collectionId}

- Summary  
  List the pins in a collection

- Description  
  Returns all pins associated with the specified collection, including their calculated expiration status.

- Tags  
  Pins

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
collectionId: string //format: uuid
```

#### Responses

- 200 Pins in the collection, or an empty array if none exist.

`application/json`

```typescript
{
  id?: string //format: uuid
  creator_id?: string //format: uuid
  title?: string
  description?: string | null
  location_name?: string | null
  latitude?: number | null
  longitude?: number | null
  starts_at?: string | null //format: date-time
  ends_at?: string | null //format: date-time
  is_all_day?: boolean
  recurrence_rule?: string | null
  // Calculated by the server. True when ends_at is at or before the current time. False when ends_at is null or in the future.
  // 
  is_expired?: boolean
}[]
```

- 400 Invalid collection ID.

- 401 Authentication required.

- 500 Internal server error.

***

### [GET]/pins/mine

- Summary  
  List pins created by the authenticated user

- Description  
  Returns all pins created by the currently authenticated user, including their calculated expiration status.

- Tags  
  Pins

- Security  
  bearerAuth

#### Responses

- 200 User's pins, or an empty array if none exist.

`application/json`

```typescript
{
  id?: string //format: uuid
  creator_id?: string //format: uuid
  title?: string
  description?: string | null
  location_name?: string | null
  latitude?: number | null
  longitude?: number | null
  starts_at?: string | null //format: date-time
  ends_at?: string | null //format: date-time
  is_all_day?: boolean
  recurrence_rule?: string | null
  // Calculated by the server. True when ends_at is at or before the current time. False when ends_at is null or in the future.
  // 
  is_expired?: boolean
}[]
```

- 401 Authentication required.

- 500 Internal server error.

***

### [GET]/pins/user/{userId}

- Summary  
  List a user's public pins (not implemented)

- Description  
  Intended to return pins created by the specified user that belong to at least one public collection. This endpoint is not currently implemented.

- Tags  
  Pins

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
userId: string //format: uuid
```

#### Responses

- 401 Authentication required.

- 500 Internal server error.

- 501 Not implemented.

***

### [GET]/pins/{id}

- Summary  
  Get a pin by ID

- Description  
  Returns the specified pin and its calculated expiration status.

- Tags  
  Pins

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

#### Responses

- 200 Pin retrieved successfully.

`application/json`

```typescript
{
  id?: string //format: uuid
  creator_id?: string //format: uuid
  title?: string
  description?: string | null
  location_name?: string | null
  latitude?: number | null
  longitude?: number | null
  starts_at?: string | null //format: date-time
  ends_at?: string | null //format: date-time
  is_all_day?: boolean
  recurrence_rule?: string | null
  // Calculated by the server. True when ends_at is at or before the current time. False when ends_at is null or in the future.
  // 
  is_expired?: boolean
}
```

- 400 Invalid pin ID.

- 401 Authentication required.

- 404 Pin not found.

- 500 Internal server error.

***

### [PATCH]/pins/{id}

- Summary  
  Update a pin

- Description  
  A pin can be updated by its creator or by an owner or collaborator of any collection containing the pin. Only the supplied fields are updated. Coordinates must be within Amherst when provided.

- Tags  
  Pins

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

#### RequestBody

*Required*

- application/json

```typescript
{
  // Pin title. Must not be blank.
  title?: string //minLength: 1
  description?: string | null
  location_name?: string | null
  // Latitude within the Amherst bounding box.
  latitude?: number | null //minimum: 42.3 //maximum: 42.45
  // Longitude within the Amherst bounding box.
  longitude?: number | null //minimum: -72.6 //maximum: -72.45
  starts_at?: string | null //format: date-time
  // Must be after starts_at when both fields are provided.
  ends_at?: string | null //format: date-time
  is_all_day?: boolean //default: false
  recurrence_rule?: string | null
}
```

- Example

```json
{
  "title": "Updated Campus Event",
  "description": "Updated meeting information"
}
```

#### Responses

- 200 Pin updated successfully.

`application/json`

```typescript
{
  id?: string //format: uuid
  creator_id?: string //format: uuid
  title?: string
  description?: string | null
  location_name?: string | null
  latitude?: number | null
  longitude?: number | null
  starts_at?: string | null //format: date-time
  ends_at?: string | null //format: date-time
  is_all_day?: boolean
  recurrence_rule?: string | null
  // Calculated by the server. True when ends_at is at or before the current time. False when ends_at is null or in the future.
  // 
  is_expired?: boolean
}
```

- 400 Invalid pin ID, invalid pin input, invalid coordinates, invalid dates, or invalid database field values.


- 401 Authentication required.

- 403 You do not have permission to modify this pin.

- 404 Pin not found.

- 500 Internal server error.

***

### [DELETE]/pins/{id}

- Summary  
  Delete a pin

- Description  
  A pin can be deleted by its creator or by an owner or collaborator of any collection containing the pin. This deletes the pin itself, rather than simply removing its association with a collection.

- Tags  
  Pins

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

#### Responses

- 204 Pin deleted successfully. No response body.

- 400 Invalid pin ID.

- 401 Authentication required.

- 403 You do not have permission to modify this pin.

- 404 Pin not found.

- 500 Internal server error.

***

### [POST]/collections

- Summary  
  Create a collection

- Description  
  The owner is automatically set to the authenticated user.

- Tags  
  Collections

- Security  
  bearerAuth

#### RequestBody

*Required*

- application/json

```typescript
#/components/schemas/CollectionFields & {
 }
```

- Example

```json
{
  "title": "Favorite Campus Spots",
  "description": "My favorite places around campus",
  "visibility": "private"
}
```

#### Responses

- 201 Collection created successfully.

`application/json`

```typescript
{
  id?: string //format: uuid
  owner_id?: string //format: uuid
  title?: string
  description?: string | null
  visibility?: enum[private, public]
}
```

- 400 Invalid collection input, missing required fields, or unknown fields.

- 401 Authentication required.

- 500 Internal server error.

***

### [GET]/collections

- Summary  
  List all public collections

- Description  
  Returns all public collections. Authentication is not required.

- Tags  
  Collections

- Security  


#### Responses

- 200 Public collections, or an empty array if none exist.

`application/json`

```typescript
{
  id?: string //format: uuid
  owner_id?: string //format: uuid
  title?: string
  description?: string | null
  visibility?: enum[private, public]
}[]
```

- 500 Internal server error.

***

### [GET]/collections/mine

- Summary  
  List collections owned by the authenticated user

- Tags  
  Collections

- Security  
  bearerAuth

#### Responses

- 200 Owned collections, or an empty array.

`application/json`

```typescript
{
  id?: string //format: uuid
  owner_id?: string //format: uuid
  title?: string
  description?: string | null
  visibility?: enum[private, public]
}[]
```

- 401 Authentication required.

- 500 Internal server error.

***

### [GET]/collections/shared

- Summary  
  List collections shared with the authenticated user

- Description  
  Returns collections in which the authenticated user is a member.

- Tags  
  Collections

- Security  
  bearerAuth

#### Responses

- 200 Shared collections, or an empty array.

`application/json`

```typescript
{
  id?: string //format: uuid
  owner_id?: string //format: uuid
  title?: string
  description?: string | null
  visibility?: enum[private, public]
}[]
```

- 401 Authentication required.

- 500 Internal server error.

***

### [GET]/collections/{id}

- Summary  
  Get a collection by ID

- Description  
  Public collections are accessible without authentication. Private collections are accessible only to their owner or members. Any supplied bearer token must be valid.

- Tags  
  Collections

- Security  
  None  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

#### Responses

- 200 Collection retrieved successfully.

`application/json`

```typescript
{
  id?: string //format: uuid
  owner_id?: string //format: uuid
  title?: string
  description?: string | null
  visibility?: enum[private, public]
}
```

- 400 Invalid collection ID.

- 401 Authentication required for private collections, or invalid token.

- 403 You do not have access to this collection.

- 404 Collection not found.

- 500 Internal server error.

***

### [PATCH]/collections/{id}

- Summary  
  Update a collection

- Description  
  Only the owner can update the collection's title, description, or visibility.

- Tags  
  Collections

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

#### RequestBody

*Required*

- application/json

```typescript
{
  // Collection title, validated after trimming whitespace.
  title?: string //minLength: 3 //maxLength: 200
  description?: string | null
  visibility?: enum[private, public]
}
```

- Example

```json
{
  "title": "Updated Campus Spots",
  "visibility": "public"
}
```

#### Responses

- 200 Collection updated successfully.

`application/json`

```typescript
{
  id?: string //format: uuid
  owner_id?: string //format: uuid
  title?: string
  description?: string | null
  visibility?: enum[private, public]
}
```

- 400 Invalid collection ID or collection input.

- 401 Authentication required.

- 403 Only the owner of this collection can do this.

- 404 Collection not found.

- 500 Internal server error.

***

### [DELETE]/collections/{id}

- Summary  
  Delete a collection

- Description  
  Only the owner can delete a collection.

- Tags  
  Collections

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

#### Responses

- 204 Collection deleted successfully. No response body.

- 400 Invalid collection ID.

- 401 Authentication required.

- 403 Only the owner of this collection can do this.

- 404 Collection not found.

- 500 Internal server error.

***

### [POST]/collections/{id}/addPin

- Summary  
  Add a pin to a collection

- Description  
  Only the owner or a member with the collaborator role can add pins. The user ID is obtained from authentication.

- Tags  
  Collections

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

#### RequestBody

*Required*

- application/json

```typescript
{
  pin_id: string //format: uuid
}
```

#### Responses

- 201 Pin added successfully.

`application/json`

```typescript
{
  collection_id?: string //format: uuid
  pin_id?: string //format: uuid
  added_by?: string //format: uuid
}
```

- 400 Invalid collection ID or pin ID.

- 401 Authentication required.

- 403 Only the owner or a collaborator can add pins.

- 404 Collection or pin not found.

- 409 Pin is already in this collection.

- 500 Internal server error.

***

### [DELETE]/collections/{id}/deletePin/{pinId}

- Summary  
  Remove a pin from a collection

- Description  
  Only the owner or a member with the collaborator role can remove pins. This removes the association with the collection without deleting the pin itself.

- Tags  
  Collections

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

```typescript
pinId: string //format: uuid
```

#### Responses

- 204 Pin removed successfully. No response body.

- 400 Invalid collection ID or pin ID.

- 401 Authentication required.

- 403 Only the owner or a collaborator can remove pins.

- 404 Collection not found or pin is not in this collection.

- 500 Internal server error.

***

### [GET]/collections/{id}/members

- Summary  
  List the members of a collection

- Description  
  Only the collection owner can list members. Returns members with their usernames, roles, and inviter IDs. The collection owner is not included in the member list.

- Tags  
  Collections

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

#### Responses

- 200 Collection members, or an empty array if none exist.

`application/json`

```typescript
{
  user_id?: string //format: uuid
  username?: string | null
  role?: enum[collaborator, viewer]
  invited_by?: string | null //format: uuid
}[]
```

- 400 Invalid collection ID.

- 401 Authentication required.

- 403 Only the owner of this collection can do this.

- 404 Collection not found.

- 500 Internal server error.

***

### [POST]/collections/{id}/members

- Summary  
  Add a member to a collection

- Description  
  Only the collection owner can add members. Users are identified by their username and assigned either the collaborator or viewer role.

- Tags  
  Collections

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

#### RequestBody

*Required*

- application/json

```typescript
{
  // Username of the user to add. Must not be blank.
  username: string //minLength: 1
  role: enum[collaborator, viewer]
}
```

- Example

```json
{
  "username": "example_user",
  "role": "collaborator"
}
```

#### Responses

- 201 Member added successfully.

`application/json`

```typescript
{
  collection_id?: string //format: uuid
  user_id?: string //format: uuid
  role?: enum[collaborator, viewer]
  invited_by?: string | null //format: uuid
}
```

- 400 Invalid collection ID or member input.

- 401 Authentication required.

- 403 Only the owner of this collection can do this.

- 404 Collection or user not found.

- 409 User is already a member or is the collection owner.

- 500 Internal server error.

***

### [PATCH]/collections/{id}/members/{userId}

- Summary  
  Update a collection member's role

- Description  
  Only the collection owner can change a member's role. Valid roles are collaborator and viewer. The collection owner's role cannot be changed.

- Tags  
  Collections

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

```typescript
userId: string //format: uuid
```

#### RequestBody

*Required*

- application/json

```typescript
{
  role: enum[collaborator, viewer]
}
```

- Example

```json
{
  "role": "viewer"
}
```

#### Responses

- 200 Member role updated successfully.

`application/json`

```typescript
{
  collection_id?: string //format: uuid
  user_id?: string //format: uuid
  role?: enum[collaborator, viewer]
  invited_by?: string | null //format: uuid
}
```

- 400 Invalid ID, invalid role, invalid input, or attempt to change the owner's role.

- 401 Authentication required.

- 403 Only the owner of this collection can do this.

- 404 Collection not found or user is not a member.

- 500 Internal server error.

***

### [DELETE]/collections/{id}/members/{userId}

- Summary  
  Remove a member from a collection

- Description  
  Only the collection owner can remove members. The owner cannot be removed. Pins previously added by the removed member remain in the collection.

- Tags  
  Collections

- Security  
  bearerAuth

#### Parameters(Path)

```typescript
id: string //format: uuid
```

```typescript
userId: string //format: uuid
```

#### Responses

- 204 Member removed successfully. No response body.

- 400 Invalid collection ID, invalid user ID, or attempt to remove the owner.

- 401 Authentication required.

- 403 Only the owner of this collection can do this.

- 404 Collection not found or user is not a member.

- 500 Internal server error.

***

### [POST]/auth/signup

- Summary  
  Create an account and sign in

- Description  
  Creates a new user account and profile using a unique username and password, then returns an authentication session.

- Tags  
  Auth

- Security  


#### RequestBody

*Required*

- application/json

```typescript
{
  username: string //minLength: 1
  password: string //format: password //minLength: 1
}
```

- Example

```json
{
  "username": "example_user",
  "password": "example_password"
}
```

#### Responses

- 201 Account created and signed in successfully.

`application/json`

```typescript
{
  user?: {
    id?: string //format: uuid
    username?: string
  }
  // Access token used to authenticate API requests.
  access_token?: string
  // Token used to obtain a new authentication session.
  refresh_token?: string
  // Session expiration as a Unix timestamp in seconds.
  expires_at?: integer //format: int64
}
```

- 400 Missing or invalid credentials, weak password, or invalid username.

- 409 Username is already taken.

- 500 Internal server error.

***

### [POST]/auth/login

- Summary  
  Sign in

- Description  
  Authenticates a user using their username and password and returns an authentication session.

- Tags  
  Auth

- Security  


#### RequestBody

*Required*

- application/json

```typescript
{
  username: string //minLength: 1
  password: string //format: password //minLength: 1
}
```

- Example

```json
{
  "username": "example_user",
  "password": "example_password"
}
```

#### Responses

- 200 Signed in successfully.

`application/json`

```typescript
{
  user?: {
    id?: string //format: uuid
    username?: string
  }
  // Access token used to authenticate API requests.
  access_token?: string
  // Token used to obtain a new authentication session.
  refresh_token?: string
  // Session expiration as a Unix timestamp in seconds.
  expires_at?: integer //format: int64
}
```

- 400 Username and password are required and must be non-empty strings.

- 401 Invalid username or password.

- 500 Internal server error.

***

### [POST]/auth/logout

- Summary  
  Sign out of the current session

- Description  
  Signs the user out of their current session and revokes its refresh token. Previously issued access tokens may remain valid until expiration.

- Tags  
  Auth

- Security  
  bearerAuth

#### Responses

- 204 Signed out successfully. No response body.

- 401 Missing bearer token or invalid or expired token.

- 500 Internal server error.

***

### [POST]/auth/refresh

- Summary  
  Get a new authentication session

- Description  
  Exchanges a valid refresh token for a new authentication session containing an access token, refresh token, user information, and expiration timestamp.

- Tags  
  Auth

- Security  


#### RequestBody

*Required*

- application/json

```typescript
{
  refresh_token: string //minLength: 1
}
```

- Example

```json
{
  "refresh_token": "example_refresh_token"
}
```

#### Responses

- 200 Authentication session refreshed successfully.

`application/json`

```typescript
{
  user?: {
    id?: string //format: uuid
    username?: string
  }
  // Access token used to authenticate API requests.
  access_token?: string
  // Token used to obtain a new authentication session.
  refresh_token?: string
  // Session expiration as a Unix timestamp in seconds.
  expires_at?: integer //format: int64
}
```

- 400 Refresh token is required and must be a non-empty string.

- 401 Invalid or expired refresh token.

- 500 Internal server error.

## References

### #/components/securitySchemes/bearerAuth

- Type: http
- Scheme: bearer
- Bearer format: JWT

### #/components/schemas/PinFields

```typescript
{
  // Pin title. Must not be blank.
  title?: string //minLength: 1
  description?: string | null
  location_name?: string | null
  // Latitude within the Amherst bounding box.
  latitude?: number | null //minimum: 42.3 //maximum: 42.45
  // Longitude within the Amherst bounding box.
  longitude?: number | null //minimum: -72.6 //maximum: -72.45
  starts_at?: string | null //format: date-time
  // Must be after starts_at when both fields are provided.
  ends_at?: string | null //format: date-time
  is_all_day?: boolean //default: false
  recurrence_rule?: string | null
}
```

### #/components/schemas/NewPin

```typescript
#/components/schemas/PinFields & {
 }
```

### #/components/schemas/Pin

```typescript
{
  id?: string //format: uuid
  creator_id?: string //format: uuid
  title?: string
  description?: string | null
  location_name?: string | null
  latitude?: number | null
  longitude?: number | null
  starts_at?: string | null //format: date-time
  ends_at?: string | null //format: date-time
  is_all_day?: boolean
  recurrence_rule?: string | null
  // Calculated by the server. True when ends_at is at or before the current time. False when ends_at is null or in the future.
  // 
  is_expired?: boolean
}
```

### #/components/schemas/CollectionFields

```typescript
{
  // Collection title, validated after trimming whitespace.
  title?: string //minLength: 3 //maxLength: 200
  description?: string | null
  visibility?: enum[private, public]
}
```

### #/components/schemas/NewCollection

```typescript
#/components/schemas/CollectionFields & {
 }
```

### #/components/schemas/Collection

```typescript
{
  id?: string //format: uuid
  owner_id?: string //format: uuid
  title?: string
  description?: string | null
  visibility?: enum[private, public]
}
```

### #/components/schemas/CollectionPin

```typescript
{
  collection_id?: string //format: uuid
  pin_id?: string //format: uuid
  added_by?: string //format: uuid
}
```

### #/components/schemas/MemberRole

```typescript
enum[collaborator, viewer]
```

### #/components/schemas/CollectionMember

```typescript
{
  collection_id?: string //format: uuid
  user_id?: string //format: uuid
  role?: enum[collaborator, viewer]
  invited_by?: string | null //format: uuid
}
```

### #/components/schemas/MemberListItem

```typescript
{
  user_id?: string //format: uuid
  username?: string | null
  role?: enum[collaborator, viewer]
  invited_by?: string | null //format: uuid
}
```

### #/components/schemas/AddCollectionMember

```typescript
{
  // Username of the user to add. Must not be blank.
  username: string //minLength: 1
  role: enum[collaborator, viewer]
}
```

### #/components/schemas/UpdateCollectionMemberRole

```typescript
{
  role: enum[collaborator, viewer]
}
```

### #/components/schemas/Credentials

```typescript
{
  username: string //minLength: 1
  password: string //format: password //minLength: 1
}
```

### #/components/schemas/AuthSession

```typescript
{
  user?: {
    id?: string //format: uuid
    username?: string
  }
  // Access token used to authenticate API requests.
  access_token?: string
  // Token used to obtain a new authentication session.
  refresh_token?: string
  // Session expiration as a Unix timestamp in seconds.
  expires_at?: integer //format: int64
}
```

### #/components/parameters/PinId

```typescript
id: string //format: uuid
```

### #/components/parameters/PinCollectionId

```typescript
collectionId: string //format: uuid
```

### #/components/parameters/PinUserId

```typescript
userId: string //format: uuid
```

### #/components/parameters/CollectionId

```typescript
id: string //format: uuid
```

### #/components/parameters/UserId

```typescript
userId: string //format: uuid
```

### #/components/parameters/CollectionPinId

```typescript
pinId: string //format: uuid
```