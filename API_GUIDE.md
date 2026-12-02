# TaskFlow Multi-Tenant API Guide

Complete reference of TaskFlow's organisation-scoped Express APIs, authentication flow, permission rules, and standardised `{ message, data }` response format (see [`MODELS.md`](MODELS.md) for full schema definitions).

---

## Global Contract & Isolation Rules

- **Response envelope**:
  - Success (`200` / `201`): `{ message: string, data: T }` (with `pagination` on `GET /api/activity*`).
  - Error (`400` / `401` / `403` / `404` / `500`): `{ message: string, data: null }`.
- **Authentication**: Protected routes require `Authorization: Bearer <token>`.
- **JWT Context**: `jwtAUthMiddleware` verifies the token, checks the user is active, checks the user belongs to an active organisation, and binds `req.user` and `req.organisationId`.
- **Cross-Organisation Isolation**: All queries filter by `organisationId: req.organisationId`. Cross-organisation resource IDs return `404` (or `403` on `/organisations/:id`) and never leak data across tenants.

---

## 1. Organisations ([`routes/organisationRoutes.js`](routes/organisationRoutes.js))

Mounted at both `/organisations` and `/api/organisations`.

| Method | Endpoint | Auth / Role | Request | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/organisations` | Public | Query: `?search=&workType=` | `200`: `{ message, data: PublicOrganisation[] }` (only `isActive: true`, omits internal fields) |
| `POST` | `/organisations/register` | Public | Body: `{ name, description, location, workType, industry, website?, email?, logo?, admin: { name, email, password } }` | `201`: `{ message: "Organisation registered", data: { organisation, user, accessToken } }` |
| `POST` | `/organisations` | `super_admin` | Body: `{ name, description, location: { country, state, city, address? }, workType, industry, website?, email?, logo?, isActive? }` | `201`: `{ message: "Organisation created", data: Organisation }` |
| `GET` | `/organisations/:id` | Authenticated (own org or `super_admin`) | Param: `id` | `200`: `{ message: "Organisation fetched", data: Organisation }` |
| `PUT` | `/organisations/:id` | `super_admin` or `org_admin`/`admin` (own org only) | Param: `id`, Body: updatable fields (`name` syncs `organisationName` across collections) | `200`: `{ message: "Organisation updated", data: Organisation }` |
| `PATCH` | `/organisations/:id/status` | `super_admin` | Param: `id`, Body: `{ isActive: boolean }` | `200`: `{ message, data: Organisation }` |

---

## 2. Auth ([`routes/authRoutes.js`](routes/authRoutes.js))

| Method | Endpoint | Auth | Request | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Body: `{ name, email, password, organisationId, profileImage? }` (`organisationId` must exist and be active) | `200`: `{ message: "user created", data: { user, token } }` |
| `POST` | `/api/auth/login` | Public | Body: `{ email, password }` (rejects inactive users/organisations with `403`) | `200`: `{ message: "Login successful", data: { accessToken, user } }` |
| `GET` | `/api/auth/me` | Bearer | — | `200`: `{ message: "User fetched", data: user }` (populated `organisationId`) |
| `POST` | `/api/auth/logout` | Bearer | — | `200`: `{ message: "User logged out successfully", data: null }` |

---

## 3. Users / Members ([`routes/usersRoutes.js`](routes/usersRoutes.js))

All routes require Bearer authentication and are strictly scoped to `req.organisationId`.

| Method | Endpoint | Auth / Role | Request | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/user` | Authenticated | Query: `?search=` (filters name/email inside `req.organisationId`) | `200`: `{ message: "User List Fetched", data: User[] }` |
| `POST` | `/api/user` | `super_admin`, `org_admin`, `admin` | Body: `{ name, email, password, profileImage?, role? }` | `200`: `{ message: "User Saved", data: User }` |
| `PUT` | `/api/user/:uid` | Self or org admin | Param: `uid`, Body: updatable fields (cannot change `organisationId`) | `200`: `{ message: "User updated", data: User }` |

---

## 4. Projects ([`routes/projectsRoutes.js`](routes/projectsRoutes.js))

All routes require Bearer authentication and enforce `organisationId: req.organisationId`. Project mutations and member management require an admin role (`super_admin`, `org_admin`, `admin`).

| Method | Endpoint | Request | Response |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/projects` | Body: `{ name, description, owner?, members?, color?, status? }` (`owner` & `members` validated in org) | `200`: `{ message: "Project Saved", data: Project }` |
| `GET` | `/api/projects` | — (returns projects in `req.organisationId` where user is `owner` or in `members`) | `200`: `{ message: "Projects List", data: Project[] }` |
| `GET` | `/api/projects/:id` | Param: `id` (accessible only to `owner` or `members` in `req.organisationId`) | `200`: `{ message: "Project fethched", data: Project }` |
| `PUT` | `/api/projects/:id` | Param: `id`, Body: partial fields | `200`: `{ message: "Project updated", data: Project }` |
| `DELETE` | `/api/projects/:id` | Param: `id` | `200`: `{ message: "Project deleted", data: Project }` |
| `POST` | `/api/projects/:id/members` | Param: `id`, Body: `{ userId }` (user must belong to same org) | `200`: `{ message: "Member added", data: Project }` |
| `DELETE` | `/api/projects/:id/members/:userId` | Params: `id`, `userId` | `200`: `{ message: "Member removed", data: Project }` |

---

## 5. Tasks ([`routes/taskRoutes.js`](routes/taskRoutes.js))

All routes require Bearer authentication and enforce `organisationId: req.organisationId`. Creating, updating, deleting, and assigning tasks require an admin role (`super_admin`, `org_admin`, `admin`).

| Method | Endpoint | Request | Response |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/tasks` | Body: `{ title, description, project, assignedTo?, status?, priority?, dueDate?, tags? }` (`organisationId` inherited from `project`) | `200`: `{ message: "Task Created", data: Task }` |
| `GET` | `/api/tasks` | Query: `?project=&status=&priority=&assignedTo=&isArchived=` (returns tasks in `req.organisationId` where user is `createdBy` or `assignedTo`) | `200`: `{ message: "Tasks Fetched", data: Task[] }` |
| `GET` | `/api/tasks/:id` | Param: `id` (accessible only to `createdBy` or `assignedTo` in `req.organisationId`) | `200`: `{ message: "Task fethched", data: Task }` |
| `PUT` | `/api/tasks/:id` | Param: `id`, Body: partial fields | `200`: `{ message: "task updated", data: Task }` |
| `DELETE` | `/api/tasks/:id` | Param: `id` | `200`: `{ message: "task deleted", data: Task }` |
| `PATCH` | `/api/tasks/:id/status` | Param: `id`, Body: `{ status: "todo" \| "inProgress" \| "Completed" }` | `200`: `{ message: "Task status updated", data: Task }` |
| `PATCH` | `/api/tasks/:id/assign` | Param: `id`, Body: `{ assignedTo: userId \| null }` (user must belong to same org) | `200`: `{ message: "Task assigned", data: Task }` |

---

## 6. Comments ([`routes/commentRoutes.js`](routes/commentRoutes.js))

Mounted under both `/api/tasks/:id/comments` and `/api/comments/:id/comments`. Requires Bearer auth and validates parent task belongs to `req.organisationId`.

| Method | Endpoint | Request | Response |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/tasks/:id/comments` | Param: `id` (task ID), Body: `{ message }` | `200`: `{ message: "Comment Created", data: Comment }` |
| `GET` | `/api/tasks/:id/comments` | Param: `id` (task ID) | `200`: `{ message: "Comments Fetched", data: Comment[] }` |

---

## 7. Notifications ([`routes/notificationRoutes.js`](routes/notificationRoutes.js))

Mounted at `/api/notifications`. Requires Bearer auth and strictly filters by `{ recipient: req.user.id, organisationId: req.organisationId }`.

| Method | Endpoint | Request | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications` | Query: `?isRead=true\|false` | `200`: `{ message: "Notifications fetched", data: Notification[] }` |
| `PATCH` / `PUT` | `/api/notifications/:id/read` | Param: `id` | `200`: `{ message: "Notification marked as read", data: Notification }` |
| `PATCH` / `PUT` | `/api/notifications/mark-all-read` | — | `200`: `{ message, data: { updatedCount } }` |
| `GET` | `/api/notifications/unreadcount` | — | `200`: `{ message, data: { unreadCount, totalCount } }` |

---

## 8. Activity ([`routes/activityRoutes.js`](routes/activityRoutes.js))

Mounted at `/api/activity`. Requires Bearer auth and enforces `organisationId: req.organisationId`.

| Method | Endpoint | Request | Response |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/activity` | Body: `{ action, description, project?, task?, entityType?, metadata? }` | `201`: `{ message: "Activity logged", data: Activity }` |
| `GET` | `/api/activity` | Query: `?userId=&projectId=&taskId=&action=&entityType=&page=1&limit=20` | `200`: `{ message, data: Activity[], pagination }` |
| `GET` | `/api/activity/project/:projectId` | Param: `projectId`, Query: `?page=1&limit=20` | `200`: `{ message, data: Activity[], pagination }` |
| `GET` | `/api/activity/task/:taskId` | Param: `taskId`, Query: `?page=1&limit=20` | `200`: `{ message, data: Activity[], pagination }` |

---

## 9. Existing Data Migration

Run [`scripts/migrateToMultiTenancy.js`](scripts/migrateToMultiTenancy.js):

```bash
# 1. Inspect counts (dry run)
node scripts/migrateToMultiTenancy.js

# 2. Preview backfill into an existing or new organisation
node scripts/migrateToMultiTenancy.js --create-default-org="Default Organisation"

# 3. Commit backfill
node scripts/migrateToMultiTenancy.js --create-default-org="Default Organisation" --commit
```
