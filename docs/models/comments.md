# Comment Response Model

Source schema: [`models/comments.js`](../../models/comments.js) (Mongoose model: `Comments`)

## Fields

| Field | JSON Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | — | MongoDB ObjectId string |
| `task` | `string \| TaskSummary` | Yes | — | `Task` ObjectId (or populated task summary) |
| `user` | `string \| UserSummary` | Yes | — | `Users` ObjectId of author (or populated user object) |
| `message` | `string` | Yes | — | Trimmed comment text |
| `isEdited` | `boolean` | No | `false` | Indicates if the comment has been edited |
| `createdAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `updatedAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `__v` | `number` | Auto | `0` | Mongoose document version key |

## TypeScript Interface

```ts
import type { UserSummary } from "./users";

export interface Comment<TTask = string, TUser = string> {
  _id: string;
  task: TTask;
  user: TUser;
  message: string;
  isEdited: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PopulatedComment = Comment<string, UserSummary>;
```

## Example JSON (Populated User)

```json
{
  "_id": "674b1d209f1b2c00123456a1",
  "task": "674b1c059f1b2c0012345690",
  "user": {
    "_id": "674b1a2c9f1b2c0012345679",
    "name": "Priya Verma",
    "email": "priya@example.com",
    "profileImage": ""
  },
  "message": "Status badge variants are ready for review.",
  "isEdited": false,
  "createdAt": "2026-11-30T13:45:00.000Z",
  "updatedAt": "2026-11-30T13:45:00.000Z"
}
```

## Related Endpoints

- `POST /api/tasks/:id/comments` — Add comment
- `GET /api/tasks/:id/comments` — Get comments
