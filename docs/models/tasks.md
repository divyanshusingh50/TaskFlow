# Task Response Model

Source schema: [`models/tasks.js`](../../models/tasks.js) (Mongoose model: `Task`)

## Fields

| Field | JSON Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | — | MongoDB ObjectId string |
| `title` | `string` | Yes | — | Trimmed task title |
| `description` | `string` | Yes | — | Trimmed task description |
| `project` | `string \| ProjectSummary` | Yes | — | `Projects` ObjectId (or populated project object) |
| `createdBy` | `string \| UserSummary` | Yes | — | `Users` ObjectId of creator (or populated user object) |
| `assignedTo` | `string \| UserSummary \| null` | No | `null` | `Users` ObjectId of assignee (or `null` if unassigned) |
| `status` | `string` | No | `"todo"` (`"todo" \| "inProgress" \| "Completed"`) | Current task workflow state |
| `priority` | `string` | No | `"medium"` (`"low" \| "medium" \| "high"`) | Task priority level |
| `dueDate` | `string \| null` (ISO 8601) | No | `null` | Task deadline |
| `completedAt` | `string \| null` (ISO 8601) | No | `null` | Set automatically when `status` becomes `"Completed"` via `save` |
| `tags` | `string[]` | No | `[]` | Task labels |
| `isArchived` | `boolean` | No | `false` | Archive flag |
| `createdAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `updatedAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `__v` | `number` | Auto | `0` | Mongoose document version key |

## TypeScript Interface

```ts
import type { UserSummary } from "./users";

export type TaskStatus = "todo" | "inProgress" | "Completed";
export type TaskPriority = "low" | "medium" | "high";

export interface ProjectSummary {
  _id: string;
  name: string;
  color: string;
  status: "active" | "archived";
}

export interface Task<TProject = string, TUser = string> {
  _id: string;
  title: string;
  description: string;
  project: TProject;
  createdBy: TUser;
  assignedTo: TUser | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  completedAt: string | null;
  tags: string[];
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PopulatedTask = Task<ProjectSummary, UserSummary>;
```

## Example JSON (Populated)

```json
{
  "_id": "674b1c059f1b2c0012345690",
  "title": "Build task status badge",
  "description": "Display status and priority badges on task cards",
  "project": {
    "_id": "674b1b109f1b2c0012345680",
    "name": "TaskFlow Web App",
    "color": "#3B82F6",
    "status": "active"
  },
  "createdBy": {
    "_id": "674b1a2c9f1b2c0012345678",
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "profileImage": ""
  },
  "assignedTo": {
    "_id": "674b1a2c9f1b2c0012345679",
    "name": "Priya Verma",
    "email": "priya@example.com",
    "profileImage": ""
  },
  "status": "inProgress",
  "priority": "high",
  "dueDate": "2026-12-05T18:30:00.000Z",
  "completedAt": null,
  "tags": ["frontend", "ui"],
  "isArchived": false,
  "createdAt": "2026-11-30T13:40:00.000Z",
  "updatedAt": "2026-11-30T13:42:00.000Z"
}
```

## Related Endpoints

- `POST /api/tasks` — Create task
- `GET /api/tasks` — Get tasks
- `GET /api/tasks/:id` — Get task details
- `PUT /api/tasks/:id` — Update task
- `DELETE /api/tasks/:id` — Delete task
- `PATCH /api/tasks/:id/status` — Update status
- `PATCH /api/tasks/:id/assign` — Assign task
