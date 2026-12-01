# TaskFlow Frontend Response Models

Frontend response schemas derived from the Mongoose models in [`models/`](models/).

## Table of Contents

- [User (`Users`)](#user-users)
- [Project (`Projects`)](#project-projects)
- [Task (`Task`)](#task-task)
- [Comment (`Comments`)](#comment-comments)
- [Notification (`Notification`)](#notification-notification)
- [ActivityLog (`ActivityLog`)](#activitylog-activitylog)

---

## User (`Users`)

Source schema: [`models/users.js`](models/users.js)

### Fields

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

### TypeScript Interface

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

### Example JSON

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

### Related Endpoints

- `POST /api/auth/signup` — returns `{ message, user, token }`
- `POST /api/auth/login` — returns `{ accessToken, user }`
- `GET /api/auth/me` — returns `{ user }`
- `POST /api/auth/logout` — returns `{ message }`
- `POST /api/user` / `GET /api/user` / `PUT /api/user/:uid`

---

## Project (`Projects`)

Source schema: [`models/projects.js`](models/projects.js)

### Fields

| Field | JSON Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | — | MongoDB ObjectId string |
| `name` | `string` | Yes | — | Trimmed project name |
| `description` | `string` | Yes | — | Trimmed project description |
| `owner` | `string \| UserSummary` | Yes | — | `Users` ObjectId (or populated user object) |
| `members` | `(string \| UserSummary)[]` | No | `[]` | Array of `Users` ObjectIds (or populated user objects) |
| `color` | `string` | No | `"#3B82F6"` | Hex color code for UI badge/card |
| `status` | `string` | No | `"active"` (`"active" \| "archived"`) | Project lifecycle state |
| `createdAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `updatedAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `__v` | `number` | Auto | `0` | Mongoose document version key |

### TypeScript Interface

```ts
export type ProjectStatus = "active" | "archived";

export interface Project<TOwner = string, TMember = string> {
  _id: string;
  name: string;
  description: string;
  owner: TOwner;
  members: TMember[];
  color: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export type PopulatedProject = Project<UserSummary, UserSummary>;

export interface ProjectSummary {
  _id: string;
  name: string;
  color: string;
  status: ProjectStatus;
}
```

### Example JSON (Populated)

```json
{
  "_id": "674b1b109f1b2c0012345680",
  "name": "TaskFlow Web App",
  "description": "Frontend and API integration for TaskFlow",
  "owner": {
    "_id": "674b1a2c9f1b2c0012345678",
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "profileImage": ""
  },
  "members": [
    {
      "_id": "674b1a2c9f1b2c0012345679",
      "name": "Priya Verma",
      "email": "priya@example.com",
      "profileImage": ""
    }
  ],
  "color": "#3B82F6",
  "status": "active",
  "createdAt": "2026-11-30T13:35:00.000Z",
  "updatedAt": "2026-11-30T13:35:00.000Z"
}
```

### Related Endpoints

- `POST /api/projects` — Create project
- `GET /api/projects` — Get user's projects
- `GET /api/projects/:id` — Get project details
- `PUT /api/projects/:id` — Update project
- `DELETE /api/projects/:id` — Delete project
- `POST /api/projects/:id/members` — Add member
- `DELETE /api/projects/:id/members/:userId` — Remove member

---

## Task (`Task`)

Source schema: [`models/tasks.js`](models/tasks.js)

### Fields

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

### TypeScript Interface

```ts
export type TaskStatus = "todo" | "inProgress" | "Completed";
export type TaskPriority = "low" | "medium" | "high";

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

export interface TaskRef {
  _id: string;
  title: string;
  status: TaskStatus;
}
```

### Example JSON (Populated)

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

### Related Endpoints

- `POST /api/tasks` — Create task
- `GET /api/tasks` — Get tasks
- `GET /api/tasks/:id` — Get task details
- `PUT /api/tasks/:id` — Update task
- `DELETE /api/tasks/:id` — Delete task
- `PATCH /api/tasks/:id/status` — Update status
- `PATCH /api/tasks/:id/assign` — Assign task

---

## Comment (`Comments`)

Source schema: [`models/comments.js`](models/comments.js)

### Fields

| Field | JSON Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | — | MongoDB ObjectId string |
| `task` | `string \| TaskRef` | Yes | — | `Task` ObjectId (or populated task summary) |
| `user` | `string \| UserSummary` | Yes | — | `Users` ObjectId of author (or populated user object) |
| `message` | `string` | Yes | — | Trimmed comment text |
| `isEdited` | `boolean` | No | `false` | Indicates if the comment has been edited |
| `createdAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `updatedAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `__v` | `number` | Auto | `0` | Mongoose document version key |

### TypeScript Interface

```ts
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

### Example JSON (Populated User)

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

### Related Endpoints

- `POST /api/tasks/:id/comments` — Add comment
- `GET /api/tasks/:id/comments` — Get comments

---

## Notification (`Notification`)

Source schema: [`models/notifications.js`](models/notifications.js)

### Fields

| Field | JSON Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | — | MongoDB ObjectId string |
| `recipient` | `string \| UserSummary` | Yes | — | `Users` ObjectId of receiving user |
| `sender` | `string \| UserSummary \| null` | No | `null` | `Users` ObjectId of triggering user |
| `task` | `string \| TaskRef \| null` | No | `null` | Related `Task` ObjectId (if applicable) |
| `project` | `string \| ProjectSummary \| null` | No | `null` | Related `Projects` ObjectId (if applicable) |
| `type` | `string` | Yes | See enum below | Notification category |
| `message` | `string` | Yes | — | Trimmed human-readable notification message |
| `isRead` | `boolean` | No | `false` | Read status |
| `readAt` | `string \| null` (ISO 8601) | No | `null` | Timestamp when marked as read |
| `createdAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `updatedAt` | `string` (ISO 8601) | Auto | — | Managed by Mongoose `timestamps` |
| `__v` | `number` | Auto | `0` | Mongoose document version key |

#### `type` Enum Values

- `"task_assigned"`
- `"task_updated"`
- `"task_completed"`
- `"comment_added"`
- `"project_member_added"`
- `"project_member_removed"`

### TypeScript Interface

```ts
export type NotificationType =
  | "task_assigned"
  | "task_updated"
  | "task_completed"
  | "comment_added"
  | "project_member_added"
  | "project_member_removed";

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

### Example JSON (Populated)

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

### Related Endpoints

- `GET /api/notifications` — Get notifications
- `PATCH /api/notifications/:id/read` — Mark as read

---

## ActivityLog (`ActivityLog`)

Source schema: [`models/activitylogs.js`](models/activitylogs.js)

### Fields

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

#### `action` Enum Values

- `"created"`
- `"updated"`
- `"deleted"`
- `"completed"`
- `"assigned"`
- `"status_changed"`
- `"commented"`
- `"member_added"`
- `"member_removed"`

### TypeScript Interface

```ts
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

### Example JSON (Populated)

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

### Related Endpoints

- `GET /api/activity` — Activity history
- `GET /api/dashboard/summary` — Uses recent `ActivityLog` records alongside `Projects`, `Task`, and `Notification` counts
