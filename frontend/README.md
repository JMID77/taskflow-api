# Taskflow frontend

Angular 21 application for the Taskflow API. It supports account creation with
an optional display name, email verification, verification resend, password
recovery, sign-in with the API's HTTP-only session cookie, and a protected
application shell with profile, role-aware dashboard, sign-out, and a
persistent system/light/dark theme preference. Administrators and managers can
list, inspect, create, update, and delete projects; administrators assign a
manager when creating or updating a project.

## Local development

Requirements: Node.js 24.0+ (or a supported Node.js 20/22 release) and npm.

Start the API and its PostgreSQL/mail development services from the repository
root, then install and run the frontend:

```powershell
docker compose up -d
Set-Location frontend
npm ci
npm start
```

Open <http://localhost:4200>. The API uses `FRONTEND_URL` for verification and reset links; it defaults to
`http://localhost:4200` for local development. The Angular dev-server proxy forwards `/api/*`
to `http://localhost:3000`, so the browser uses same-origin requests locally.
API session cookies are sent with credentials and remain HttpOnly.

## Checks

```powershell
npm test -- --watch=false
npm run build
```

The production deployment should route the frontend and `/api` through the same
origin, or configure the API's CORS allowlist for the deployed frontend origin
with credentials enabled. Do not make the session cookie readable by
JavaScript.
