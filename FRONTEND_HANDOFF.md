# TaskFlow Frontend Integration & Handoff Guide

Complete API reference, request/response models, schemas, and frontend UI/logic requirements for integrating TaskFlow's organisation-based multi-tenancy.

---

## 1. Global Response Envelope & Auth Rules

Every endpoint returns JSON using the `{ message, data }` contract:

- **Success (`200` / `201`)**: `{ "message": string, "data": T }` (`GET /api/activity*` also includes `"pagination": { total, page, limit, totalPages }`).
- **Errors (`400` / `401` / `403` / `404` / `500`)**: `{ "message": string, "data": null }`.
- **Authenticated requests**: Send `Authorization: Bearer <token>` in headers.
- **Organisation isolation**: The backend derives `organisationId` from the verified JWT. Never send `organisationId` as an ownership override on protected resource writes.

---

## 2. Schemas & Frontend Models

Use these exact schemas to generate your frontend models (Dart / TypeScript).

### 2.1 `WorkType` Enum

Allowed values:
`IT_SOFTWARE`, `IT_SERVICES`, `CONSULTING`, `MARKETING`, `FINANCE`, `HEALTHCARE`, `EDUCATION`, `MANUFACTURING`, `CONSTRUCTION`, `RETAIL`, `OTHER`

### 2.2 `Organisation` Schema

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | MongoDB ObjectId |
| `name` | `string` | Yes | Organisation name |
| `description` | `string` | Yes | Description |
| `location` | `Location` | Yes | `{ country, state, city, address? }` |
| `workType` | `WorkType` | Yes | Enum value |
| `industry` | `string` | Yes | Industry |
| `website` | `string` | No | Default `""` |
| `email` | `string` | No | Omitted in public `GET /organisations` |
| `logo` | `string` | No | Logo URL, default `""` |
| `createdBy` | `string` | Yes | Omitted in public `GET /organisations` |
| `isActive` | `boolean` | No | Default `true` |
| `createdAt` / `updatedAt` | `string` | Auto | ISO 8601 |

### 2.3 `User` Schema

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | User ObjectId |
| `name` | `string` | Yes | Display name |
| `email` | `string` | Yes | Unique email |
| `profileImage` | `string` | No | Default `""` |
| `role` | `"user" \| "org_admin" \| "admin" \| "super_admin"` | Yes | Default `"user"` (`password` is never returned in JSON) |
| `organisationId` | `string \| OrganisationSummary` | Yes | Populated on auth & `GET /api/user` |
| `organisationName` | `string` | No | Denormalised org name |
| `isActive` | `boolean` | No | Default `true` |
| `createdAt` / `updatedAt` | `string` | Auto | ISO 8601 |

### 2.4 `Project` Schema

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | Project ObjectId |
| `name` | `string` | Yes | Project name |
| `description` | `string` | Yes | Description |
| `organisationId` | `string` | Yes | Owning organisation |
| `organisationName` | `string` | No | Denormalised org name |
| `owner` | `string \| UserSummary` | Yes | Populated on `GET /api/projects` & `GET /api/projects/:id` |
| `members` | `(string \| UserSummary)[]` | No | Same-organisation members only |
| `color` | `string` | No | Default `"#3B82F6"` |
| `status` | `"active" \| "archived"` | No | Default `"active"` |
| `createdAt` / `updatedAt` | `string` | Auto | ISO 8601 |

### 2.5 `Task` Schema

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | Task ObjectId |
| `title` | `string` | Yes | Task title |
| `description` | `string` | Yes | Description |
| `project` | `string \| ProjectSummary` | Yes | Populated on `GET /api/tasks` & `GET /api/tasks/:id` |
| `organisationId` | `string` | Yes | Inherited from `project` |
| `organisationName` | `string` | No | Denormalised org name |
| `createdBy` | `string \| UserSummary` | Yes | Creator |
| `assignedTo` | `string \| UserSummary \| null` | No | Same-organisation assignee |
| `status` | `"todo" \| "inProgress" \| "Completed"` | No | Default `"todo"` |
| `priority` | `"low" \| "medium" \| "high"` | No | Default `"medium"` |
| `dueDate` | `string \| null` | No | ISO 8601 |
| `completedAt` | `string \| null` | No | Auto-set when status becomes `"Completed"` |
| `tags` | `string[]` | No | Default `[]` |
| `isArchived` | `boolean` | No | Default `false` |
| `createdAt` / `updatedAt` | `string` | Auto | ISO 8601 |

### 2.6 `Comment` Schema

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | Comment ObjectId |
| `task` | `string` | Yes | Task ObjectId |
| `organisationId` | `string` | Yes | Inherited from `task` |
| `user` | `UserSummary \| string` | Yes | Author |
| `message` | `string` | Yes | Comment text |
| `isEdited` | `boolean` | No | Default `false` |
| `createdAt` / `updatedAt` | `string` | Auto | ISO 8601 |

### 2.7 `Notification` Schema

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | Notification ObjectId |
| `recipient` | `string` | Yes | Recipient user ID |
| `userId` | `string` | Yes | Synced with `recipient` |
| `organisationId` | `string` | Yes | Owning organisation |
| `sender` | `UserSummary \| null` | No | Triggering user |
| `task` | `TaskRef \| null` | No | `{ _id, title, status }` |
| `project` | `ProjectSummary \| null` | No | `{ _id, name, color }` |
| `type` | `string` | Yes | `task_assigned`, `task_updated`, `task_completed`, `comment_added`, `project_member_added`, `project_member_removed` |
| `message` | `string` | Yes | Notification message |
| `isRead` | `boolean` | No | Default `false` |
| `readAt` | `string \| null` | No | ISO 8601 |
| `createdAt` / `updatedAt` | `string` | Auto | ISO 8601 |

### 2.8 `Activity` Schema

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `string` | Auto | Activity ObjectId |
| `user` | `UserSummary \| string` | Yes | Actor |
| `userId` | `string` | Yes | Synced with `user` |
| `organisationId` | `string` | Yes | Owning organisation |
| `project` | `ProjectSummary \| null` | No | Related project |
| `task` | `TaskRef \| null` | No | Related task |
| `action` | `string` | Yes | `created`, `updated`, `deleted`, `completed`, `assigned`, `status_changed`, `commented`, `member_added`, `member_removed` |
| `entityType` | `string` | No | `project`, `task`, `comment`, `member` |
| `description` | `string` | Yes | Human-readable summary |
| `metadata` | `object` | No | Arbitrary key/value metadata |
| `createdAt` / `updatedAt` | `string` | Auto | ISO 8601 |

---

## 3. Endpoints & Request Models

### 3.1 Organisations (base: `/organisations` or `/api/organisations`)

1. **`GET /organisations`** *(Public — for Signup screen)*
   - Query: `?search=<text>&workType=<WorkType>`
   - Response (`200`): `{ message, data: PublicOrganisation[] }` (`_id, name, description, location: { country, state, city }, workType, industry, logo`)

2. **`POST /organisations/register`** *(Public — for "Register Organisation" button on Login screen)*
   - Request Body:
     ```json
     {
       "name": "Acme Tech",
       "description": "Software engineering studio",
       "location": {
         "country": "India",
         "state": "Karnataka",
         "city": "Bengaluru",
         "address": "100 MG Road"
       },
       "workType": "IT_SOFTWARE",
       "industry": "Software",
       "website": "https://acme.example.com",
       "email": "contact@acme.example.com",
       "logo": "https://acme.example.com/logo.png",
       "admin": {
         "name": "Admin Name",
         "email": "admin@acme.example.com",
         "password": "StrongPassword123"
       }
     }
     ```
   - Response (`201`): `{ message: "Organisation registered", data: { organisation, user, accessToken } }`

3. **`POST /organisations`** *(Protected — `super_admin` only)*
   - Request Body: Same organisation fields (without `admin`).
   - Response (`201`): `{ message: "Organisation created", data: Organisation }`

4. **`GET /organisations/:id`** *(Protected — own organisation or `super_admin`)*
   - Response (`200`): `{ message: "Organisation fetched", data: Organisation }`

5. **`PUT /organisations/:id`** *(Protected — `org_admin`/`admin` for own org, or `super_admin`)*
   - Request Body: Partial `{ name, description, location, workType, industry, website, email, logo }`
   - Response (`200`): `{ message: "Organisation updated", data: Organisation }`

6. **`PATCH /organisations/:id/status`** *(Protected — `super_admin` only)*
   - Request Body: `{ "isActive": true | false }`
   - Response (`200`): `{ message, data: Organisation }`

---

### 3.2 Authentication (`/api/auth`)

1. **`POST /api/auth/signup`** *(Public)*
   - Request Body:
     ```json
     {
       "name": "Riya Singh",
       "email": "riya@example.com",
       "password": "Password123!",
       "organisationId": "<selectedActiveOrganisationId>",
       "profileImage": ""
     }
     ```
   - Response (`200`): `{ message: "user created", data: { user, token } }` (`user.organisationId` is populated)

2. **`POST /api/auth/login`** *(Public)*
   - Request Body: `{ "email": string, "password": string }`
   - Response (`200`): `{ message: "Login successful", data: { accessToken, user } }` (`user.organisationId` is populated with `{ _id, name, logo, workType, industry, location, isActive }`)

3. **`GET /api/auth/me`** *(Protected)*
   - Response (`200`): `{ message: "User fetched", data: User }`

4. **`POST /api/auth/logout`** *(Protected)*
   - Response (`200`): `{ message: "User logged out successfully", data: null }`

---

### 3.3 Organisation Members / Users (`/api/user`) *(All Protected)*

1. **`GET /api/user`** — Returns **only active users inside the logged-in user's organisation**.
   - Query: `?search=<nameOrEmail>`
   - Response (`200`): `{ message: "User List Fetched", data: User[] }`

2. **`POST /api/user`** *(Admin only: `org_admin`, `admin`, `super_admin`)*
   - Request Body: `{ name, email, password, profileImage?, role?: "user" | "org_admin" | "admin" }`
   - Response (`200`): `{ message: "User Saved", data: User }`

3. **`PUT /api/user/:uid`** *(Self or Org Admin)*
   - Request Body: `{ name?, profileImage?, isActive? }`
   - Response (`200`): `{ message: "User updated", data: User }`

---

### 3.4 Projects (`/api/projects`) *(All Protected, Admin-Only Mutations)*

> **Role Rule**: Only admins (`org_admin`, `admin`, `super_admin`) can create, edit, delete projects, or add/remove members (`403` for regular `user`).

1. **`POST /api/projects`** *(Admin only)*
   - Request Body: `{ name, description, owner?, members?: string[], color?, status?: "active" | "archived" }`
   - Response (`200`): `{ message: "Project Saved", data: Project }`

2. **`GET /api/projects`** *(Returns only projects in the user's organisation where the user is `owner` (creator) or in `members[]`)*
   - Response (`200`): `{ message: "Projects List", data: Project[] }`

3. **`GET /api/projects/:id`** *(Returns project details only if the user is `owner` or in `members[]` within the same organisation; `404` otherwise)*
   - Response (`200`): `{ message: "Project fethched", data: Project }`

4. **`PUT /api/projects/:id`** *(Admin only)*
   - Request Body: Partial `{ name, description, owner, members, color, status }`
   - Response (`200`): `{ message: "Project updated", data: Project }`

5. **`DELETE /api/projects/:id`** *(Admin only)*
   - Response (`200`): `{ message: "Project deleted", data: Project }`

6. **`POST /api/projects/:id/members`** *(Admin only)*
   - Request Body: `{ "userId": "<orgMemberUserId>" }`
   - Response (`200`): `{ message: "Member added", data: Project }`

7. **`DELETE /api/projects/:id/members/:userId`** *(Admin only)*
   - Response (`200`): `{ message: "Member removed", data: Project }`

---

### 3.5 Tasks (`/api/tasks`) *(All Protected)*

> **Role Rule**: Only admins (`org_admin`, `admin`, `super_admin`) can create, update, delete, or assign tasks (`403` for regular `user`). Regular users can view tasks and update status via `PATCH /api/tasks/:id/status`.

1. **`POST /api/tasks`** *(Admin only)*
   - Request Body: `{ title, description, project, assignedTo?, status?, priority?, dueDate?, tags? }`
   - Response (`200`): `{ message: "Task Created", data: Task }`

2. **`GET /api/tasks`** *(Returns only tasks in the user's organisation where the user is `createdBy` or `assignedTo`)*
   - Query: `?project=&status=&priority=&assignedTo=&isArchived=`
   - Response (`200`): `{ message: "Tasks Fetched", data: Task[] }`

3. **`GET /api/tasks/:id`** *(Returns task details only if the user is `createdBy` or `assignedTo` within the same organisation; `404` otherwise)*
   - Response (`200`): `{ message: "Task fethched", data: Task }`

4. **`PUT /api/tasks/:id`** *(Admin only)*
   - Request Body: Partial `{ title, description, project, assignedTo, status, priority, dueDate, tags, isArchived }`
   - Response (`200`): `{ message: "task updated", data: Task }`

5. **`DELETE /api/tasks/:id`** *(Admin only)*
   - Response (`200`): `{ message: "task deleted", data: Task }`

6. **`PATCH /api/tasks/:id/status`** *(Only task creator or assignee within the same organisation; `404` otherwise)*
   - Request Body: `{ "status": "todo" | "inProgress" | "Completed" }`
   - Response (`200`): `{ message: "Task status updated", data: Task }`

7. **`PATCH /api/tasks/:id/assign`** *(Admin only)*
   - Request Body: `{ "assignedTo": "<orgMemberUserId>" | null }`
   - Response (`200`): `{ message: "Task assigned", data: Task }`

---

### 3.6 Comments (`/api/tasks/:id/comments`) *(All Protected)*

1. **`POST /api/tasks/:id/comments`**
   - Request Body: `{ "message": string }`
   - Response (`200`): `{ message: "Comment Created", data: Comment }`

2. **`GET /api/tasks/:id/comments`**
   - Response (`200`): `{ message: "Comments Fetched", data: Comment[] }`

---

### 3.7 Notifications (`/api/notifications`) *(All Protected)*

1. **`GET /api/notifications`** — Query: `?isRead=true|false` → `{ message, data: Notification[] }`
2. **`PATCH /api/notifications/:id/read`** *(also `PUT`)* → `{ message, data: Notification }`
3. **`PATCH /api/notifications/mark-all-read`** *(also `PUT`)* → `{ message, data: { updatedCount } }`
4. **`GET /api/notifications/unreadcount`** → `{ message, data: { unreadCount, totalCount } }`

---

### 3.8 Activity (`/api/activity`) *(All Protected)*

1. **`POST /api/activity`** — Body: `{ action, description, project?, task?, entityType?, metadata? }` → `201 { message, data: Activity }`
2. **`GET /api/activity`** — Query: `?userId=&projectId=&taskId=&action=&entityType=&page=1&limit=20` → `200 { message, data: Activity[], pagination }`
3. **`GET /api/activity/project/:projectId`** — Query: `?page=1&limit=20` → `200 { message, data: Activity[], pagination }`
4. **`GET /api/activity/task/:taskId`** — Query: `?page=1&limit=20` → `200 { message, data: Activity[], pagination }`

---

## 4. Required Frontend Changes (Action Checklist)

### 4.1 Login Page: Add "Register Organisation" Button
- Add a **"Register Organisation"** button/link on the **Login screen** (alongside the existing Signup link).
- Tapping it opens an **Organisation Registration** screen with:
  - Organisation fields: `name`, `description`, `location.country`, `location.state`, `location.city`, `location.address` (optional), `workType` (dropdown from `WorkType` enum), `industry`, `website` (optional), `email` (optional), `logo` (optional).
  - Initial Admin fields: `admin.name`, `admin.email`, `admin.password`.
- Submit to `POST /organisations/register`:
  - On `201`, save `data.accessToken` and `data.user` (which has `role: "org_admin"` and `organisationId`), hydrate auth state, and navigate directly into the authenticated app.

### 4.2 Update Login & App Initialization Logic to Show Data
Make sure your login flow and API client match the updated backend response format:
1. **Parse `response.data`**:
   - Login now returns `{ message, data: { accessToken, user } }` (previously `{ accessToken, user }` at root).
   - Signup now returns `{ message, data: { user, token } }`.
   - All project, task, user, comment, notification, and activity APIs return their payload inside `response.data`.
2. **Persist & Hydrate User + Organisation Context**:
   - Store `accessToken` (from `login` or `organisations/register`) or `token` (from `signup`) in secure storage.
   - Store `currentUser` (including `role`, `organisationId`, and `organisationName`).
   - On app startup/resume when a token exists, dispatch `GET /api/auth/me` so fresh `user` and populated `organisationId` (`name`, `logo`, `workType`, `isActive`) are loaded before showing home tabs.
3. **Display Organisation Info & Trigger Data Loads**:
   - Show the user's organisation `name` and `logo` in the app header/drawer/profile screen.
   - Immediately after login succeeds and token is saved, trigger initial BLoC/state fetches (`GET /api/projects`, `GET /api/tasks`, `GET /api/notifications/unreadcount`, `GET /api/activity`) so screens render organisation data right away without requiring a manual pull-to-refresh.

### 4.3 Signup Page: Mandatory Organisation Selection
- Load active organisations via `GET /organisations` (with search input calling `?search=...`).
- Display each option's `name`, `location` (`city, state, country`), and `workType`.
- Require selecting one organisation and pass `organisationId` in `POST /api/auth/signup`.

### 4.4 Organisation-Only Member Picker & Admin-Only Access Control
1. **Only Show Organisation Members**:
   - Whenever picking members to add to a project or assign a task, fetch users strictly from `GET /api/user` (with optional `?search=`).
   - The backend guarantees `GET /api/user` returns only active users belonging to the authenticated user's `organisationId`. Do not cache users across accounts/organisations—clear member lists on logout.
2. **Admin-Only Project & Task Controls**:
   - Compute `isAdmin = ["org_admin", "admin", "super_admin"].includes(currentUser.role)`.
   - **When `isAdmin == true`**:
     - Show **Create Project**, **Edit/Delete Project**, **Add/Remove Project Member**, **Create Task**, **Edit/Delete Task**, and **Assign Task** controls.
     - Only the admin decides which organisation users from `GET /api/user` are added to a project (`POST /api/projects/:id/members`) or assigned to a task (`POST /api/tasks` / `PATCH /api/tasks/:id/assign`).
   - **When `isAdmin == false` (`role == "user"`)**:
     - Hide project creation/deletion, project member add/remove, task creation/deletion, and task assignment controls (the backend also blocks these with `403 Forbidden`).
     - Project list (`GET /api/projects`) and detail (`GET /api/projects/:id`) automatically return only projects the user created (`owner`) or belongs to (`members[]`).
     - Task list (`GET /api/tasks`), detail (`GET /api/tasks/:id`), and status update (`PATCH /api/tasks/:id/status`) automatically apply only to tasks the user created (`createdBy`) or is assigned to (`assignedTo`). Do not cache projects or tasks across user logins—always re-fetch after login and handle `404` gracefully when opening a project or task link the user no longer has access to.
     - Allow viewing their projects & tasks, updating status on tasks assigned to/created by them (`PATCH /api/tasks/:id/status`), commenting (`POST /api/tasks/:id/comments`), and viewing notifications & activity.
