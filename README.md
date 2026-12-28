# TaskHub - Modern Task Management Application

A complete task-management app with a React frontend and an Express/MongoDB backend. TaskHub combines a Kanban board, calendar planner, notifications and role-based user management in a dark navy workspace UI.

![TaskHub dashboard](./docs/screenshots/dashboard.png?raw=true)

## 🖼️ Screens

| Login | After login | Mobile |
| --- | --- | --- |
| ![TaskHub login screen](./docs/screenshots/login.png?raw=true) | ![TaskHub dashboard](./docs/screenshots/dashboard.png?raw=true) | ![TaskHub mobile board](./docs/screenshots/mobile.png?raw=true) |

## ✨ Features

- **Kanban Board View** — Visual board with drag-and-drop between status columns
- **Task CRUD** — Create, edit, delete, and organize tasks with priorities and due dates
- **Status Tracking** — Customizable task statuses (To Do, In Progress, In Review, Completed, Cancelled)
- **Priority Levels** — High, Medium, Low priority with color coding
- **Due Dates** — Smart date labels (Overdue, Today, Soon)
- **Task Assignment** — Assign tasks to team members
- **Planner View** — Calendar view (month/week) for tasks
- **Notifications** — Real-time notifications with unread badges
- **User Roles** — Admin (full access) and Member (personal + team tasks)
- **Search & Filter** — Powerful search and filtering capabilities
- **Responsive UI** — Works on desktop, tablet, and mobile
- **Single-server mode** — the Express API also serves the built React app

## 🎨 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, CSS3 (custom properties), React Icons |
| Backend | Express.js 4, Mongoose 7, MongoDB |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Build | Create React App (react-scripts 5) |

## 📁 Project Structure

```
TaskManagment-main/
├── server.js          # Express entry - serves the API and the built React app
├── routes/            # REST endpoints (auth, tasks, users, statuses, notifications)
├── models/            # Mongoose schemas
├── middleware/        # JWT auth middleware
├── seed.js            # Demo data seeder
├── client/            # React app (Create React App)
├── docs/              # Screenshots and API notes
└── .env.example
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** v14+ and npm
- **MongoDB** (local install or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))

### 1. Clone & Install

```bash
git clone <repository-url>
cd TaskManagment-main
npm run install:all
```

> This installs the backend dependencies at the repo root and the React dependencies in `client/`.

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret and PORT
```

### 3. Seed the Database (optional)

```bash
npm run server:seed
```

### 4. Run the whole app on one server

```bash
npm run client:build   # builds the React app into client/build
npm start              # Express serves the API *and* the app
```

Open **http://localhost:5001** (the port comes from `PORT` in `.env`).

Or in one command:

```bash
npm run app            # build the client, then start the server
```

> If `client/build` doesn't exist, the server still runs API-only and logs a hint to build the client.

### Development mode (two servers)

Run these in **two separate terminals** if you want hot reload:

```bash
# Terminal 1 — Backend
npm run server:dev

# Terminal 2 — Frontend
npm run client
```

The React dev server runs on `http://localhost:3000` and talks to the API at `http://localhost:5001` (configured in `client/.env`).

### 💡 Demo Credentials

After seeding the database, you can log in with:

```
Admin: admin@taskhub.com / admin123
User:  john@example.com / john123
```

| Role  | Email              | Password |
|-------|--------------------|----------|
| Admin | admin@taskhub.com  | admin123 |
| User  | john@example.com   | john123  |

> Change or remove the demo accounts before exposing the app publicly.

## 🔒 Security

- **Authentication & authorization** — bcrypt password hashing, strong `JWT_SECRET` (no weak fallback, ≥16 chars required), role checks on admin routes, and per-task ownership checks. Public registration always creates regular members; only an admin can promote roles.
- **Input validation** — strict ObjectId/enum/type checks on all API inputs, escaped search regex, and a 100KB JSON body limit (oversized requests return `413`).
- **Rate limiting / flood protection** — `express-rate-limit` enforces 400 API requests / 15 min per IP, 15 auth attempts / 15 min (brute-force and registration-flood protection), and 120 writes / 15 min. Exceeding a limit returns `429`.
- **Security headers** — `helmet` sets CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, HSTS, and `Permissions-Policy`.
- **Bot protection** — rate limiting plus `robots.txt` disallowing `/api/` and `X-Robots-Tag: noindex` on API responses; obvious vulnerability-scanner user agents are rejected with `403`. Optional **Google reCAPTCHA v2** ("I'm not a robot" tick) on login and registration is enabled by setting `RECAPTCHA_SECRET_KEY` (server) and `REACT_APP_RECAPTCHA_SITE_KEY` (client, then rebuild the client).
- **Diagnostics** — `/api/diagnostic` is admin-only and disabled when `NODE_ENV=production`.
- **Database-backed API lockdown** — the `appsettings` collection can lock the entire API except `/api/auth/login` (returns `423 Locked` on all other endpoints). Managed directly in MongoDB via CLI, so it works even while locked:

```bash
npm run api:lock        # enable: only /api/auth/login allowed
npm run api:unlock      # restore full API access
npm run api:lock:status # check current state
```

- **Vercel / test-mode env lock** — set `API_LOCK_ENABLED=true` and a strong `API_LOCK_KEY` in your Vercel environment variables. This locks all API routes except login without touching MongoDB. The key works two ways:
  - Send header `X-API-Lock-Key: <your-key>` on any request to bypass the lock for that request.
  - Call `GET /api/lock` to inspect state or `POST /api/lock` with `{"enabled": false}` (plus the header) to enable/disable the DB lock remotely. Without a valid key, `/api/lock` returns `403`.

### Production deployment notes

- Set `NODE_ENV=production`, a unique strong `JWT_SECRET` (quote it if it contains `#`), and `CORS_ORIGIN` to your app origin.
- Put the app behind a reverse proxy / CDN such as Cloudflare or nginx for **volumetric DDoS protection** — application-level rate limiting cannot absorb network-layer floods. When behind a trusted proxy, set `TRUST_PROXY=true` so rate limits use the real client IP.
- Replace demo credentials and rotate the JWT secret if a token is compromised.
