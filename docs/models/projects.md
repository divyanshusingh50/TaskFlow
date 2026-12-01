# Project Response Model

Source schema: [`models/projects.js`](../../models/projects.js) (Mongoose model: `Projects`)

## Fields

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

## TypeScript Interface

```ts
import type { UserSummary } from "./users";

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
```

## Example JSON (Populated)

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

## Related Endpoints

- `POST /api/projects` — Create project
- `GET /api/projects` — Get user's projects
- `GET /api/projects/:id` — Get project details
- `PUT /api/projects/:id` — Update project
- `DELETE /api/projects/:id` — Delete project
- `POST /api/projects/:id/members` — Add member
- `DELETE /api/projects/:id/members/:userId` — Remove member
