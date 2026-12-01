# TaskFlow Multi-Tenant Schema Reference

Frontend and backend schema reference for TaskFlow's organisation-isolated MongoDB models in [`models/`](models/).

## Table of Contents

- [Entity Relationships](#entity-relationships)
- [Organisation (`Organisation`)](#organisation-organisation)
- [User (`Users`)](#user-users)
- [Project (`Projects`)](#project-projects)
- [Task (`Task`)](#task-task)
- [Comment (`Comments`)](#comment-comments)
- [Notification (`Notification`)](#notification-notification)
- [Activity / ActivityLog (`Activity`, `ActivityLog`)](#activity--activitylog-activity-activitylog)
- [Organisation Ownership & Sync Rules](#organisation-ownership--sync-rules)

---

## Entity Relationships

- `Organisation` (`_id`) is the root tenant boundary.
- `Users.organisationId` → `Organisation._id` (required; validated active during signup & JWT auth).
- `Projects.organisationId` → `Organisation._id` (required; derived from `req.organisationId`).
- `Projects.owner` & `Projects.members[]` → `Users._id` (validated to belong to the same `organisationId`).
- `Task.organisationId` → `Organisation._id` (required; derived from `Project.organisationId`).
- `Task.project` → `Projects._id`, `Task.createdBy` / `Task.assignedTo` → `Users._id` (same organisation).
- `Comments.organisationId` → `Organisation._id` (required; derived from `Task.organisationId`).
- `Notification.organisationId` → `Organisation._id`, `Notification.recipient` / `Notification.userId` → `Users._id`.
- `Activity.organisationId` & `ActivityLog.organisationId` → `Organisation._id`, `user` / `userId` → `Users._id`.

---

## Organisation (`Organisation`)

Source schema: [`models/organisations.js`](models/organisations.js)
Work types enum: [`constants/workTypes.js`](constants/workTypes.js)

### Fields

| Field | Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto | — | Unique organisation identifier |
| `name` | `string` | Yes | — | Organisation/company name (trimmed) |
| `description` | `string` | Yes | — | Short organisation description |
| `location.country` | `string` | Yes | — | Country |
| `location.state` | `string` | Yes | — | State |
| `location.city` | `string` | Yes | — | City |
| `location.address` | `string` | No | `""` | Complete street address |
| `workType` | `string` | Yes | `WORK_TYPE_VALUES` | `IT_SOFTWARE`, `IT_SERVICES`, `CONSULTING`, `MARKETING`, `FINANCE`, `HEALTHCARE`, `EDUCATION`, `MANUFACTURING`, `CONSTRUCTION`, `RETAIL`, `OTHER` |
| `industry` | `string` | Yes | — | Industry |
| `website` | `string` | No | `""` | Company website |
| `email` | `string` | No | `""` | Official email (lowercased) |
| `logo` | `string` | No | `""` | Logo URL |
| `createdBy` | `ObjectId` (`Users`) | Yes | — | Creator user ID (omitted from public `GET /organisations`) |
| `isActive` | `boolean` | No | `true` | Active flag |
| `createdAt` / `updatedAt` | `Date` | Auto | — | Mongoose `timestamps` |

### TypeScript Interface

```ts
export type WorkType =
  | "IT_SOFTWARE"
  | "IT_SERVICES"
  | "CONSULTING"
  | "MARKETING"
  | "FINANCE"
  | "HEALTHCARE"
  | "EDUCATION"
  | "MANUFACTURING"
  | "CONSTRUCTION"
  | "RETAIL"
  | "OTHER";

export interface OrganisationLocation {
  country: string;
  state: string;
  city: string;
  address?: string;
}

export interface Organisation {
  _id: string;
  name: string;
  description: string;
  location: OrganisationLocation;
  workType: WorkType;
  industry: string;
  website: string;
  email: string;
  logo: string;
  createdBy: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PublicOrganisation = Pick<
  Organisation,
  "_id" | "name" | "description" | "workType" | "industry" | "logo"
> & {
  location: Pick<OrganisationLocation, "country" | "state" | "city">;
};

export type OrganisationSummary = Pick<
  Organisation,
  "_id" | "name" | "logo" | "workType" | "industry" | "isActive"
>;
```

---

## User (`Users`)

Source schema: [`models/users.js`](models/users.js)

| Field | Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto | — | User ID |
| `name` | `string` | Yes | — | Display name |
| `email` | `string` | Yes | — | Unique lowercase email |
| `password` | `string` | Yes (DB) | — | Stripped from JSON responses via `toJSON` |
| `profileImage` | `string` | No | `""` | Avatar URL |
| `role` | `string` | Yes | `"user"` (`"user" \| "org_admin" \| "admin" \| "super_admin"`) | Access role |
| `organisationId` | `ObjectId` (`Organisation`) | Yes | — | Authoritative organisation reference (indexed) |
| `organisationName` | `string` | No | `""` | Denormalised organisation name |
| `isActive` | `boolean` | No | `true` | Account active status |
| `createdAt` / `updatedAt` | `Date` | Auto | — | Mongoose `timestamps` |

```ts
export type UserRole = "user" | "org_admin" | "admin" | "super_admin";

export interface User<TOrg = string | OrganisationSummary> {
  _id: string;
  name: string;
  email: string;
  profileImage: string;
  role: UserRole;
  organisationId: TOrg;
  organisationName: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type UserSummary = Pick<User, "_id" | "name" | "email" | "profileImage">;
```

---

## Project (`Projects`)

Source schema: [`models/projects.js`](models/projects.js)

| Field | Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto | — | Project ID |
| `name` | `string` | Yes | — | Project name |
| `description` | `string` | Yes | — | Description |
| `organisationId` | `ObjectId` (`Organisation`) | Yes | — | Owning organisation (derived from `req.organisationId`, indexed) |
| `organisationName` | `string` | No | `""` | Optional denormalised organisation name |
| `owner` | `ObjectId` (`Users`) | Yes | — | Project owner within same organisation |
| `members` | `ObjectId[]` (`Users`) | No | `[]` | Members validated within same organisation |
| `color` | `string` | No | `"#3B82F6"` | Hex color |
| `status` | `string` | No | `"active"` (`"active" \| "archived"`) | Project status |
| `createdAt` / `updatedAt` | `Date` | Auto | — | Mongoose `timestamps` |

```ts
export type ProjectStatus = "active" | "archived";

export interface Project<TOwner = string, TMember = string> {
  _id: string;
  name: string;
  description: string;
  organisationId: string;
  organisationName: string;
  owner: TOwner;
  members: TMember[];
  color: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummary {
  _id: string;
  name: string;
  color: string;
  status: ProjectStatus;
}
```

---

## Task (`Task`)

Source schema: [`models/tasks.js`](models/tasks.js)

| Field | Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto | — | Task ID |
| `title` | `string` | Yes | — | Title |
| `description` | `string` | Yes | — | Description |
| `project` | `ObjectId` (`Projects`) | Yes | — | Parent project in same organisation |
| `organisationId` | `ObjectId` (`Organisation`) | Yes | — | Inherited from `Project.organisationId` (indexed) |
| `organisationName` | `string` | No | `""` | Optional denormalised organisation name |
| `createdBy` | `ObjectId` (`Users`) | Yes | — | Creator |
| `assignedTo` | `ObjectId \| null` (`Users`) | No | `null` | Assignee in same organisation |
| `status` | `string` | No | `"todo"` (`"todo" \| "inProgress" \| "Completed"`) | Workflow status |
| `priority` | `string` | No | `"medium"` (`"low" \| "medium" \| "high"`) | Priority |
| `dueDate` | `Date \| null` | No | `null` | Deadline |
| `completedAt` | `Date \| null` | No | `null` | Auto-set when `status === "Completed"` |
| `tags` | `string[]` | No | `[]` | Labels |
| `isArchived` | `boolean` | No | `false` | Archive flag |
| `createdAt` / `updatedAt` | `Date` | Auto | — | Mongoose `timestamps` |

```ts
export type TaskStatus = "todo" | "inProgress" | "Completed";
export type TaskPriority = "low" | "medium" | "high";

export interface Task<TProject = string, TUser = string> {
  _id: string;
  title: string;
  description: string;
  project: TProject;
  organisationId: string;
  organisationName: string;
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

export interface TaskRef {
  _id: string;
  title: string;
  status: TaskStatus;
}
```

---

## Comment (`Comments`)

Source schema: [`models/comments.js`](models/comments.js)

| Field | Type | Required | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto | — | Comment ID |
| `task` | `ObjectId` (`Task`) | Yes | — | Parent task |
| `organisationId` | `ObjectId` (`Organisation`) | Yes | — | Inherited from `Task.organisationId` (indexed) |
| `user` | `ObjectId` (`Users`) | Yes | — | Comment author |
| `message` | `string` | Yes | — | Comment text |
| `isEdited` | `boolean` | No | `false` | Edit flag |
| `createdAt` / `updatedAt` | `Date` | Auto | — | Mongoose `timestamps` |

```ts
export interface Comment<TTask = string, TUser = UserSummary> {
  _id: string;
  task: TTask;
  organisationId: string;
  user: TUser;
  message: string;
  isEdited: boolean;
  createdAt: string;
  updatedAt: string;
}
```

---

## Notification (`Notification`)

Source schema: [`models/notifications.js`](models/notifications.js)

| Field | Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto | — | Notification ID |
| `recipient` | `ObjectId` (`Users`) | Yes | — | Recipient user |
| `userId` | `ObjectId` (`Users`) | No | Synced with `recipient` | Kept synchronised in `pre("validate")` |
| `organisationId` | `ObjectId` (`Organisation`) | Yes | — | Owning organisation (indexed) |
| `sender` | `ObjectId \| null` (`Users`) | No | `null` | Sender user |
| `task` | `ObjectId \| null` (`Task`) | No | `null` | Related task |
| `project` | `ObjectId \| null` (`Projects`) | No | `null` | Related project |
| `type` | `string` | Yes | `task_assigned \| task_updated \| task_completed \| comment_added \| project_member_added \| project_member_removed` | Type |
| `message` | `string` | Yes | — | Message |
| `isRead` | `boolean` | No | `false` | Read status |
| `readAt` | `Date \| null` | No | `null` | Read timestamp |
| `createdAt` / `updatedAt` | `Date` | Auto | — | Mongoose `timestamps` |

```ts
export type NotificationType =
  | "task_assigned"
  | "task_updated"
  | "task_completed"
  | "comment_added"
  | "project_member_added"
  | "project_member_removed";

export interface Notification<
  TUser = UserSummary,
  TTask = TaskRef,
  TProject = ProjectSummary
> {
  _id: string;
  recipient: string;
  userId: string;
  organisationId: string;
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
```

---

## Activity / ActivityLog (`Activity`, `ActivityLog`)

Source schemas: [`models/activity.js`](models/activity.js), [`models/activitylogs.js`](models/activitylogs.js)

| Field | Type | Required | Default / Enum | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto | — | Activity ID |
| `user` | `ObjectId` (`Users`) | Yes | — | Actor user |
| `userId` | `ObjectId` (`Users`) | No | Synced with `user` | Kept synchronised in `pre("validate")` |
| `organisationId` | `ObjectId` (`Organisation`) | Yes | — | Owning organisation (indexed) |
| `project` | `ObjectId \| null` (`Projects`) | No | `null` | Related project |
| `task` | `ObjectId \| null` (`Task`) | No | `null` | Related task |
| `action` | `string` | Yes | `created \| updated \| deleted \| completed \| assigned \| status_changed \| commented \| member_added \| member_removed` | Action |
| `entityType` | `string` | No | `project \| task \| comment \| member` | Entity category |
| `description` | `string` | Yes | — | Activity description |
| `metadata` | `Mixed` | No | `{}` | Extra context |
| `createdAt` / `updatedAt` | `Date` | Auto | — | Mongoose `timestamps` |

---

## Organisation Ownership & Sync Rules

1. `organisationId` (`ObjectId`) is the single source of truth for all queries and access checks.
2. Client-supplied `organisationId` and `organisationName` fields are stripped from write requests on projects, tasks, users, comments, and activities.
3. Tasks inherit `organisationId` from `Project`; comments inherit `organisationId` from `Task`.
4. Renaming an organisation via `PUT /organisations/:id` triggers `syncOrganisationName()` to update `organisationName` across `Users`, `Projects`, and `Task`.
