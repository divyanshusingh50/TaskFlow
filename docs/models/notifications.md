# Notification Response Model

Source schema: [`models/notifications.js`](../../models/notifications.js) (Mongoose model: `Notification`)

## Fields

| Field | JSON Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | — | MongoDB ObjectId string |
| `recipient` | `string \| UserSummary` | Yes | — | `Users` ObjectId of receiving user |
| `sender` | `string \| UserSummary \| null` | No | `null` | `Users` ObjectId of triggering user |
| `task` | `string \| TaskSummary \| null` | No | `null` | Related `Task` ObjectId (if applicable) |
| `project` | `string \| ProjectSummary \| null` | No | `null` | Related `Projects` ObjectId (if applicable) |
| `type` | `string` | Yes | See enum below | Notification category |
| `message` | `string` | Yes | — | Trimmed human-readable notification message |
| `isRead` | `boolean` | No | `false` | Read status |
| `readAt` | `string \| null` (ISO 8601) | No | `null` | Timestamp when marked as read |
| `createdAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `updatedAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `__v` | `number` | Auto | `0` | Mongoose document version key |

### `type` Enum Values

- `"task_assigned"`
- `"task_updated"`
- `"task_completed"`
- `"comment_added"`
- `"project_member_added"`
- `"project_member_removed"`

## TypeScript Interface

```ts
import type { UserSummary } from "./users";
import type { ProjectSummary } from "./tasks";

export type NotificationType =
  | "task_assigned"
  | "task_updated"
  | "task_completed"
  | "comment_added"
  | "project_member_added"
  | "project_member_removed";

export interface TaskRef {
  _id: string;
  title: string;
  status: "todo" | "inProgress" | "Completed";
}

export interface Notification<
  TUser = string,
  TTask = string,
  TProject = string
> {
  _id: string;
  recipient: TUser;
  sender: TUser | null;
  task: TTask | null;
  project: TProject | null;
  type: NotificationType;
  message: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PopulatedNotification = Notification<
  UserSummary,
  TaskRef,
  ProjectSummary
>;
```

## Example JSON (Populated)

```json
{
  "_id": "674b1e109f1b2c00123456b2",
  "recipient": "674b1a2c9f1b2c0012345679",
  "sender": {
    "_id": "674b1a2c9f1b2c0012345678",
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "profileImage": ""
  },
  "task": {
    "_id": "674b1c059f1b2c0012345690",
    "title": "Build task status badge",
    "status": "inProgress"
  },
  "project": {
    "_id": "674b1b109f1b2c0012345680",
    "name": "TaskFlow Web App",
    "color": "#3B82F6",
    "status": "active"
  },
  "type": "task_assigned",
  "message": "Aarav Sharma assigned you to \"Build task status badge\"",
  "isRead": false,
  "readAt": null,
  "createdAt": "2026-11-30T13:50:00.000Z",
  "updatedAt": "2026-11-30T13:50:00.000Z"
}
```

## Related Endpoints

- `GET /api/notifications` — Get notifications
- `PATCH /api/notifications/:id/read` — Mark as read
