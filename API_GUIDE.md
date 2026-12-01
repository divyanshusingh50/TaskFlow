# TaskFlow Frontend API Integration Guide

Complete reference of the actual mounted Express endpoints, request payloads, and standardized `{ message, data }` response shapes for updating the frontend client and response models (see [`MODELS.md`](MODELS.md) for full model schemas).

---

## Global Response Contract

All endpoints in `routes/*` and `middleware/authMiddleware.js` return JSON with a `data` field:

```ts
export interface ApiResponse<T> {
  message: string;
  data: T | null;
}

export interface PaginatedApiResponse<T> extends ApiResponse<T[]> {
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
```

- **Success (`200` / `201`)**: `{ message: string, data: T }` (plus `pagination` on `/api/activity` GET routes).
- **Errors (`400` / `401` / `403` / `404` / `500`)**: `{ message: string, data: null }`.
- **Authenticated routes**: Send header `Authorization: Bearer <token>`.

---

## Important Mount & Status Notes for Frontend

Check [`server.js`](server.js) before wiring endpoints:

1. **Users base path** is singular: `/api/user` (not `/api/users`).
2. **Comments mount path**: [`commentRoutes.js`](routes/commentRoutes.js) defines `/:id/comments` and is mounted at `/api/comments` in [`server.js`](server.js#L39), so the live endpoints are currently `/api/comments/:id/comments` (instead of `/api/tasks/:id/comments`).
3. **Notifications router**: [`notificationRoutes.js`](routes/notificationRoutes.js) is implemented (assuming `/api/notifications`), **but is not yet mounted in [`server.js`](server.js)**. Also note it uses `PUT /:id/read` (not `PATCH`).
4. **Placeholder routes** returning `200 { message: "Under development", data: null }`:
   - `PUT /api/user`
   - `PATCH /api/tasks/:id/status`
   - `PATCH /api/tasks/:id/assign`
5. **Dashboard summary** (`GET /api/dashboard/summary`): Not implemented in the backend yet.

---

## 1. Health Check ([`server.js`](server.js))

| Method | Endpoint | Auth | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | No | `{ "message": "Welcome to Taskflow", "status": true }` |
| `GET` | `/health` | No | `{ "message": "Taskflow server is running", "status": true }` |

---

## 2. Auth ([`routes/authRoutes.js`](routes/authRoutes.js))

Base path: `/api/auth`

### `POST /api/auth/signup`
- **Auth**: None
- **Body**: `{ name, email, password, profileImage?, role? }`
- **Response (`200`)**:
```json
{
  "message": "user created",
  "data": {
    "user": { "...User" },
    "token": "<jwt>"
  }
}
```

### `POST /api/auth/login`
- **Auth**: None
- **Body**: `{ email, password }`
- **Response (`200`)**:
```json
{
  "message": "Login successful",
  "data": {
    "accessToken": "<jwt>",
    "user": { "...User" }
  }
}
```
> **Note**: `signup` returns `data.token` whereas `login` returns `data.accessToken`.

### `GET /api/auth/me`
- **Auth**: Bearer token (`Authorization: Bearer <token>`)
- **Response (`200`)**:
```json
{
  "message": "User fetched",
  "data": { "...User" }
}
```

### `POST /api/auth/logout`
- **Auth**: Bearer token
- **Response (`200`)**:
```json
{
  "message": "User logged out successfully",
  "data": null
}
```

---

## 3. Users ([`routes/usersRoutes.js`](routes/usersRoutes.js))

Base path: `/api/user`

| Method | Endpoint | Request | Response (`200`) |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/user` | Body: `{ name, email, password, ... }` | `{ message: "User Saved", data: User }` |
| `GET` | `/api/user` | — | `{ message: "User List Fetched", data: User[] }` |
| `PUT` | `/api/user/:uid` | Body: partial `User` fields | `{ message: "User updated", data: User }` |
| `PUT` | `/api/user` | — | `{ message: "Under development", data: null }` |

---

## 4. Projects ([`routes/projectsRoutes.js`](routes/projectsRoutes.js))

Base path: `/api/projects`

| Method | Endpoint | Request | Response (`200`) |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/projects` | Body: `{ name, description, owner, members?, color?, status? }` | `{ message: "Project Saved", data: Project }` |
| `GET` | `/api/projects` | — | `{ message: "Projects List", data: Project[] }` |
| `GET` | `/api/projects/:id` | Param: `id` | `{ message: "Project fethched", data: Project }` |
| `PUT` | `/api/projects/:id` | Param: `id`, Body: partial `Project` fields | `{ message: "Project updated", data: Project }` |
| `DELETE` | `/api/projects/:id` | Param: `id` | `{ message: "Project deleted", data: Project }` |
| `POST` | `/api/projects/:id/members` | Param: `id`, Body: `{ userId }` (also accepts `memberId`) | `{ message: "Member added", data: Project }` |
| `DELETE` | `/api/projects/:id/members/:userId` | Params: `id`, `userId` | `{ message: "Member removed", data: Project }` |

> Note: Project endpoints currently return unpopulated ObjectId strings for `owner` and `members`.

---

## 5. Tasks ([`routes/taskRoutes.js`](routes/taskRoutes.js))

Base path: `/api/tasks`

| Method | Endpoint | Request | Response (`200`) |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/tasks` | Body: `{ title, description, project, createdBy, assignedTo?, status?, priority?, dueDate?, tags? }` | `{ message: "Task Created", data: Task }` |
| `GET` | `/api/tasks` | — | `{ message: "Tasks Fetched", data: Task[] }` |
| `GET` | `/api/tasks/:id` | Param: `id` | `{ message: "Task fethched", data: Task }` |
| `PUT` | `/api/tasks/:id` | Param: `id`, Body: partial `Task` fields | `{ message: "task updated", data: Task }` |
| `DELETE` | `/api/tasks/:id` | Param: `id` | `{ message: "task deleted", data: Task }` |
| `PATCH` | `/api/tasks/:id/status` | Param: `id` | `{ message: "Under development", data: null }` |
| `PATCH` | `/api/tasks/:id/assign` | Param: `id` | `{ message: "Under development", data: null }` |

> Note: Task endpoints currently return unpopulated ObjectId strings for `project`, `createdBy`, and `assignedTo`.

---

## 6. Comments ([`routes/commentRoutes.js`](routes/commentRoutes.js))

Base path in [`server.js`](server.js#L39): `/api/comments`

| Method | Endpoint | Request | Response (`200`) |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/comments/:id/comments` | Param: `id`, Body: `{ task, user, message, isEdited? }` | `{ message: "Comment Created", data: Comment }` |
| `GET` | `/api/comments/:id/comments` | Param: `id` | `{ message: "Comments Fetched", data: Comment[] }` |

> **Note**: `POST /api/comments/:id/comments` currently saves `req.body` directly without reading `req.params.id`, and `GET /api/comments/:id/comments` currently runs `Comment.find()` without filtering by `:id`.

---

## 7. Notifications ([`routes/notificationRoutes.js`](routes/notificationRoutes.js))

> **Not yet mounted in `server.js`** (intended base path: `/api/notifications`).

| Method | Endpoint | Request | Response (`200`) |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications` | Query: `?recipientId=<userId>` (required) | `{ message: "Notifications fetched", data: PopulatedNotification[] }` |
| `PUT` | `/api/notifications/:id/read` | Param: `id`, Body: `{ recipientId? }` | `{ message: "Notification marked as read", data: Notification }` |
| `PUT` | `/api/notifications/mark-all-read` | Body: `{ recipientId }` (required) | `{ message: "<n> notifications marked as read", data: { updatedCount: number } }` |
| `GET` | `/api/notifications/unreadcount` | Query: `?recipientId=<userId>` (required) | `{ message: "Unread notification count fetched", data: { unreadCount: number, totalCount: number } }` |

> `GET /api/notifications` populates `sender` (`name`, `email`), `project` (`name`), and `task` (`title`), sorted by `createdAt: -1`.

---

## 8. Activity ([`routes/activityRoutes.js`](routes/activityRoutes.js))

Base path: `/api/activity`

| Method | Endpoint | Request | Response (`200` / `201`) |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/activity` | Body: `{ user, action, description, project?, task?, entityType?, metadata? }` | `201`: `{ message: "Activity logged", data: Activity }` |
| `GET` | `/api/activity` | Query: `?userId=&projectId=&taskId=&action=&entityType=&page=1&limit=20` | `200`: `{ message: "Activity history fetched", data: PopulatedActivity[], pagination }` |
| `GET` | `/api/activity/project/:projectId` | Param: `projectId`, Query: `?page=1&limit=20` | `200`: `{ message: "Project activity fetched", data: PopulatedActivity[], pagination }` |
| `GET` | `/api/activity/task/:taskId` | Param: `taskId`, Query: `?page=1&limit=20` | `200`: `{ message: "Task activity fetched", data: PopulatedActivity[], pagination }` |

> All `GET /api/activity*` endpoints populate `user` (`name`, `email`, `profileImage`), `project` (`name`, `color`, `status`), and `task` (`title`, `status`), sorted newest-first (`createdAt: -1`).

---

## Frontend Client Pattern (TypeScript Example)

```ts
export interface ApiResponse<T> {
  message: string;
  data: T;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem("token");
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const json: ApiResponse<T> = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Request failed");
  }
  return json.data;
}
```
