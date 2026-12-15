# Taskflow API

Taskflow API is a REST backend for coordinating projects and tasks. It provides
account and session management, email verification, password recovery, and
role- and resource-based access control. The repository contains the API; no
web or mobile client is included.

## Product capabilities

- **Accounts and authentication:** sign-up, sign-in, email verification and
  verification resend, plus forgot/reset password workflows.
- **Persistent sessions:** authenticated requests use an HTTP-only cookie and
  PostgreSQL-backed sessions with configurable idle and absolute expiration.
- **User administration:** administrators manage users; managers can browse
  member accounts.
- **Project management:** create, view, update, and delete projects. Managers
  manage their own projects; administrators can manage projects across the
  platform.
- **Task tracking:** manage tasks within projects, assign them to members, set
  due dates and descriptions, and track `TODO`, `IN_PROGRESS`, and `DONE`
  statuses.
- **Scoped access:** administrators have platform-wide access. Managers are
  scoped to their projects and their tasks; members can access tasks assigned
  to them. Only project managers and administrators can change task structure
  (title, assignee, or project).

## Functional workflows

### Accounts and sessions

1. A user signs up with an email address and password. Email addresses are
   normalized and passwords are hashed before storage.
2. The API sends a one-time email-verification link. Verification links expire
   after 24 hours; sign-in is refused until the address is verified.
3. On successful sign-in, the API issues an HTTP-only session cookie and stores
   the session in PostgreSQL. Sessions expire after a period of inactivity
   (default `7d`) or at the absolute lifetime limit (default `14d`). A dedicated
   sign-out route is not currently exposed.
4. A password-reset link is one-time and expires after one hour. Completing a
   reset revokes the user's existing sessions. Reset requests return the same
   public response whether or not the email belongs to an account.

### Projects and tasks

- An administrator can create a project and choose its manager. A manager
  creating a project becomes its manager automatically.
- Project names must be unique for each manager. Managers only see and manage
  projects they lead; administrators can manage projects platform-wide.
- Tasks belong to a project and are assigned to an existing `MEMBER`. Each task
  has a title, optional description and due date, and a status of `TODO`,
  `IN_PROGRESS`, or `DONE`. Task titles must be unique within their project.
- A project manager can create, reassign, edit, and delete tasks in their
  projects. Members can see their assigned tasks and update progress details
  (status, description, and due date), but cannot change a task's title,
  assignee, or project.

### Role responsibilities

| Role | Functional access |
| --- | --- |
| `ADMIN` | Manage users and access projects and tasks across the platform; assign project managers. |
| `MANAGER` | Browse member accounts; manage owned projects and all tasks in those projects. |
| `MEMBER` | Access tasks assigned to them and update task progress details. |

### Example end-to-end workflow

An administrator creates manager and member accounts. The manager creates a
project and assigns tasks to its members. Members update task status and
progress details as work proceeds; the manager monitors and adjusts tasks for
that project. Users authenticate through the API and keep their session until
it expires or a password reset revokes it.

## API overview

All routes are prefixed with `/api/v1`.

| Area | Routes |
| --- | --- |
| Health | `GET /api/v1/health` |
| Authentication | `POST /api/v1/auth/sign-up`, `POST /api/v1/auth/sign-in` |
| Email and password recovery | `GET /api/v1/auth/verify-email`, `POST /api/v1/auth/resend-verification`, `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password` |
| Current profile | `GET /api/v1/me` |
| Users | `GET/POST /api/v1/users`, `GET/PATCH/DELETE /api/v1/users/:id` |
| Projects | `GET/POST /api/v1/projects`, `GET/PATCH/DELETE /api/v1/projects/:id` |
| Tasks | `GET/POST /api/v1/tasks`, `GET/PATCH/DELETE /api/v1/tasks/:id` |

Interactive API documentation is available at `/docs`; the OpenAPI document is
available at `/docs-json`. Protected operations use the session cookie returned
by sign-in.

## Technical highlights

- **NestJS modular architecture** separates authentication, users, projects,
  tasks, database, and mail responsibilities.
- **Policy-based authorization** combines the `ADMIN`, `MANAGER`, and `MEMBER`
  roles with checks on project ownership and task assignment.
- **PostgreSQL and TypeORM** persist application data, one-time auth tokens, and
  sessions. Schema evolution is managed through migrations, including a
  baseline for existing databases and a targeted legacy-column reconciliation.
- **Request validation** uses DTOs and a global validation pipe that transforms
  input, rejects unknown fields, and returns structured validation messages.
- **Operational visibility** includes a per-request `x-request-id` and
  structured HTTP request logs with route, status, and duration.
- **OpenAPI / Swagger** documents endpoints, cookie authentication, and
  response schemas.
- **Docker Compose development stack** runs the API, PostgreSQL, pgAdmin, and
  Mailpit. The multi-stage Dockerfile builds a production runtime image.

## Technology

- Node.js 24.15, TypeScript 6, NestJS 12
- PostgreSQL 16, TypeORM
- `@nestjs/authentication`, `@nestjs/authorization`
- `class-validator`, `class-transformer`, `@nestjs/swagger`
- Jest, Supertest, Docker Compose

## Run locally with Docker Compose

Requirements: Docker with the Compose plugin.

Copy the example environment file and replace the sample credentials:

```bash
cp .env.example .env
```

On PowerShell, use `Copy-Item .env.example .env`.

Start the development stack:

```bash
docker compose up --build
```

Services:

- API: <http://localhost:3000>
- Swagger UI: <http://localhost:3000/docs>
- OpenAPI JSON: <http://localhost:3000/docs-json>
- Mailpit inbox: <http://localhost:8025>
- pgAdmin: <http://localhost:5050>

The Compose configuration enables TypeORM schema synchronization by default
for local development. **Do not use schema synchronization in production.**
The database and pgAdmin use named Docker volumes.

To run the API outside Docker, start PostgreSQL and an SMTP-compatible mail
service, configure `.env`, then run:

```bash
npm ci
npm run start:dev
```

## Configuration and deployment

Use `.env.example` as the configuration reference. Important settings include:

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port (defaults to `3000`) |
| `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` | PostgreSQL connection |
| `DB_SYNCHRONIZE` | TypeORM schema synchronization; development only |
| `DB_LOGGING` | Enable TypeORM query logging |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_FROM` | Outgoing mail transport |
| `APP_URL` | Public application URL used in email links |
| `SESSION_IDLE_TTL` | Idle session lifetime (default `7d`) |
| `SESSION_TOUCH_INTERVAL` | Minimum interval between session activity updates (default `1m`) |
| `SESSION_ABSOLUTE_TTL` | Maximum session lifetime (default `14d`) |

For production, provide secrets through the deployment platform, set
`NODE_ENV=PROD` and `DB_SYNCHRONIZE=false`, and configure the production
database, mail transport, public `APP_URL`, and session lifetimes. Build the
application before applying migrations:

```bash
npm ci
npm run build
npm run migration:run:prod
npm run start:prod
```

Back up and verify the target database before running migrations. The Docker
image expects configuration through environment variables; it does not include
a `.env` file.

The password-reset email currently points to a frontend route that is not part
of this API repository. Until a client is connected, retrieve the reset token
from the development Mailpit inbox and submit it to
`POST /api/v1/auth/reset-password`.

## Tests and quality checks

```bash
npm run test:unit
npm run test:e2e
npm run test:cov
npm run lint
npm run build
```

The e2e suite exercises authentication and session expiry, email verification,
password recovery, validation, and authorization for users, projects, and
tasks. Run it with the required database and mail test services configured.
