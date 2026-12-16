# Taskflow

Taskflow coordinates projects and tasks, with account and session management,
email verification, password recovery, and role- and resource-based access
control. This repository contains the NestJS REST API and an Angular frontend
in [frontend/](./frontend/).

## Product capabilities

- **Accounts and authentication:** sign-up, sign-in, email verification and
  verification resend, plus forgot/reset password workflows.
- **Persistent sessions:** authenticated requests use an HTTP-only cookie and
  PostgreSQL-backed sessions with configurable idle and absolute expiration.
- **Organization administration:** an account can own multiple organizations;
  owners manage organization users, and managers can browse member accounts
  within their assigned organizations.
- **Project management:** create, view, update, and delete projects. Managers
  manage their own projects; owners manage projects within their organizations.
- **Task tracking:** manage tasks within projects, assign them to members, set
  due dates and descriptions, and track `TODO`, `IN_PROGRESS`, and `DONE`
  statuses.
- **Scoped access:** `SYSTEM` accounts have platform-wide privileges. `OWNER`,
  `MANAGER`, and `MEMBER` permissions are organization-scoped. Managers are
  limited to their projects and tasks; members can access tasks assigned to
  them. Only project managers, owners, and system administrators can change
  task structure (title, assignee, or project).

## Functional workflows

### Accounts and sessions

1. A user signs up with an email address and password and may provide a display
   name. Email addresses are normalized and passwords are hashed before storage.
2. The API sends a one-time email-verification link to the frontend. Verification
   links expire after 24 hours; sign-in is refused until the address is verified.
3. On successful sign-in, the API issues an HTTP-only session cookie and stores
   the session in PostgreSQL. Sessions expire after a period of inactivity
   (default `7d`) or at the absolute lifetime limit (default `14d`). Sign-out
   revokes the current browser session.
4. An account with no organization can create its first organization and
   becomes its `OWNER`. An owner can create additional organizations; accounts
   with several organization memberships select a context using the
   `x-organization-id` request header.
5. An owner invites managers to an organization. After they accept, the owner
   creates projects and assigns a manager to each; managers can also create
   projects and become their manager automatically. Managers invite members to
   the organization. After accepting, members may remain without a project;
   managers add them directly to their own projects. Organization invitation
   links are single-use and expire after seven days. New invitees set a
   password while accepting.
6. A password-reset link is one-time and expires after one hour. Completing a
   reset revokes the user's existing sessions. Reset requests return the same
   public response whether or not the email belongs to an account.

### Projects and tasks

- An organization owner can create a project and choose its manager. A manager
  creating a project becomes its manager automatically.
- Project names must be unique for each manager within an organization.
  Managers only see and manage projects they lead; owners can manage all
  projects in the selected organization. Project details show the assigned
  manager and the list of members linked to the project.
- Tasks belong to a project and are assigned to an existing `MEMBER`. Each task
  has a title, optional description and due date, and a status of `TODO`,
  `IN_PROGRESS`, or `DONE`. Task titles must be unique within their project.
- Owners can reassign a project to another manager in their organization.
  Project managers can add organization members to their own projects and can
  reassign tasks to organization members; task assignment also adds the member
  to that project. Members can see their assigned tasks and update progress
  details (status, description, and due date), but cannot change a task's title,
  assignee, or project.

### Role responsibilities

| Role       | Functional access                                                                       |
| ---------- | --------------------------------------------------------------------------------------- |
| `SYSTEM`   | Platform-wide administration; organization context is required for scoped operations.   |
| `OWNER`    | Manage users and projects in owned organizations; invite managers and assign projects.  |
| `MANAGER`  | Invite members, manage owned projects, add members, and manage their tasks.               |
| `MEMBER`   | Access tasks assigned to them and update task progress details.                         |

### Example end-to-end workflow

An owner creates an organization and invites managers. After a manager accepts,
the owner creates projects and assigns managers. Managers invite members to
the organization, attach them to their projects, and create tasks for them.
Members can remain in the organization without a project and update task status
and progress details.
Users authenticate through the API and keep their session until it expires or
a password reset revokes it.

## API overview

All routes are prefixed with `/api/v1`.

| Area                        | Routes                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Health                      | `GET /api/v1/health`                                                                                                                              |
| Authentication              | `POST /api/v1/auth/sign-up`, `POST /api/v1/auth/sign-in`, `POST /api/v1/auth/sign-out`                                                            |
| Email and password recovery | `GET /api/v1/auth/verify-email`, `POST /api/v1/auth/resend-verification`, `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password` |
| Current profile             | `GET /api/v1/me`                                                                                                                                  |
| Organizations               | `GET/POST /api/v1/organizations`                                                                                                                   |
| Invitations                 | `POST /api/v1/organizations/invitations`, `POST /api/v1/projects/:id/invitations`, `POST /api/v1/organizations/invitations/accept`                |
| Users                       | `GET/POST /api/v1/users`, `GET/PATCH/DELETE /api/v1/users/:id`                                                                                    |
| Projects                    | `GET/POST /api/v1/projects`, `GET/PATCH/DELETE /api/v1/projects/:id`                                                                              |
| Project members              | `POST /api/v1/projects/:id/members`                                                                                                              |
| Tasks                       | `GET/POST /api/v1/tasks`, `GET/PATCH/DELETE /api/v1/tasks/:id`                                                                                    |

Interactive API documentation is available at `/docs`; the OpenAPI document is
available at `/docs-json`. Protected operations use the session cookie returned
by sign-in. Organization-scoped routes accept `x-organization-id`; it may be
omitted only when the account belongs to exactly one organization.

## Technical highlights

- **NestJS modular architecture** separates authentication, users, projects,
  tasks, database, and mail responsibilities.
- **Organization-scoped authorization** applies `SYSTEM` globally and evaluates
  `OWNER`, `MANAGER`, and `MEMBER` roles against organization membership,
  project ownership, and task assignment.
- **PostgreSQL and TypeORM** persist application data, one-time auth tokens, and
  sessions. Schema evolution is managed through migrations, including a
  baseline for existing databases and a targeted legacy-column reconciliation.
- **Organization persistence** stores organization memberships and project
  membership links. Existing users and projects are backfilled to one
  historical organization. Email invitations support organization membership
  and project membership. The frontend now supports organization creation and
  selection, sends the active organization context, and provides forms to invite
  organization and project members. Invitees can accept links and set a password
  when creating a new account.
- **Request validation** uses DTOs and a global validation pipe that transforms
  input, rejects unknown fields, and returns structured validation messages.
- **Operational visibility** includes a per-request `x-request-id` and
  structured HTTP request logs with route, status, and duration.
- **OpenAPI / Swagger** documents endpoints, cookie authentication, and
  response schemas.
- **Angular frontend** provides account flows, a shared authenticated shell, a
  role-aware dashboard, role-based project management, and a persistent
  light/dark theme. Task screens are the next frontend increment.
- **Docker Compose development stack** runs the API, PostgreSQL, pgAdmin, and
  Mailpit. The multi-stage Dockerfile builds a production runtime image.

## Technology

- Node.js 24.15, TypeScript 6, NestJS 12
- Angular 21, TypeScript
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

To replace all local application data with the development dataset, run:

```powershell
npm run db:seed:dev -- --confirm-reset
```

The command refuses non-development or non-local database targets and keeps the
schema and migration history. It creates two organizations, including an owner
shared between both, managers, three projects and five members per organization,
with two projects assigned to `manager01@test.be` and linked members, then prints
newly generated passwords once. Store the output securely if you need to sign in;
running the command again resets those accounts and generates new passwords.

To start the Angular frontend in a second terminal:

```powershell
Set-Location frontend
npm ci
npm start
```

Open <http://localhost:4200>. Its development proxy forwards API requests to
the local backend. See [frontend/README.md](./frontend/README.md) for details.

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

| Variable                                                          | Purpose                                                          |
| ----------------------------------------------------------------- | ---------------------------------------------------------------- |
| `PORT`                                                            | HTTP port (defaults to `3000`)                                   |
| `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` | PostgreSQL connection                                            |
| `DB_SYNCHRONIZE`                                                  | TypeORM schema synchronization; development only                 |
| `DB_LOGGING`                                                      | Enable TypeORM query logging                                     |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_FROM`                             | Outgoing mail transport                                          |
| `MAIL_SECURE`                                                     | Use implicit TLS for SMTP (default `false`; set `true` for port 465) |
| `MAIL_USER`, `MAIL_PASSWORD`                                      | Optional SMTP credentials; provide both when required            |
| `APP_URL`                                                         | Legacy public application URL                                    |
| `FRONTEND_URL`                                                    | Frontend base URL used for email verification and reset links    |
| `SESSION_IDLE_TTL`                                                | Idle session lifetime (default `7d`)                             |
| `SESSION_TOUCH_INTERVAL`                                          | Minimum interval between session activity updates (default `1m`) |
| `SESSION_ABSOLUTE_TTL`                                            | Maximum session lifetime (default `14d`)                         |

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

Password-reset emails link to the frontend route at
`FRONTEND_URL/reset-password`. In development, open the email in the Mailpit
inbox at <http://localhost:8025>; the reset link is also visible there for
testing.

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
