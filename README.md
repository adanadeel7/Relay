# Relay

A self-hosted, multi-tenant, node-based workflow automation engine inspired by n8n and Make.com—built with React, TypeScript, Express 5, and MongoDB.

Relay lets teams visually connect triggers, logic branches, and HTTP actions on a canvas, persist workflow graphs as JSON, and execute them via incoming webhooks with step-by-step execution logs.

---

## Architecture

Relay is split into three decoupled layers: a React Flow canvas on the frontend, an Express 5 REST API with multi-tenant RBAC on the backend, and a framework-agnostic graph execution engine backed by MongoDB.

```text
[ React Flow UI ]  <── REST (JWT + x-org-id) ──>  [ Express 5 API ]  ──>  [ MongoDB ]
 (Canvas, Sidebar,                                 (Auth, Orgs/RBAC,       (users, organizations,
  Execution Logs)                                   Workflows, /hooks/:id)  memberships, workflows,
                                                          │                 executions)
                                                          ▼
                                                   [ Execution Engine ]
                                                   ├── runner.ts   (BFS traversal + IF handles)
                                                   ├── resolve.ts  ({{...}} expression parser)
                                                   └── registry.ts (node handlers)
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Redux Toolkit, React Flow *(planned)*
- **Backend:** Node.js, **Express 5**, TypeScript
- **Database:** MongoDB + Mongoose
- **Validation:** Zod v4
- **Auth & Security:** Short-lived JWT access tokens + SHA-256 hashed, rotating `HttpOnly` refresh tokens with reuse detection, `bcryptjs`, `helmet`, `cors`, `cookie-parser`, Nodemailer (Brevo SMTP)

---

## Project Structure

```text
Relay/
├── backend/
│   └── src/
│       ├── app.ts                    # Express 5 app, global middleware, routes, 404 & errorHandler
│       ├── server.ts                 # Env bootstrap, MongoDB connection, HTTP server
│       ├── config/db.ts              # Mongoose connection helper
│       ├── controllers/              # Auth & Organization route handlers
│       ├── engine/                   # Decoupled workflow engine (types, resolve, registry, runner)
│       ├── errors/AppErrors.ts       # Custom operational AppError class
│       ├── libs/                     # Password hashing, JWT helpers, Nodemailer
│       ├── middlewares/              # errorHandler, validate (Zod), requireAuth/requireOrg/requireRole
│       ├── models/                   # User, Organization, Membership (+ upcoming Workflow, Execution)
│       ├── routes/                   # auth, orgs (+ upcoming workflows, executions, hooks)
│       └── schemas/                  # Zod validation schemas
└── frontend/
    └── src/
        └── pages/                    # Login, Register, Dashboard, Workflow, Executions, CredentialsVault, Settings
```

---

## Implemented API Endpoints

### Health
- `GET /health` — Service health check

### Auth (`/api/auth`)
- `POST /api/auth/register` — Create user, auto-provision personal workspace + `owner` membership, send verification email
- `POST /api/auth/verify-email` — Verify account email via signed token
- `POST /api/auth/resend-verification` — Resend verification link (rate-limited)
- `POST /api/auth/login` — Authenticate and issue access token + `HttpOnly` refresh cookie
- `POST /api/auth/refresh` — Rotate refresh token with SHA-256 hash verification & reuse detection (`tokenVersion` revocation)
- `POST /api/auth/logout` — Revoke session (`tokenVersion` bump + hash clear + cookie clear)
- `POST /api/auth/forgot-password` — Send password reset link
- `POST /api/auth/reset-password` — Reset password and invalidate active sessions
- `GET /api/auth/me` — Get current authenticated user (`requireAuth`)

### Organizations & RBAC (`/api/orgs`)
- `GET /api/orgs` — List organizations the authenticated user belongs to (`requireAuth`)
- `POST /api/orgs` — Create a new organization and assign creator as `owner` (`requireAuth`)
- `GET /api/orgs/:orgId/members` — List organization members (`requireAuth` → `requireOrg`)

---

## Roadmap & Status

- [x] Express 5 bootstrap, centralized `AppError` + `errorHandler` (Zod, Mongoose `CastError`, Mongo `11000`, JWT, 404 catch-all)
- [x] Generic Express 5–safe Zod validation middleware (`body`, `query`, `params`)
- [x] JWT Auth with rotating hashed refresh tokens, reuse detection, email verification, and password reset
- [x] Multi-tenant `Organization` & `Membership` models + `requireAuth → requireOrg → requireRole` RBAC middleware
- [ ] Tenant-scoped Workflow CRUD (`GET / POST / PUT / PATCH / DELETE /api/workflows`)
- [ ] Execution Engine (`runner.ts`, `resolve.ts`, `registry.ts`) & `POST /hooks/:workflowId` trigger
- [ ] Execution History API (`GET /api/executions`, `GET /api/executions/:id`)
- [ ] Credentials Vault (encrypted-at-rest secrets per org)
- [ ] React Flow Canvas & Frontend Dashboard

---

## Local Development

### Prerequisites
- Node.js 20+
- MongoDB instance (local or Atlas)

### Backend Setup

1. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Configure `backend/.env`:
   ```env
   PORT=8000
   NODE_ENV=development
   APP_URL=http://localhost:5173
   MONGOURI=mongodb://localhost:27017/relay
   JWT_ACCESS_SECRET=your_access_secret
   JWT_REFRESH_SECRET=your_refresh_secret
   JWT_VERIFY_SECRET=your_verify_secret
   BREVO_SMTP_HOST=
   BREVO_SMTP_PORT=
   BREVO_SMTP_USER=
   BREVO_SMTP_KEY=
   EMAIL_FROM=
   ```
3. Run the dev server:
   ```bash
   npm run dev
   ```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```
