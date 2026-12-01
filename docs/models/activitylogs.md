# ActivityLog Response Model

Source schema: [`models/activitylogs.js`](../../models/activitylogs.js) (Mongoose model: `ActivityLog`)

## Fields

| Field | JSON Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | — | MongoDB ObjectId string |
| `user` | `string \| UserSummary` | Yes | — | `Users` ObjectId of actor |
| `project` | `string \| ProjectSummary \| null` | No | `null` | Related `Projects` ObjectId |
| `task` | `string \| TaskRef \| null` | No | `null` | Related `Task` ObjectId |
| `action` | `string` | Yes | See enum below | Action performed |
| `entityType` | `string` | No | `"project" \| "task" \| "comment" \| "member"` | Target entity category |
| `description` | `string` | Yes | — | Trimmed human-readable activity summary |
| `metadata` | `Record<string, unknown>` | No | `{}` | Arbitrary structured context (e.g., status change) |
| `createdAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `updatedAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `__v` | `number` | Auto | `0` | Mongoose document version key |

### `action` Enum Values

- `"created"`
- `"updated"`
- `"deleted"`
- `"completed"`
- `"assigned"`
- `"status_changed"`
- `"commented"`
- `"member_added"`
- `"member_removed"`

## TypeScript Interface

```ts
import type { UserSummary } from "./users";
import type { ProjectSummary } from "./tasks";
import type { TaskRef } from "./notifications";

export type ActivityAction =
  | "created"
  | "updated"
  | "deleted"
  | "completed"
  | "assigned"
  | "status_changed"
  | "commented"
  | "member_added"
  | "member_removed";

export type ActivityEntityType = "project" | "task" | "comment" | "member";

export interface ActivityLog<
  TUser = string,
  TProject = string,
  TTask = string
> {
  _id: string;
  user: TUser;
  project: TProject | null;
  task: TTask | null;
  action: ActivityAction;
  entityType?: ActivityEntityType;
  description: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export type PopulatedActivityLog = ActivityLog<
  UserSummary,
  ProjectSummary,
  TaskRef
>;
```

## Example JSON (Populated)

```json
{
  "_id": "674b1f009f1b2c00123456c3",
  "user": {
    "_id": "674b1a2c9f1b2c0012345679",
    "name": "Priya Verma",
    "email": "priya@example.com",
    "profileImage": ""
  },
  "project": {
    "_id": "674b1b109f1b2c0012345680",
    "name": "TaskFlow Web App",
    "color": "#3B82F6",
    "status": "active"
  },
  "task": {
    "_id": "674b1c059f1b2c0012345690",
    "title": "Build task status badge",
    "status": "inProgress"
  },
  "action": "status_changed",
  "entityType": "task",
  "description": "Changed task status from todo to inProgress",
  "metadata": {
    "previousStatus": "todo",
    "newStatus": "inProgress"
  },
  "createdAt": "2026-11-30T13:55:00.000Z",
  "updatedAt": "2026-11-30T13:55:00.000Z"
}
```

## Related Endpoints

- `GET /api/activity` — Activity history
- `GET /api/dashboard/summary` — Uses recent `ActivityLog` records alongside `Projects`, `Task`, and `Notification` counts
