# User Response Model

Source schema: [`models/users.js`](../../models/users.js) (Mongoose model: `Users`)

## Fields

| Field | JSON Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | — | MongoDB ObjectId string |
| `name` | `string` | Yes | — | User's display name |
| `email` | `string` | Yes | — | Unique email address |
| `password` | `string` | Yes (DB) | — | Bcrypt hash in DB; should not be used on the frontend |
| `profileImage` | `string` | No | `""` | Avatar URL or path |
| `role` | `string` | Yes | `"user"` (`"user" \| "admin"`) | Access role |
| `isActive` | `boolean` | No | `true` | Account active status |
| `createdAt` | `string` (ISO 8601) | Auto | `Date.now` | Creation timestamp |
| `updatedAt` | `string` (ISO 8601) | Auto | `Date.now` | Last update timestamp |
| `__v` | `number` | Auto | `0` | Mongoose document version key |

## TypeScript Interface

```ts
export type UserRole = "user" | "admin";

export interface User {
  _id: string;
  name: string;
  email: string;
  profileImage: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Lightweight reference when populated on Projects, Tasks, Comments, etc. */
export type UserSummary = Pick<User, "_id" | "name" | "email" | "profileImage">;
```

## Example JSON

```json
{
  "_id": "674b1a2c9f1b2c0012345678",
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "profileImage": "",
  "role": "user",
  "isActive": true,
  "createdAt": "2026-11-30T13:30:00.000Z",
  "updatedAt": "2026-11-30T13:30:00.000Z"
}
```

## Related Endpoints

- `POST /api/auth/signup` — returns `{ message, user, token }`
- `POST /api/auth/login` — returns `{ accessToken, user }`
- `GET /api/auth/me` — returns `{ user }`
- `POST /api/auth/logout` — returns `{ message }`
- `POST /api/user` / `GET /api/user` / `PUT /api/user/:uid`
